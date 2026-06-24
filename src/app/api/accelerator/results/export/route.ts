import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorReadSlugRequestRole } from "@/lib/accelerator/access";
import { buildAcceleratorResultsExportFilename } from "@/lib/accelerator/results-export/filename";
import type {
  AcceleratorResultsExportDocumentType,
  AcceleratorResultsExportMember,
  AcceleratorResultsExportSourceView,
  AcceleratorResultsExportTemplatePayload,
} from "@/lib/accelerator/results-export/types";
import {
  acceleratorFounderOnePagerTemplate,
} from "@/lib/documents/templates/accelerator-founder-one-pager";
import { generateDocument } from "@/lib/documents/generator";
import {
  createServerDocumentEngines,
  isResultsExportProvider,
  readResultsExportRuntimeConfig,
} from "@/lib/documents/provider-registry.server";
import type { ResultsExportProvider } from "@/lib/documents/provider-runtime-types";
import { createSupabaseDocumentStorage } from "@/lib/documents/storage";
import { loadPublishedAcceleratorPortalRuntimeByEngagementId } from "@/lib/accelerator/published-runtime";
import { getDemoAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const payload = await request.json().catch(() => null);
  const tenantSlug = readString(payload?.tenantSlug);
  const provider = readString(payload?.provider);
  const documentType = readDocumentType(payload?.documentType);
  const sourceView = readSourceView(payload?.sourceView);
  const portalIds = readPortalIds(payload?.portalIds);

  if (!tenantSlug || !provider || !documentType || !sourceView || portalIds.length === 0) {
    return NextResponse.json({ error: "Invalid export request body." }, { status: 400 });
  }

  const auth = await requireAcceleratorReadSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  if (!isResultsExportProvider(provider)) {
    return NextResponse.json({ error: "Unsupported export provider." }, { status: 400 });
  }

  const runtimeConfig = readResultsExportRuntimeConfig();
  if (!runtimeConfig.availableProviders[provider]) {
    return NextResponse.json({ error: `${provider} export is not configured.` }, { status: 400 });
  }

  const generatedAt = new Date().toISOString();
  const membersResult = await loadResultsExportMembers({ db, portalIds });
  if (!membersResult.success) return membersResult.response;

  const documentPayload: AcceleratorResultsExportTemplatePayload = {
    generatedAt,
    tenantId: auth.context.tenant.id,
    tenantSlug: auth.context.tenant.slug,
    documentType,
    members: membersResult.members,
  };
  let outcome: Awaited<ReturnType<typeof generateDocument>>;
  try {
    outcome = await generateResultsExportDocument({
      db,
      documentPayload,
      documentType,
      provider,
      sourceView,
      tenantId: auth.context.tenant.id,
      triggeredBy: auth.context.user.id,
    });
  } catch (error) {
    return NextResponse.json({
      error: readExportGenerationError(error, provider),
    }, { status: 502 });
  }

  const download = await db.storage
    .from(outcome.document.storageBucket)
    .download(outcome.document.storagePath);
  if (download.error || !download.data) {
    return NextResponse.json({
      error: download.error?.message || "Stored export PDF could not be loaded.",
    }, { status: 500 });
  }

  const filename = buildAcceleratorResultsExportFilename({
    generatedAt,
    tenantSlug,
    documentType,
  });

  return new NextResponse(await download.data.arrayBuffer(), {
    headers: {
      "cache-control": "no-store",
      "content-disposition": `attachment; filename="${filename}"`,
      "content-type": "application/pdf",
    },
  });
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readDocumentType(value: unknown): AcceleratorResultsExportDocumentType | null {
  return value === "founder_one_pager_pdf" ? value : null;
}

function readSourceView(value: unknown): AcceleratorResultsExportSourceView | null {
  return value === "results" || value === "directory" ? value : null;
}

function readPortalIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const entry of value) {
    const portalId = readString(entry);
    if (!portalId || seen.has(portalId)) continue;
    seen.add(portalId);
    ordered.push(portalId);
  }
  return ordered;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    || "member";
}

async function loadResultsExportMembers(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  portalIds: readonly string[];
}) {
  const members: AcceleratorResultsExportMember[] = [];
  for (const portalId of args.portalIds) {
    const runtimeResult = await loadPublishedAcceleratorPortalRuntimeByEngagementId({
      db: args.db,
      engagementId: portalId,
    });
    if (runtimeResult.error) {
      return {
        success: false as const,
        response: NextResponse.json({ error: runtimeResult.error.message }, { status: 500 }),
      };
    }
    if (!runtimeResult.data) {
      return {
        success: false as const,
        response: NextResponse.json({ error: `Published accelerator runtime not found for ${portalId}.` }, { status: 404 }),
      };
    }

    const dataPack = runtimeResult.data.publishedSnapshot.portalDataPack;
    members.push({
      portalId,
      memberSlug: slugify(dataPack.startup.name || dataPack.founder.name || portalId),
      founderName: dataPack.founder.name ?? null,
      startupName: dataPack.startup.name,
      runtime: runtimeResult.data,
    });
  }
  return { success: true as const, members };
}

function generateResultsExportDocument(args: {
  db: NonNullable<ReturnType<typeof getDemoAdminClient>>;
  documentPayload: AcceleratorResultsExportTemplatePayload;
  documentType: AcceleratorResultsExportDocumentType;
  provider: ResultsExportProvider;
  sourceView: AcceleratorResultsExportSourceView;
  tenantId: string;
  triggeredBy: string;
}) {
  return generateDocument({
    db: args.db,
    engines: createServerDocumentEngines(),
    storage: createSupabaseDocumentStorage({ client: args.db }),
  }, {
    tenantId: args.tenantId,
    template: acceleratorFounderOnePagerTemplate,
    payload: args.documentPayload,
    provider: args.provider,
    subject: {
      kind: "accelerator_results_export",
      id: args.tenantId,
    },
    triggeredBy: args.triggeredBy,
    metadata: {
      selection: {
        documentType: args.documentType,
        sourceView: args.sourceView,
        members: args.documentPayload.members.map((member) => ({
          portalId: member.portalId,
          label: member.founderName
            ? `${member.founderName} - ${member.startupName}`
            : member.startupName,
        })),
      },
    },
  });
}

function readExportGenerationError(error: unknown, provider: string) {
  const message = error instanceof Error ? error.message : String(error);
  const providerLabel = provider === "claude" ? "Claude" : provider === "manus" ? "Manus" : provider;
  const providerMessage = readProviderErrorMessage(message);
  if (providerMessage) {
    return `${providerLabel} export failed: ${providerMessage}`;
  }
  return `${providerLabel} export failed: ${message || "Document generation did not complete."}`;
}

function readProviderErrorMessage(message: string) {
  const jsonStart = message.indexOf("{");
  if (jsonStart === -1) return null;

  try {
    const payload = JSON.parse(message.slice(jsonStart)) as {
      error?: {
        message?: unknown;
      };
    };
    return typeof payload.error?.message === "string" && payload.error.message.trim().length > 0
      ? payload.error.message.trim()
      : null;
  } catch {
    return null;
  }
}
