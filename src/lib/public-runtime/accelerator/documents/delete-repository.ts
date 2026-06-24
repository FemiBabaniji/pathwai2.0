import { NextRequest, NextResponse } from "next/server";
import { removePortfolioDocumentProcessingMutation } from "@/lib/accelerator/portfolio/provenance";
import { loadFounderPortalEditingSession } from "@/lib/accelerator/founder-portal-session";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import {
  cleanupFounderDocumentDeleteArtifacts,
  readString,
  resolveFounderDocumentDeleteTarget,
} from "./delete-repository-primitives";
import { persistFounderDocumentDeleteMutation } from "./delete-repository-mutation";
import { createClient } from "@/lib/supabase/server";

type Params = {
  params: Promise<{ slug: string }>;
};

export async function POST(request: NextRequest, { params }: Params) {
  const { slug } = await params;
  const db = getPortalServiceRoleDb();
  if (!db) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }
  const supabase = await createClient(request.headers.get("host"));
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const requestedFileRef = readString(body?.fileRef);
  if (!requestedFileRef) {
    return NextResponse.json({ error: "A document file reference is required." }, { status: 400 });
  }
  const sessionResult = await loadFounderPortalEditingSession({
    db,
    slug,
    user,
    token: readString(body?.token),
    invite: readString(body?.invite),
    host: request.headers.get("x-forwarded-host") || request.headers.get("host"),
  });
  if (!sessionResult.ok) {
    return NextResponse.json({ error: sessionResult.error }, { status: sessionResult.status });
  }
  if (!sessionResult.session.canEdit) {
    return NextResponse.json(
      {
        error: sessionResult.session.reason ?? "Only the portal owner account can delete founder documents.",
      },
      { status: 403 },
    );
  }
  const tenantId = readString(sessionResult.session.context.portal.tenant_id);
  if (!tenantId) {
    return NextResponse.json({ error: "Portal tenant could not be resolved" }, { status: 500 });
  }
  const deleteTarget = resolveFounderDocumentDeleteTarget({
    documents: sessionResult.session.context.snapshot.acceleratorDataPack.documents,
    portfolioState: sessionResult.session.context.snapshot.portfolioState ?? null,
    requestedFileRef,
  });
  if (!deleteTarget) return NextResponse.json({ error: "Document not found." }, { status: 404 });
  const updatedAt = new Date().toISOString();
  const nextPortfolioState = removePortfolioDocumentProcessingMutation({
    storedState: sessionResult.session.context.snapshot.portfolioState ?? null,
    fileRefs: deleteTarget.processingKeysToRemove,
    updatedAt,
  });
  await persistFounderDocumentDeleteMutation({
    db,
    context: sessionResult.session.context,
    tenantId,
    actorId: user.id,
    profile: sessionResult.session.profile,
    requestedFileRef,
    targetResource: deleteTarget.targetResource,
    nextDeck: deleteTarget.nextDeck,
    nextResources: deleteTarget.nextResources,
    nextPortfolioState,
    updatedAt,
  });
  await cleanupFounderDocumentDeleteArtifacts({
    db,
    tenantId,
    portalId: sessionResult.session.context.portal.id,
    slug,
    requestedFileRef,
    deleteTarget,
    remainingDocumentProcessing: nextPortfolioState?.documentProcessing ?? null,
  });
  return buildDeleteSuccessResponse(requestedFileRef, deleteTarget.targetResource.label);
}

function buildDeleteSuccessResponse(fileRef: string, label: string) {
  return NextResponse.json({ deleted: true, fileRef, label });
}
