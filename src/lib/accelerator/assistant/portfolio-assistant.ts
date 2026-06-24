import type { SupabaseClient } from "@supabase/supabase-js";
import {
  resolveLiveFounderMemberSuggestions,
  type LiveFounderMemberSuggestionResult,
} from "@/lib/accelerator/assistant/live-member-suggestions";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import {
  projectAcceleratorDataPackForViewer,
  projectAcceleratorRecordSnapshotForViewer,
  resolveAcceleratorPortfolioViewer,
  summarizePortfolioViewerRedactions,
  type ResolvedAcceleratorPortfolioViewer,
} from "@/lib/accelerator/portfolio/viewer-state";
import type { PortfolioProvenanceViewer } from "@/lib/accelerator/portfolio/provenance";
import { loadAcceleratorRecordSnapshotForPortal } from "@/lib/accelerator/records/service";
import type { TrustPolicyActorClass } from "@/lib/accelerator/trust-policy/types";
import type { TenantRole } from "@/lib/tenant/auth";
import {
  findLatestPortalAssistantUserMessage,
  readPortalAssistantMessages,
} from "@/lib/portal-ai/core/messages";
import { runPortalAssistantTextCompletion } from "@/lib/portal-ai/core/text-completion";
import {
  buildMemberSuggestionSummaryText,
  loadConnectionSuggestionContext,
  shouldLoadConnectionSuggestions,
  shouldLoadMemberSuggestions,
} from "./portfolio-assistant-connection-context";
import {
  buildAcceleratorAssistantMemoryPacket,
  renderAcceleratorAssistantMemoryPacket,
} from "./memory-context";
import {
  buildAcceleratorPortfolioLedgerContext,
  buildAcceleratorPortfolioPacketContext,
} from "./portfolio-assistant-packet-context";
import {
  buildAcceleratorPortfolioRecordContext,
  buildIndexedSourceContext,
  buildSourceContext,
  emptySourceContext,
  shouldLoadSourceContext,
  SOURCE_CONTEXT_TIMEOUT_MS,
  withFallback,
} from "./portfolio-assistant-source-context";
import { buildAssistantSystemPrompt } from "./portfolio-assistant-system-prompt";
export type {
  AcceleratorPortfolioAssistantConnectionSuggestion,
  AcceleratorPortfolioAssistantMessage,
  AcceleratorPortfolioAssistantRequestBody,
  AcceleratorPortfolioAssistantResult,
  AcceleratorPortfolioAssistantSourceSummary,
} from "./portfolio-assistant-types";
import type {
  AcceleratorPortfolioAssistantMessage,
  AcceleratorPortfolioAssistantResult,
} from "./portfolio-assistant-types";

export {
  buildAcceleratorPortfolioLedgerContext,
  buildAcceleratorPortfolioPacketContext,
} from "./portfolio-assistant-packet-context";

export const readAcceleratorPortfolioAssistantMessages = readPortalAssistantMessages;

