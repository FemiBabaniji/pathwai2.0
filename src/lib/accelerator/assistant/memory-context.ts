import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { routeAcceleratorBlockPockets } from "@/lib/accelerator/block-pocket-runtime";
import {
  buildAcceleratorRetrievalPlan,
  orderByAcceleratorRetrievalPlan,
  type AcceleratorRetrievalPlan,
} from "@/lib/accelerator/primitives/retrieval-plan";
import type { AcceleratorPortfolioAssistantSourceContext } from "./portfolio-assistant-types";
import { buildAcceleratorQuestionnaireContext } from "./questionnaire-context";

export type AcceleratorAssistantMemoryPrimitiveKind =
  | "block_pocket_index"
  | "pitch_deck"
  | "questionnaire_answers"
  | "document_workspace"
  | "document_context"
  | "request_status"
  | "recent_portal_activity";

export type AcceleratorAssistantMemoryPrimitive = {
  kind: AcceleratorAssistantMemoryPrimitiveKind;
  title: string;
  summary: string;
  source: "portal_block_index" | "portal_data_pack" | "questionnaire_store" | "document_index" | "portal_ledger";
  confidence: "high" | "medium" | "low";
  lines: readonly string[];
};

export type AcceleratorAssistantMemoryPacket = {
  scope: {
    surface: "portal_assistant";
    level: "founder";
    label: string;
    strictFounderScoped: true;
  };
  retrievalPlan: AcceleratorRetrievalPlan;
  primitives: readonly AcceleratorAssistantMemoryPrimitive[];
};

function formatDate(value: string | null | undefined) {
  if (!value) return "Unknown";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toISOString().slice(0, 10);
}

function truncate(value: string, max = 360) {
  const normalized = value.trim().replace(/\s+/g, " ");
  return normalized.length <= max ? normalized : `${normalized.slice(0, max).trimEnd()}...`;
}

function buildPitchPrimitive(dataPack: AcceleratorDataPack): AcceleratorAssistantMemoryPrimitive | null {
  const lines = [
    dataPack.pitch.summary ? `Pitch summary: ${dataPack.pitch.summary}` : null,
    dataPack.pitch.ask ? `Current ask: ${dataPack.pitch.ask}` : null,
    dataPack.pitch.deckSummary ? `Deck summary: ${dataPack.pitch.deckSummary}` : null,
    dataPack.documents.deck ? `Deck asset: ${dataPack.documents.deck.label}${dataPack.documents.deck.href ? ` (${dataPack.documents.deck.href})` : ""}` : null,
  ].filter((line): line is string => Boolean(line));

  if (lines.length === 0) return null;

  return {
    kind: "pitch_deck",
    title: "Pitch and deck memory",
    summary: "Founder pitch, ask, deck summary, and deck asset reference.",
    source: "portal_data_pack",
    confidence: dataPack.pitch.deckSummary ? "high" : "medium",
    lines,
  };
}

function buildBlockPocketPrimitive(args: {
  dataPack: AcceleratorDataPack;
  sourceContext: AcceleratorPortfolioAssistantSourceContext;
  queryText?: string | null;
}): AcceleratorAssistantMemoryPrimitive | null {
  const route = routeAcceleratorBlockPockets({
    dataPack: args.dataPack,
    sourceContext: args.sourceContext,
    query: args.queryText,
    maxPockets: 12,
    useCache: true,
  });
  const lines = route.lines;
  if (lines.length === 0) return null;

  return {
    kind: "block_pocket_index",
    title: "Block pocket routing index",
    summary: args.queryText
      ? "Query-routed block pockets across community, portal, widget, request, document, and stream scopes."
      : "Hierarchical block pockets across community, portal, widget, request, document, and stream scopes.",
    source: "portal_block_index",
    confidence: "high",
    lines,
  };
}

function buildQuestionnairePrimitive(dataPack: AcceleratorDataPack): AcceleratorAssistantMemoryPrimitive | null {
  const context = buildAcceleratorQuestionnaireContext(dataPack);
  if (!context) return null;

  return {
    kind: "questionnaire_answers",
    title: "Questionnaire answer memory",
    summary: "Recent founder questionnaire submissions and drafts.",
    source: "questionnaire_store",
    confidence: "high",
    lines: context.split("\n").filter((line) => line.trim().length > 0).slice(0, 36),
  };
}

function buildRequestStatusPrimitive(dataPack: AcceleratorDataPack): AcceleratorAssistantMemoryPrimitive | null {
  const responses = dataPack.questionnaires?.responses ?? [];
  const drafts = dataPack.questionnaires?.drafts ?? [];
  if (responses.length === 0 && drafts.length === 0) return null;

  const latestResponse = [...responses].sort((left, right) => right.submittedAt.localeCompare(left.submittedAt))[0] ?? null;
  const latestDraft = [...drafts].sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))[0] ?? null;

  return {
    kind: "request_status",
    title: "Request and response status",
    summary: "Current founder questionnaire response state for this portal.",
    source: "questionnaire_store",
    confidence: "medium",
    lines: [
      `Submitted responses: ${responses.length}`,
      `In-progress drafts: ${drafts.length}`,
      latestResponse ? `Latest submitted response: ${latestResponse.questionnaireId} at ${formatDate(latestResponse.submittedAt)}` : null,
      latestDraft ? `Latest draft: ${latestDraft.questionnaireId} updated ${formatDate(latestDraft.updatedAt)}` : null,
    ].filter((line): line is string => Boolean(line)),
  };
}

