import { NextRequest, NextResponse } from "next/server";
import { browserExtensionCorsPreflight, withBrowserExtensionCors } from "@/app/api/immigration/browser-extension/cors";
import { loadImmigrationBrowserExtensionSessionContext } from "@/lib/immigration/browser-extension/service";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readBearerToken(request: NextRequest) {
  const header = request.headers.get("authorization") ?? "";
  return header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";
}

export async function GET(request: NextRequest) {
  const db = getTenantCrudDb();
  if (!db) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Database not configured" }, { status: 500 }), request);
  }

  const sessionToken = readBearerToken(request);
  if (!sessionToken) {
    return withBrowserExtensionCors(NextResponse.json({ error: "Missing browser extension session token" }, { status: 401 }), request);
  }

  try {
    const result = await loadImmigrationBrowserExtensionSessionContext({
      db,
      sessionToken,
    });
    return withBrowserExtensionCors(NextResponse.json(result), request);
  } catch (error) {
    return withBrowserExtensionCors(NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to load browser extension context" },
      { status: 401 },
    ), request);
  }
}

export function OPTIONS(request: NextRequest) {
  return browserExtensionCorsPreflight(request);
}
