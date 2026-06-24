import { NextResponse, type NextRequest } from "next/server";
import { generateTextEmbedding } from "@/lib/ai/embeddings";
import {
  buildAcceleratorPortalAssistantAccessError,
  canAccessAcceleratorPortalAssistant,
} from "@/lib/accelerator/assistant/access";
import { buildAcceleratorContextLedgerForQuery, DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT } from "@/lib/accelerator/context-ledger";
import { ensurePersistedAcceleratorContextLedgerSummaries } from "@/lib/accelerator/context-ledger-summaries";
import { projectAcceleratorPublishedSnapshotForViewer } from "@/lib/accelerator/portfolio/viewer-state";
import { parseAcceleratorPublishedSnapshot } from "@/lib/accelerator/published-snapshot";
import { resolveAcceleratorPublicAccessFromBoundary } from "@/lib/accelerator/public-access";
import { loadFounderPublishedRuntimeRowByEngagementId, readFounderPublishedRuntimeRecord } from "@/lib/founder/published-runtime-repository";
import { resolvePortalRouteRuntimeBoundary, type PortalServiceRoleDb } from "@/lib/public-runtime/shared/boundary";
import { findLatestPortalAssistantUserMessage, PortalAssistantRequestSchema, readPortalAssistantMessages } from "@/lib/portal-ai/core/messages";
import { runAcceleratorPortalRuntimeAssistant } from "@/lib/portal-ai/runtime/accelerator/assistant";
import { isPortalRuntimeAssistantError } from "@/lib/portal-ai/runtime/errors";

type Params = Promise<{ slug: string }>;

async function buildAssistantDataPackFromSnapshot(args: {
  db: PortalServiceRoleDb;
  engagementId: string;
  tenantId: string;
  rawSnapshot: Record<string, unknown>;
  snapshot: NonNullable<ReturnType<typeof parseAcceleratorPublishedSnapshot>>;
  queryText?: string | null;
  now: string;
}) {
  const hydratedSnapshot = args.tenantId.trim().length > 0
    ? await ensurePersistedAcceleratorContextLedgerSummaries({
        db: args.db,
        engagementId: args.engagementId,
        tenantId: args.tenantId,
        rawSnapshot: args.rawSnapshot,
        snapshot: args.snapshot,
        now: args.now,
        recentWindow: DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
      })
    : args.snapshot;
  const queryText = args.queryText?.trim() ?? "";
  const queryEmbedding = queryText.length > 0
    ? await generateTextEmbedding({
        input: queryText,
      }).catch(() => null)
    : null;
  const { snapshot: publicSnapshot } = projectAcceleratorPublishedSnapshotForViewer({
    snapshot: hydratedSnapshot,
    viewer: {
      scopes: [],
      accessGates: [],
    },
  });
  const baseDataPack = publicSnapshot.acceleratorDataPack;
  const publicPortfolioState = publicSnapshot.portfolioState ?? null;
  const derivedContextLedger = publicPortfolioState
    ? await buildAcceleratorContextLedgerForQuery({
        portfolioState: publicPortfolioState,
        queryText,
        queryEmbedding,
        limit: DEFAULT_ACCELERATOR_CONTEXT_LEDGER_LIMIT,
        now: args.now,
      })
    : [];

  return {
    dataPack: {
      ...baseDataPack,
      contextLedger: derivedContextLedger,
    },
    queryEmbedding,
  };
}

async function loadLiveAcceleratorPublishedSnapshot(args: {
  db: PortalServiceRoleDb;
  engagementId: string;
}) {
  const founderRuntimeRowResult = await loadFounderPublishedRuntimeRowByEngagementId({
    db: args.db,
    engagementId: args.engagementId,
  });

  if (founderRuntimeRowResult.error) {
    return {
      snapshot: null,
      error: {
        message: founderRuntimeRowResult.error.message || "Failed to load portal runtime",
      },
    };
  }

  const founderRuntimeRecord = readFounderPublishedRuntimeRecord(founderRuntimeRowResult.data);
  if (!founderRuntimeRecord) {
    return {
      snapshot: null,
      rawSnapshot: null,
      error: null,
    };
  }

  const snapshot = parseAcceleratorPublishedSnapshot(founderRuntimeRecord.snapshot);
  if (!snapshot || snapshot.runtimeFamily !== "accelerator") {
    return {
      snapshot: null,
      rawSnapshot: founderRuntimeRecord.snapshot,
      error: null,
    };
  }

  return {
    snapshot,
    rawSnapshot: founderRuntimeRecord.snapshot,
    error: null,
  };
}

