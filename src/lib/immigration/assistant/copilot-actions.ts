import type {
  ImmigrationWorkspacePersonSummary,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceRequestSummary,
  ImmigrationWorkspaceRequestStatus,
} from "@/lib/immigration/workspace/types";
import type {
  PortalAssistantMode,
  PortalAssistantNextAction,
  PortalAssistantNextActionKind,
} from "@/lib/portal-ai/core/response";

export type ImmigrationAssistantActionCatalogEntry = {
  actionId: string;
  kind: PortalAssistantNextActionKind;
  label: string;
  summary: string;
  rank: number;
  requestId?: string;
  requestGroupId?: string;
  targetId?: string;
  pageCardId?: string;
  blocking?: boolean;
  smartIntake?: boolean;
  stageKey?: string;
  personId?: string | null;
};

const ADVANCED_REQUEST_STATUSES = new Set<ImmigrationWorkspaceRequestStatus>([
  "submitted",
  "processing",
  "review_needed",
]);

function readStageOrder(snapshot: ImmigrationWorkspacePublicSnapshot) {
  return new Map(
    snapshot.workspace.stageCatalog.map((stage) => [stage.key, stage.sortOrder]),
  );
}

function readRequestStatusRank(status: ImmigrationWorkspaceRequestStatus) {
  switch (status) {
    case "requested":
      return 0;
    case "viewed":
      return 1;
    case "in_progress":
      return 2;
    case "draft":
      return 3;
    case "submitted":
      return 4;
    case "processing":
      return 5;
    case "review_needed":
      return 6;
    case "rejected":
      return 7;
    case "expired":
      return 8;
    case "done":
      return 9;
    default:
      return 10;
  }
}

function readDueRank(value: string | null) {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const timestamp = new Date(value).getTime();
  return Number.isNaN(timestamp) ? Number.MAX_SAFE_INTEGER : timestamp;
}

function readPersonPriority(args: {
  personId: string | null;
  currentFamilyMemberId: string | null;
  peopleById: Map<string, ImmigrationWorkspacePersonSummary>;
}) {
  if (args.personId && args.currentFamilyMemberId && args.personId === args.currentFamilyMemberId) {
    return 0;
  }

  const person = args.personId ? args.peopleById.get(args.personId) ?? null : null;
  if (person?.roleKey === "principal_applicant") {
    return 1;
  }

  if (!args.personId) {
    return 2;
  }

  return 3;
}

function compareCatalogEntries(left: ImmigrationAssistantActionCatalogEntry, right: ImmigrationAssistantActionCatalogEntry) {
  if (left.rank !== right.rank) {
    return left.rank - right.rank;
  }

  return left.label.localeCompare(right.label);
}

function compareRequests(
  left: ImmigrationWorkspaceRequestSummary,
  right: ImmigrationWorkspaceRequestSummary,
  args: {
    stageOrder: Map<string, number>;
    currentStageKey: string;
    currentFamilyMemberId: string | null;
    peopleById: Map<string, ImmigrationWorkspacePersonSummary>;
  },
) {
  if (left.blocking !== right.blocking) {
    return left.blocking ? -1 : 1;
  }

  const leftStageDistance = Math.abs((args.stageOrder.get(left.stageKey) ?? 999) - (args.stageOrder.get(args.currentStageKey) ?? 0));
  const rightStageDistance = Math.abs((args.stageOrder.get(right.stageKey) ?? 999) - (args.stageOrder.get(args.currentStageKey) ?? 0));
  if (leftStageDistance !== rightStageDistance) {
    return leftStageDistance - rightStageDistance;
  }

  const leftDueRank = readDueRank(left.dueAt);
  const rightDueRank = readDueRank(right.dueAt);
  if (leftDueRank !== rightDueRank) {
    return leftDueRank - rightDueRank;
  }

  const leftPersonPriority = readPersonPriority({
    personId: left.personId,
    currentFamilyMemberId: args.currentFamilyMemberId,
    peopleById: args.peopleById,
  });
  const rightPersonPriority = readPersonPriority({
    personId: right.personId,
    currentFamilyMemberId: args.currentFamilyMemberId,
    peopleById: args.peopleById,
  });
  if (leftPersonPriority !== rightPersonPriority) {
    return leftPersonPriority - rightPersonPriority;
  }

  const leftStatusRank = readRequestStatusRank(left.status);
  const rightStatusRank = readRequestStatusRank(right.status);
  if (leftStatusRank !== rightStatusRank) {
    return leftStatusRank - rightStatusRank;
  }

  return left.title.localeCompare(right.title);
}

