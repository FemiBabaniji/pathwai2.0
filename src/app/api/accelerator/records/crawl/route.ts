import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { createAcceleratorRecordCrawlSource } from "@/lib/accelerator/records/service";
import { enqueueAcceleratorRecordCrawlRefreshJob } from "@/lib/queue/wrappers";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  if (!tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required." }, { status: 400 });
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const existingCrawlSourceId = readString(body.crawlSourceId);
  const crawlSource = existingCrawlSourceId
    ? null
    : await createAcceleratorRecordCrawlSource({
        db,
        tenantId: auth.context.tenant.id,
        portalId: readString(body.portalId),
        founderId: readString(body.founderId),
        ventureId: readString(body.ventureId),
        label: readString(body.label) ?? "Records source",
        sourceUrl: readString(body.sourceUrl) ?? "",
        sourceScope: readString(body.sourceScope) === "founder_domain"
          ? "founder_domain"
          : "attached_url",
      });

  const jobResult = await enqueueAcceleratorRecordCrawlRefreshJob(db, {
    tenantId: auth.context.tenant.id,
    portalId: readString(body.portalId) ?? crawlSource?.portalId ?? null,
    crawlSourceId: existingCrawlSourceId ?? crawlSource?.id ?? null,
    reason: readString(body.reason) ?? "records_crawl_api",
    idempotencyKey: `accelerator.records.crawl.refresh:${existingCrawlSourceId ?? crawlSource?.id ?? "portal"}:${auth.context.tenant.id}`,
  });

  return NextResponse.json({
    crawlSource,
    queuedCrawlRefresh: !jobResult.duplicate,
    crawlRefreshJobId: jobResult.jobId,
  }, { status: 201 });
}