export async function postAcceleratorPortalAssistantRoute(args: {
  db: PortalServiceRoleDb;
  request: NextRequest;
  params: Params;
}) {
  const { slug } = await args.params;
  const token = args.request.nextUrl.searchParams.get("token");
  const invite = args.request.nextUrl.searchParams.get("invite");
  const body = await args.request.json().catch(() => null);
  const parsed = PortalAssistantRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid assistant payload" },
      { status: 400 },
    );
  }

  const boundaryResult = await resolvePortalRouteRuntimeBoundary({
    db: args.db,
    request: args.request,
    slug,
    token,
    invite,
    expectedRuntimeFamily: "accelerator",
    errorMessage: "This assistant endpoint only serves accelerator portals.",
    failClosedOnLookup: true,
  });

  if (!boundaryResult.ok) {
    return boundaryResult.response ?? NextResponse.json({ error: "Portal not found" }, { status: 404 });
  }

  const access = await resolveAcceleratorPublicAccessFromBoundary({
    boundary: boundaryResult.boundary,
    token,
    inviteToken: invite,
    pathname: args.request.nextUrl.pathname,
    expectedRuntimeFamily: "accelerator",
  });

  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  if (!canAccessAcceleratorPortalAssistant({
    accessMode: access.accessMode,
    tenantRole: access.tenantRole,
    participantRole: access.participant?.role ?? null,
  })) {
    return NextResponse.json(
      { error: buildAcceleratorPortalAssistantAccessError() },
      { status: 403 },
    );
  }

  const {
    snapshot: publishedSnapshot,
    rawSnapshot: publishedSnapshotRaw,
    error: publishedSnapshotError,
  } = await loadLiveAcceleratorPublishedSnapshot({
    db: args.db,
    engagementId: access.engagement.id,
  });

  if (publishedSnapshotError) {
    return NextResponse.json({ error: publishedSnapshotError.message }, { status: 500 });
  }

  if (!publishedSnapshot) {
    return NextResponse.json({ error: "Portal not published" }, { status: 404 });
  }

  const messages = readPortalAssistantMessages(parsed.data);
  if (messages.length === 0) {
    return NextResponse.json({ error: "At least one chat message is required." }, { status: 400 });
  }
  const latestUserMessage = findLatestPortalAssistantUserMessage(messages);
  const now = new Date().toISOString();

  let tenantSlug: string | null = null;
  if (access.engagement.tenant_id) {
    const { data: tenantRow } = await args.db
      .from("tenants")
      .select("slug")
      .eq("id", access.engagement.tenant_id)
      .maybeSingle();

    tenantSlug = typeof tenantRow?.slug === "string" && tenantRow.slug.trim().length > 0
      ? tenantRow.slug.trim()
      : null;
  }

  const { dataPack, queryEmbedding } = await buildAssistantDataPackFromSnapshot({
    db: args.db,
    engagementId: access.engagement.id,
    tenantId: access.engagement.tenant_id ?? "",
    rawSnapshot: publishedSnapshotRaw ?? publishedSnapshot,
    snapshot: publishedSnapshot,
    queryText: latestUserMessage,
    now,
  });

  try {
    const completion = await runAcceleratorPortalRuntimeAssistant({
      request: args.request,
      db: args.db,
      portalId: access.engagement.id,
      tenantId: access.engagement.tenant_id ?? null,
      tenantSlug,
      fromSlug: slug,
      accessPortalSlug: slug,
      token,
      invite,
      tenantRole: access.tenantRole,
      includeIndexedDocuments: access.accessMode === "tenant_member" || access.accessMode === "participant",
      dataPack,
      messages,
      queryEmbedding,
      purpose: "portal_live_assistant",
      modelByProvider: {
        openai: process.env.OPENAI_PORTAL_ASSISTANT_MODEL || "gpt-4o-mini",
      },
      metadata: {
        route: "/api/t/portal/[slug]/assistant",
        vertical: "accelerator",
        portalSlug: slug,
        engagementId: access.engagement.id,
        packetId: access.engagement.id,
      },
      publishedSnapshot,
    });

    return NextResponse.json(completion);
  } catch (error) {
    if (isPortalRuntimeAssistantError(error)) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("accelerator portal assistant error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Assistant failed" },
      { status: 500 },
    );
  }
}
