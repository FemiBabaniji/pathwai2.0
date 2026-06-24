import { NextRequest, NextResponse } from "next/server";
import { requireAcceleratorWriteSlugRequestRole } from "@/lib/accelerator/access";
import { recordAcceleratorRecordEvidence } from "@/lib/accelerator/records/service";
import { enqueueAcceleratorRecordEvidenceProcessJob } from "@/lib/queue/wrappers";
import { getTenantCrudDb } from "@/lib/tenant/crud";

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json() as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const tenantSlug = readString(body.tenantSlug);
  const sourceKind = readString(body.sourceKind);
  if (!tenantSlug || !sourceKind) {
    return NextResponse.json({ error: "tenantSlug and sourceKind are required." }, { status: 400 });
  }

  const auth = await requireAcceleratorWriteSlugRequestRole(request, tenantSlug);
  if (!auth.success) {
    return auth.response;
  }

  const db = getTenantCrudDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured." }, { status: 500 });
  }

  const evidence = await recordAcceleratorRecordEvidence({
    db,
    tenantId: auth.context.tenant.id,
    portalId: readString(body.portalId),
    founderId: readString(body.founderId),
    ventureId: readString(body.ventureId),
    sourceKind: sourceKind as never,
    externalSourceId: readString(body.externalSourceId),
    sourceLabel: readString(body.sourceLabel),
    sourceUrl: readString(body.sourceUrl),
    fileRef: readString(body.fileRef),
    summary: readString(body.summary),
    contentText: readString(body.contentText),
    actorId: auth.context.user.id,
    actorType: readString(body.actorType) === "system" ? "system" : "operator",
    deterministic: body.deterministic === true,
    metadataJson: readRecord(body.metadataJson) ?? {},
    processedAt: body.processedAt === true ? new Date().toISOString() : null,
  });

  const jobResult = (evidence.sourceUrl || evidence.fileRef)
    ? await enqueueAcceleratorRecordEvidenceProcessJob(db, {
        tenantId: auth.context.tenant.id,
        portalId: evidence.portalId,
        founderId: evidence.founderId,
        evidenceId: evidence.id,
        reason: "records_evidence_api",
        idempotencyKey: `accelerator.records.evidence.process:${evidence.id}`,
      })
    : null;

  return NextResponse.json({
    evidence,
    queuedEvidenceProcess: jobResult ? !jobResult.duplicate : false,
    evidenceProcessJobId: jobResult?.jobId ?? null,
  }, { status: 201 });
}
