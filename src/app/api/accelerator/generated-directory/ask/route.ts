import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { buildGeneratedDirectoryAiContext } from "@/lib/accelerator/network-directory/generated-operator-output";
import { loadGeneratedDirectoryAppPageData } from "@/lib/accelerator/network-directory/generated-app-artifact";
import { parseAcceleratorDirectoryRequestParams } from "@/lib/accelerator/network-directory/request-params";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { generateTextCompletion } from "@/lib/ai/client";
import type { AiProvider } from "@/lib/ai/types";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import type { TenantHostContext } from "@/lib/tenant/resolve";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AskRequestBody = {
  questionText: string | null;
  responseKind: "html" | "json";
  tenantSlug: string | null;
};

export async function GET(request: NextRequest) {
  return runAskRequest({
    questionText: readString(request.nextUrl.searchParams.get("questionText")),
    request,
    responseKind: "html",
    tenantSlug: readString(request.nextUrl.searchParams.get("tenantSlug")),
  });
}

export async function POST(request: NextRequest) {
  const body = await readRequestBody(request);
  if (!body) return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  return runAskRequest({ ...body, request });
}

async function runAskRequest(args: AskRequestBody & { request: NextRequest }) {
  const { questionText, request, responseKind, tenantSlug } = args;
  if (!tenantSlug || !questionText) {
    return formatAskResponse(responseKind, { error: "tenantSlug and questionText are required." }, 400);
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) return auth.response;
  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  try {
    const loaded = await loadQuestionContext({
      db,
      tenant: auth.context.tenant,
      tenantSlug,
    });
    if ("response" in loaded) return loaded.response;
    const result = await generateTextCompletion({
      ...buildCompletionRequest({
        context: loaded.context,
        profileCount: loaded.pageData.profiles.length,
        questionText,
        tenantId: auth.context.tenant.id,
        tenantSlug,
      }),
      signal: request.signal,
    });

    return formatAskResponse(responseKind, {
      answer: result.text,
      auditId: result.auditId,
      model: result.model,
      profileCount: loaded.pageData.profiles.length,
      provider: result.provider,
    });
  } catch (error) {
    return formatAskResponse(
      responseKind,
      { error: error instanceof Error ? error.message : "Failed to answer generated directory question." },
      500,
    );
  }
}

async function readRequestBody(request: NextRequest): Promise<AskRequestBody | null> {
  if (request.headers.get("content-type")?.includes("application/json")) {
    const body = await readJsonBody(request);
    return body
      ? {
          questionText: readString(body.questionText),
          responseKind: "json",
          tenantSlug: readString(body.tenantSlug),
        }
      : null;
  }

  try {
    const form = await request.formData();
    return {
      questionText: readString(form.get("questionText")),
      responseKind: "html",
      tenantSlug: readString(form.get("tenantSlug")),
    };
  } catch {
    return null;
  }
}

async function readJsonBody(request: NextRequest) {
  try {
    return await request.json() as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function loadQuestionContext(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  tenant: TenantHostContext;
  tenantSlug: string;
}) {
  const productConfig = await loadAcceleratorTenantProductConfig({
    db: args.db,
    tenantId: args.tenant.id,
  });
  if (!productConfig) {
    return { response: NextResponse.json({ error: "Directory tenant is not configured." }, { status: 404 }) };
  }

  const pageData = await loadGeneratedDirectoryAppPageData({
    db: args.db,
    params: parseAcceleratorDirectoryRequestParams({}),
    productConfig,
    tenant: args.tenant,
  });
  if (!pageData) {
    return { response: NextResponse.json({ error: "No generated directory app artifact is available." }, { status: 404 }) };
  }

  return {
    context: buildGeneratedDirectoryAiContext({
      generatedAt: pageData.generatedArtifact.generatedAt,
      profiles: pageData.profiles,
      tenantName: productConfig.brandName ?? args.tenant.name,
    }),
    pageData,
  };
}

function buildCompletionRequest(args: {
  context: string;
  profileCount: number;
  questionText: string;
  tenantId: string;
  tenantSlug: string;
}) {
  return {
    tenantId: args.tenantId,
    purpose: "accelerator_generated_directory_operator_ask",
    systemPrompt: [
      "You are the operator assistant for a generated accelerator directory app.",
      "Answer only from the generated directory artifact context provided by the server.",
      "If the artifact does not contain enough evidence, say exactly what is missing.",
      "Keep the answer concise and actionable for an accelerator operator.",
    ].join(" "),
    messages: [{
      role: "user" as const,
      trust: "trusted" as const,
      content: [args.context, "", `Operator question: ${args.questionText}`].join("\n"),
    }],
    preferredProviders: ["openai", "anthropic"] as AiProvider[],
    modelByProvider: {
      openai: process.env.OPENAI_ACCELERATOR_ASK_MODEL || process.env.OPENAI_DEFAULT_MODEL || "gpt-4o-mini",
      anthropic: process.env.ANTHROPIC_ACCELERATOR_ASK_MODEL || process.env.ANTHROPIC_DEFAULT_MODEL || "claude-sonnet-4-20250514",
    },
    temperature: 0.2,
    maxTokens: 900,
    metadata: {
      profileCount: args.profileCount,
      tenantSlug: args.tenantSlug,
    },
  };
}

function formatAskResponse(
  responseKind: AskRequestBody["responseKind"],
  payload: {
    answer?: string;
    auditId?: string | null;
    error?: string;
    model?: string;
    profileCount?: number;
    provider?: string;
  },
  status = 200,
) {
  if (responseKind === "json") {
    return NextResponse.json(payload, { status });
  }

  return new NextResponse(renderAskHtml(payload), {
    status,
    headers: {
      "cache-control": "no-store",
      "content-type": "text/html; charset=utf-8",
    },
  });
}

function renderAskHtml(payload: {
  answer?: string;
  error?: string;
  model?: string;
  provider?: string;
}) {
  const title = payload.error ? "Ask failed" : "Generated directory answer";
  const body = payload.error ?? payload.answer ?? "No answer was returned.";
  const meta = [payload.provider, payload.model].filter(Boolean).join(" / ");
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>body{font-family:Inter,-apple-system,BlinkMacSystemFont,sans-serif;margin:0;background:#fbfbfa;color:#1a1a1a}main{max-width:760px;margin:48px auto;padding:0 24px}pre{white-space:pre-wrap;font:13px/1.6 ui-monospace,SFMono-Regular,Menlo,monospace;background:#fff;border:1px solid #ececea;border-radius:6px;padding:18px}p{color:#6b6b6b}</style></head><body><main><h1>${escapeHtml(title)}</h1>${meta ? `<p>${escapeHtml(meta)}</p>` : ""}<pre>${escapeHtml(body)}</pre></main></body></html>`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