function buildRecentActivityPrimitive(dataPack: AcceleratorDataPack): AcceleratorAssistantMemoryPrimitive | null {
  const ledger = [...(dataPack.contextLedger ?? [])]
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))
    .slice(0, 6);

  if (ledger.length === 0) return null;

  return {
    kind: "recent_portal_activity",
    title: "Recent portal activity",
    summary: "Recent founder-submitted context and proposal lifecycle activity.",
    source: "portal_ledger",
    confidence: "medium",
    lines: ledger.map((entry) => [
      formatDate(entry.createdAt),
      entry.kind,
      entry.widgetLabel ?? null,
      entry.proposalStatus ? `status ${entry.proposalStatus}` : null,
      entry.note ? truncate(entry.note, 180) : entry.proposalSummary ? truncate(entry.proposalSummary, 180) : null,
      entry.blockStream ? `block stream ${entry.blockStream.streamKind} v${entry.blockStream.version} ${entry.blockStream.headHash ?? "no-head"}` : null,
      ...(entry.blockStream?.lines ?? []).slice(0, 2),
    ].filter(Boolean).join(" - ")),
  };
}

function buildDocumentWorkspacePrimitive(dataPack: AcceleratorDataPack): AcceleratorAssistantMemoryPrimitive | null {
  const resources = [
    dataPack.documents.deck,
    ...dataPack.documents.resources,
  ].filter((resource): resource is NonNullable<typeof resource> => Boolean(resource?.portalBlockStream));

  if (resources.length === 0) return null;

  return {
    kind: "document_workspace",
    title: "Document workspace block memory",
    summary: "Versioned document workspace block streams from uploaded or removed portal documents.",
    source: "portal_data_pack",
    confidence: "high",
    lines: resources.flatMap((resource) => {
      const stream = resource.portalBlockStream;
      if (!stream) return [];

      return [
        `${resource.label}: ${stream.streamKind} v${stream.version} head ${stream.headHash ?? "none"}`,
        ...stream.tokens.slice(0, 2).map((token) => (
          `${token.kind}: ${token.label}${token.value ? ` - ${token.value}` : ""} (${token.token})`
        )),
      ];
    }).slice(0, 18),
  };
}

function buildDocumentPrimitive(sourceContext: AcceleratorPortfolioAssistantSourceContext): AcceleratorAssistantMemoryPrimitive | null {
  const summary = sourceContext.summaryText.trim();
  if (!summary) return null;

  return {
    kind: "document_context",
    title: "Indexed document context",
    summary: "Relevant extracted document chunks for the current founder request.",
    source: "document_index",
    confidence: "high",
    lines: [
      ...sourceContext.sourcesUsed.slice(0, 5).map((source) => `Source: ${source.title} (${source.kind})`),
      truncate(summary, 2400),
    ],
  };
}

export function buildAcceleratorAssistantMemoryPacket(args: {
  dataPack: AcceleratorDataPack;
  sourceContext: AcceleratorPortfolioAssistantSourceContext;
  queryText?: string | null;
  retrievalPlan?: AcceleratorRetrievalPlan | null;
}): AcceleratorAssistantMemoryPacket {
  const retrievalPlan = args.retrievalPlan ?? buildAcceleratorRetrievalPlan({
    query: args.queryText,
    actorClass: "founder",
    surface: "portal_assistant",
    redactionMode: "redacted",
    visibility: "redacted",
    embeddedAt: args.sourceContext.sourcesUsed.length > 0 ? new Date().toISOString() : null,
  });
  const primitives = orderByAcceleratorRetrievalPlan(retrievalPlan, [
    buildBlockPocketPrimitive({
      dataPack: args.dataPack,
      sourceContext: args.sourceContext,
      queryText: args.queryText,
    }),
    buildPitchPrimitive(args.dataPack),
    buildQuestionnairePrimitive(args.dataPack),
    buildRequestStatusPrimitive(args.dataPack),
    buildRecentActivityPrimitive(args.dataPack),
    buildDocumentWorkspacePrimitive(args.dataPack),
    buildDocumentPrimitive(args.sourceContext),
  ].filter((primitive): primitive is AcceleratorAssistantMemoryPrimitive => Boolean(primitive)));

  return {
    scope: {
      surface: "portal_assistant",
      level: "founder",
      label: args.dataPack.startup.name,
      strictFounderScoped: true,
    },
    retrievalPlan,
    primitives,
  };
}

export function renderAcceleratorAssistantMemoryPacket(packet: AcceleratorAssistantMemoryPacket) {
  if (packet.primitives.length === 0) return "";

  return [
    `Scope: ${packet.scope.level} - ${packet.scope.label} - strict founder scoped`,
    `Retrieval plan: ${packet.retrievalPlan.intent} - ${packet.retrievalPlan.visibility} - fresh=${packet.retrievalPlan.freshness.fresh}`,
    ...packet.primitives.flatMap((primitive) => [
      "",
      `[Memory: ${primitive.title}]`,
      `Kind: ${primitive.kind}`,
      `Source: ${primitive.source}`,
      `Confidence: ${primitive.confidence}`,
      `Summary: ${primitive.summary}`,
      ...primitive.lines,
    ]),
  ].join("\n");
}