export function buildImmigrationAssistantActionCatalog(
  snapshot: ImmigrationWorkspacePublicSnapshot,
): ImmigrationAssistantActionCatalogEntry[] {
  const { workspace } = snapshot;
  const stageOrder = readStageOrder(snapshot);
  const peopleById = new Map(workspace.people.map((person) => [person.id, person]));
  const requests = [...workspace.requests].sort((left, right) => compareRequests(left, right, {
    stageOrder,
    currentStageKey: workspace.matter.currentStage,
    currentFamilyMemberId: workspace.currentFamilyMemberId,
    peopleById,
  }));

  const requestGroups = workspace.requestGroups ?? [];
  const actionCatalog: ImmigrationAssistantActionCatalogEntry[] = [];
  const rankByRequestId = new Map<string, number>();
  const documentsCard = workspace.cards.find((card) => card.widgetType === "document_list") ?? null;
  const bookingCard = workspace.cards.find((card) => card.widgetType === "appointment_scheduler") ?? null;
  const noteCard = workspace.cards.find((card) => card.widgetType === "consultant_note") ?? null;

  requests.forEach((request, index) => {
    const rank = index + 1;
    rankByRequestId.set(request.id, rank);

    actionCatalog.push({
      actionId: `open-request:${request.id}`,
      kind: "open_request",
      label: `Open ${request.title}`,
      summary: `${request.blocking ? "Blocking" : "Open"} request in ${request.stageKey.replace(/_/g, " ")}${request.personId ? " for the selected family member" : ""}.`,
      rank,
      requestId: request.id,
      requestGroupId: request.requestGroupId ?? undefined,
      targetId: `request:${request.id}`,
      blocking: request.blocking,
      smartIntake: Boolean(request.smartIntake),
      stageKey: request.stageKey,
      personId: request.personId,
    });

    if (request.surfaceType === "documents" && request.status !== "done" && !ADVANCED_REQUEST_STATUSES.has(request.status)) {
      actionCatalog.push({
        actionId: `start-upload:${request.id}`,
        kind: "start_upload",
        label: `Start upload for ${request.title}`,
        summary: `Open the document request surface for ${request.title}.`,
        rank,
        requestId: request.id,
        requestGroupId: request.requestGroupId ?? undefined,
        targetId: `request:${request.id}`,
        blocking: request.blocking,
        smartIntake: false,
        stageKey: request.stageKey,
        personId: request.personId,
      });
    }

    if (
      request.surfaceType === "info"
      && request.infoRequest?.acknowledgeRequired
      && request.status !== "done"
    ) {
      actionCatalog.push({
        actionId: `acknowledge-info:${request.id}`,
        kind: "acknowledge_info",
        label: request.infoRequest.acknowledgementLabel ?? `Acknowledge ${request.title}`,
        summary: `Acknowledge the information request "${request.title}".`,
        rank,
        requestId: request.id,
        requestGroupId: request.requestGroupId ?? undefined,
        targetId: `request:${request.id}`,
        blocking: request.blocking,
        smartIntake: false,
        stageKey: request.stageKey,
        personId: request.personId,
      });
    }
  });

  requestGroups.forEach((group) => {
    const openRequestIds = group.requestIds.filter((requestId) => rankByRequestId.has(requestId));
    if (openRequestIds.length === 0) {
      return;
    }

    const groupRank = openRequestIds
      .map((requestId) => rankByRequestId.get(requestId) ?? Number.MAX_SAFE_INTEGER)
      .sort((left, right) => left - right)[0] ?? Number.MAX_SAFE_INTEGER;
    const hasBlockingChild = openRequestIds.some((requestId) => {
      const request = workspace.requests.find((entry) => entry.id === requestId);
      return Boolean(request?.blocking && request.status !== "done");
    });
    const hasSmartIntakeChild = openRequestIds.some((requestId) => {
      const request = workspace.requests.find((entry) => entry.id === requestId);
      return Boolean(request?.smartIntake);
    });

    actionCatalog.push({
      actionId: `open-request-group:${group.id}`,
      kind: "open_request_group",
      label: `Review ${group.title}`,
      summary: `${group.completion.openCount} open requirement${group.completion.openCount === 1 ? "" : "s"} in ${group.stageKey.replace(/_/g, " ")}.`,
      rank: groupRank,
      requestGroupId: group.id,
      targetId: `request-group:${group.id}`,
      blocking: hasBlockingChild,
      smartIntake: hasSmartIntakeChild,
      stageKey: group.stageKey,
    });
  });

  if (documentsCard) {
    actionCatalog.push({
      actionId: `open-documents-page:${documentsCard.id}`,
      kind: "open_documents_page",
      label: "Open documents",
      summary: "Open the full documents page for uploaded case evidence.",
      rank: 50,
      pageCardId: documentsCard.id,
      targetId: documentsCard.drillTargetId,
    });
  }

  if (bookingCard) {
    actionCatalog.push({
      actionId: `open-booking-page:${bookingCard.id}`,
      kind: "open_booking_page",
      label: "Open booking",
      summary: "Open the booking page for calls and appointment help.",
      rank: 60,
      pageCardId: bookingCard.id,
      targetId: bookingCard.drillTargetId,
    });
  }

  actionCatalog.push({
    actionId: bookingCard
      ? `escalate-consultant:${bookingCard.id}`
      : noteCard
        ? `escalate-consultant:${noteCard.id}`
        : "escalate-consultant:workspace",
    kind: "escalate_consultant",
    label: bookingCard ? "Contact your consultant" : "Open consultant updates",
    summary: bookingCard
      ? "Consultant review is required, so route the client to the live booking surface."
      : "Consultant review is required, so route the client to the consultant note history.",
    rank: 70,
    pageCardId: bookingCard?.id,
    targetId: bookingCard?.drillTargetId ?? noteCard?.drillTargetId ?? "matter:consultant-note",
  });

  return actionCatalog.sort(compareCatalogEntries);
}