export async function runAcceleratorPortfolioAssistant(args: {
  request: Request;
  db?: SupabaseClient | null;
  portalId?: string | null;
  tenantId: string | null;
  tenantSlug?: string | null;
  fromSlug: string;
  accessPortalSlug?: string | null;
  token?: string | null;
  invite?: string | null;
  dataPack: AcceleratorDataPack;
  publishedSnapshot?: {
    publishedAt?: string | null;
    portfolioState?: {
      updatedAt?: string | null;
    } | null;
  } | null;
  messages: AcceleratorPortfolioAssistantMessage[];
  queryEmbedding?: readonly number[] | null;
  purpose: string;
  metadata?: Record<string, unknown>;
  modelByProvider?: Partial<Record<"openai" | "anthropic", string>>;
  viewer?: ResolvedAcceleratorPortfolioViewer | PortfolioProvenanceViewer | null;
  actorClass?: TrustPolicyActorClass | null;
  tenantRole?: TenantRole | null;
  includeAllScopes?: boolean;
  includeIndexedDocuments?: boolean;
}): Promise<AcceleratorPortfolioAssistantResult> {
  const viewer = "provenanceViewer" in (args.viewer ?? {})
    ? args.viewer as ResolvedAcceleratorPortfolioViewer
    : resolveAcceleratorPortfolioViewer({
        viewer: args.viewer as PortfolioProvenanceViewer | null | undefined,
        actorClass: args.actorClass,
        tenantRole: args.tenantRole,
        includeAllScopes: args.includeAllScopes,
      });
  const latestUserMessage = findLatestPortalAssistantUserMessage(args.messages);
  const loadSourceContext = shouldLoadSourceContext(latestUserMessage);
  const rawRecordSnapshot = args.db && args.portalId && args.tenantId
    ? await loadAcceleratorRecordSnapshotForPortal({
        db: args.db,
        tenantId: args.tenantId,
        portalId: args.portalId,
      }).catch(() => null)
    : null;
  const { snapshot: recordSnapshot, redactions: recordRedactions } = projectAcceleratorRecordSnapshotForViewer({
    snapshot: rawRecordSnapshot,
    viewer,
  });
  const { dataPack, redactions: packetRedactions } = projectAcceleratorDataPackForViewer({
    dataPack: args.dataPack,
    viewer,
  });
  const redactionSummaryText = summarizePortfolioViewerRedactions([
    ...packetRedactions,
    ...recordRedactions,
  ]);
  const recordContext = buildAcceleratorPortfolioRecordContext({
    recordSnapshot,
    portalStateUpdatedAt: args.publishedSnapshot?.portfolioState?.updatedAt ?? args.publishedSnapshot?.publishedAt ?? null,
    now: new Date(),
  });
  const packetContext = buildAcceleratorPortfolioPacketContext(dataPack, {
    includeLedger: false,
  });
  const ledgerContext = buildAcceleratorPortfolioLedgerContext(dataPack);
  const canUseIndexedSourceContext = Boolean(args.includeIndexedDocuments)
    || viewer.accessGates.length > 0
    || viewer.fieldScopes.length > 0;
  const sourceContext = loadSourceContext
    ? await withFallback(
        latestUserMessage && args.db && args.portalId && canUseIndexedSourceContext
          ? buildIndexedSourceContext({
              db: args.db,
              portalId: args.portalId,
              query: latestUserMessage,
              queryEmbedding: args.queryEmbedding,
            }).then((context) => (
              context.summaryText.trim().length > 0
                ? context
                : buildSourceContext(dataPack)
            ))
          : buildSourceContext(dataPack),
        SOURCE_CONTEXT_TIMEOUT_MS,
        emptySourceContext(),
      )
    : emptySourceContext();
  const memberSuggestionResult = args.db && args.portalId && args.tenantId && shouldLoadMemberSuggestions(latestUserMessage)
    ? await resolveLiveFounderMemberSuggestions({
        db: args.db,
        founderPortalSlug: args.accessPortalSlug ?? args.fromSlug,
        portalId: args.portalId,
        queryText: latestUserMessage ?? "Who should this founder meet next?",
        tenantId: args.tenantId,
      })
    : {
        status: "not_requested",
        source: "none",
        message: null,
        suggestions: [],
      } satisfies LiveFounderMemberSuggestionResult;
  const connectionContext = await loadConnectionSuggestionContext({
    request: args.request,
    tenantSlug: args.tenantSlug ?? null,
    fromSlug: args.fromSlug,
    accessPortalSlug: args.accessPortalSlug ?? args.fromSlug,
    token: args.token ?? null,
    invite: args.invite ?? null,
    enabled: memberSuggestionResult.status === "not_requested" && shouldLoadConnectionSuggestions(latestUserMessage),
  });
  const memoryContextText = renderAcceleratorAssistantMemoryPacket(buildAcceleratorAssistantMemoryPacket({
    dataPack,
    sourceContext,
    queryText: latestUserMessage,
  }));

  const completion = await runPortalAssistantTextCompletion({
    tenantId: args.tenantId,
    purpose: args.purpose,
    temperature: 0.2,
    maxTokens: 420,
    preferredProviders: ["openai", "anthropic"],
    modelByProvider: args.modelByProvider,
    metadata: args.metadata,
    systemPrompt: buildAssistantSystemPrompt({
      recordContext,
      ledgerContext,
      packetContext,
      memoryContextText,
      tenantLabel: dataPack.branding.tenantName ?? null,
      memberSuggestionSummaryText: buildMemberSuggestionSummaryText(memberSuggestionResult),
      connectionSummaryText: connectionContext.summaryText,
      sourceSummaryText: sourceContext.summaryText,
      redactionSummaryText,
    }),
    messages: args.messages,
  });

  return {
    answer: completion.answer,
    provider: completion.provider,
    model: completion.model,
    memberSuggestionMessage: memberSuggestionResult.message,
    memberSuggestions: memberSuggestionResult.suggestions,
    memberSuggestionStatus: memberSuggestionResult.status,
    sourceContextIncluded: Boolean(sourceContext.summaryText),
    sourcesUsed: sourceContext.sourcesUsed,
    connectionSuggestionCount: connectionContext.matches.length,
    connectionSuggestions: connectionContext.matches,
  };
}
