import { NextRequest, NextResponse } from "next/server";
import { browserExtensionCorsPreflight, withBrowserExtensionCors } from "@/app/api/immigration/browser-extension/cors";
import { completeImmigrationBrowserExtensionPairing } from "@/lib/immigration/browser-extension/service";
import type { BrowserExtensionClientMetadata, BrowserExtensionPairCompleteRequest } from "@/lib/immigration/browser-extension/types";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readClientMetadata(value: unknown): BrowserExtensionClientMetadata | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  return {
    browserLabel: readString((value as Record<string, unknown>).browserLabel),
    clientLabel: readString((value as Record<string, unknown>).clientLabel),
  };
}

export async function POST(request: NextRequest) {
  const db = getTenantCrudDb();
  if (!db) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Database not configured" }, { status: 500 }), request);
  }

  const body = await request.json().catch(() => null) as BrowserExtensionPairCompleteRequest | null;
  const pairingCode = typeof body?.pairingCode === "string" ? body.pairingCode : "";
  if (!pairingCode.trim()) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Pairing code is required" }, { status: 400 }), request);
  }

  try {
    const result = await completeImmigrationBrowserExtensionPairing({
      db,
      pairingCode,
      clientMetadata: readClientMetadata(body?.clientMetadata),
    });
    return withBrowserExtensionCors(NextResponse.json(result), request);
  } catch (error) {
    return withBrowserExtensionCors(NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to complete browser extension pairing" },
      { status: 400 },
    ), request);
  }
}

export function OPTIONS(request: NextRequest) {
  return browserExtensionCorsPreflight(request);
}