export function findImmigrationAssistantActionById(
  catalog: readonly ImmigrationAssistantActionCatalogEntry[],
  actionId: string | null | undefined,
) {
  if (!actionId) {
    return null;
  }

  return catalog.find((entry) => entry.actionId === actionId) ?? null;
}

export function toPortalAssistantNextAction(
  entry: ImmigrationAssistantActionCatalogEntry | null,
): PortalAssistantNextAction | null {
  if (!entry) {
    return null;
  }

  return {
    actionId: entry.actionId,
    label: entry.label,
    kind: entry.kind,
  };
}

function pickFirstCatalogAction(
  catalog: readonly ImmigrationAssistantActionCatalogEntry[],
  predicate: (entry: ImmigrationAssistantActionCatalogEntry) => boolean,
) {
  return catalog.find(predicate) ?? null;
}

export function buildFallbackImmigrationAssistantNextAction(args: {
  mode: PortalAssistantMode;
  catalog: readonly ImmigrationAssistantActionCatalogEntry[];
}) {
  switch (args.mode) {
    case "next_step":
      return toPortalAssistantNextAction(
        pickFirstCatalogAction(args.catalog, (entry) => (
          (entry.kind === "open_request_group" || entry.kind === "open_request")
          && Boolean(entry.blocking)
        )) ?? pickFirstCatalogAction(args.catalog, (entry) => (
          entry.kind === "open_request_group" || entry.kind === "open_request"
        )),
      );
    case "smart_intake":
      return toPortalAssistantNextAction(
        pickFirstCatalogAction(args.catalog, (entry) => (
          (entry.kind === "open_request" || entry.kind === "open_request_group")
          && Boolean(entry.smartIntake)
        )),
      );
    case "document_evidence":
      return toPortalAssistantNextAction(
        pickFirstCatalogAction(args.catalog, (entry) => entry.kind === "open_documents_page"),
      );
    case "booking":
      return toPortalAssistantNextAction(
        pickFirstCatalogAction(args.catalog, (entry) => entry.kind === "open_booking_page")
          ?? pickFirstCatalogAction(args.catalog, (entry) => entry.kind === "escalate_consultant"),
      );
    case "escalation":
      return toPortalAssistantNextAction(
        pickFirstCatalogAction(args.catalog, (entry) => entry.kind === "escalate_consultant"),
      );
    case "case_status":
    default:
      return null;
  }
}

export function buildImmigrationAssistantActionCatalogPrompt(
  catalog: readonly ImmigrationAssistantActionCatalogEntry[],
) {
  if (catalog.length === 0) {
    return "[Available Actions]\nNo portal actions are available for this turn.";
  }

  return [
    "[Available Actions]",
    ...catalog.map((entry) => (
      `- ${entry.actionId} | kind=${entry.kind} | label=${entry.label} | rank=${entry.rank} | ${entry.summary}`
    )),
  ].join("\n");
}
