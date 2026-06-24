import { NextRequest, NextResponse } from "next/server";
import { browserExtensionCorsPreflight, withBrowserExtensionCors } from "@/app/api/immigration/browser-extension/cors";
import { recordImmigrationBrowserExtensionFillEvent } from "@/lib/immigration/browser-extension/service";
import type { IrccFillEventRequest } from "@/lib/immigration/browser-extension/types";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readBearerToken(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
}

export async function POST(request: NextRequest) {
  const db = getTenantCrudDb();
  if (!db) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Database not configured" }, { status: 500 }), request);
  }

  const sessionToken = readBearerToken(request);
  if (!sessionToken) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Missing browser extension session token" }, { status: 401 }), request);
  }

  const body = await request.json().catch(() => null) as IrccFillEventRequest | null;
  if (!body?.pageUrl || !body?.pageSignature || !body?.eventType) {
    return withBrowserExtensionCors(NextResponse.json({ error: "pageUrl, pageSignature, and eventType are required" }, { status: 400 }), request);
  }

  try {
    const result = await recordImmigrationBrowserExtensionFillEvent({
      db,
      sessionToken,
      request: body,
    });
    return withBrowserExtensionCors(NextResponse.json(result), request);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record browser extension fill event";
    const status = /session/i.test(message) ? 401 : 400;
    return withBrowserExtensionCors(NextResponse.json({ error: message }, { status }), request);
  }
}

export function OPTIONS(request: NextRequest) {
  return browserExtensionCorsPreflight(request);
}
