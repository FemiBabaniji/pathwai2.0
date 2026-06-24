import { NextRequest, NextResponse } from "next/server";
import {
  buildSuperAdminPortalAppFactoryTestRun,
  type SuperAdminPortalAppFactoryTestRunInput,
} from "@/lib/accelerator/platform/super-admin-portal-app-test-route";
import type { PortfolioWidgetId } from "@/lib/accelerator/portfolio/schema-core";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (!canUseDevRoute()) return notFoundJson();
  return runFactory(readInputFromSearchParams(request.nextUrl.searchParams));
}

export async function POST(request: NextRequest) {
  if (!canUseDevRoute()) return notFoundJson();
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  return runFactory(readInputFromRecord(body));
}

async function runFactory(input: SuperAdminPortalAppFactoryTestRunInput) {
  try {
    const run = await buildSuperAdminPortalAppFactoryTestRun(input);
    return NextResponse.json({ run });
  } catch (error) {
    return NextResponse.json({
      error: error instanceof Error ? error.message : "Failed to generate superadmin portal app test run.",
    }, { status: 400 });
  }
}

function readInputFromSearchParams(params: URLSearchParams): SuperAdminPortalAppFactoryTestRunInput {
  return {
    generatedAt: readString(params.get("generatedAt")),
    portalName: readString(params.get("portalName")),
    selectedUserIds: readCsv(params.get("selectedUserIds")),
    solutionSlug: readString(params.get("solutionSlug")),
    tenantName: readString(params.get("tenantName")),
    widgetIds: readCsv(params.get("widgetIds")) as PortfolioWidgetId[] | null,
  };
}

function readInputFromRecord(record: Record<string, unknown>): SuperAdminPortalAppFactoryTestRunInput {
  return {
    generatedAt: readString(record.generatedAt),
    portalName: readString(record.portalName),
    selectedUserIds: readStringArray(record.selectedUserIds),
    solutionSlug: readString(record.solutionSlug),
    tenantName: readString(record.tenantName),
    widgetIds: readStringArray(record.widgetIds) as PortfolioWidgetId[] | null,
  };
}

function readCsv(value: string | null) {
  return value?.split(",").map((item) => item.trim()).filter(Boolean) ?? null;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : null;
}

function canUseDevRoute() {
  return process.env.NODE_ENV !== "production" && process.env.ENABLE_ACCELERATOR_DEV_ROUTES === "true";
}

function notFoundJson() {
  return NextResponse.json({ error: "Not found." }, { status: 404 });
}
