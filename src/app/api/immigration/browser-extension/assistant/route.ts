import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runImmigrationBrowserExtensionAssistant } from "@/lib/immigration/browser-extension/service";
import { browserExtensionCorsPreflight, withBrowserExtensionCors } from "@/app/api/immigration/browser-extension/cors";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { PortalAssistantMessageSchema } from "@/lib/portal-ai/core/messages";

function readBearerToken(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
}

const BrowserExtensionAssistantRequestSchema = z.object({
  personId: z.string().trim().min(1),
  messages: z.array(PortalAssistantMessageSchema).min(1).max(12),
  page: z.object({
    pageUrl: z.string().trim().url(),
    pageTitle: z.string().trim().max(240).nullable().optional(),
    pageSignature: z.string().trim().max(240).nullable().optional(),
    pageContentHash: z.string().trim().max(240).nullable().optional(),
    hostAllowed: z.boolean().nullable().optional(),
    detectedFieldCount: z.number().int().min(0).nullable().optional(),
    fillReadyCount: z.number().int().min(0).nullable().optional(),
    suggestOnlyCount: z.number().int().min(0).nullable().optional(),
    unresolvedCount: z.number().int().min(0).nullable().optional(),
  }).nullable().optional(),
});

export async function POST(request: NextRequest) {
  const db = getTenantCrudDb();
  if (!db) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Database not configured" }, { status: 500 }), request);
  }

  const sessionToken = readBearerToken(request);
  if (!sessionToken) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Missing browser extension session token" }, { status: 401 }), request);
  }

  const body = await request.json().catch(() => null);
  const parsed = BrowserExtensionAssistantRequestSchema.safeParse(body);
  if (!parsed.success) {
    return withBrowserExtensionCors(NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid assistant payload" },
      { status: 400 },
    ), request);
  }

  try {
    const result = await runImmigrationBrowserExtensionAssistant({
      db,
      sessionToken,
      request: parsed.data,
    });
    return withBrowserExtensionCors(NextResponse.json(result), request);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to run browser extension assistant";
    const status = /session|expired|revoked/i.test(message)
      ? 401
      : /not found/i.test(message)
        ? 404
        : 400;

    return withBrowserExtensionCors(NextResponse.json({ error: message }, { status }), request);
  }
}

export function OPTIONS(request: NextRequest) {
  return browserExtensionCorsPreflight(request);
}
