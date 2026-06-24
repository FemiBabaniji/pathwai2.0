import { getPortalAttentionRegistryMapFromDb } from "@/lib/data/queries/portal-attention";
import type {
  PortalAttentionDefinition,
  PortalAttentionStage,
  PortalAttentionType,
} from "@/lib/portal/attention-registry";
import type { EngagementPhase } from "@/types/engagement";

export type RevenueRoomAttentionItem = {
  type: PortalAttentionType;
  detail: string;
  label?: string;
  cta?: string;
  primary?: boolean;
};

export type RevenueRoomAttentionMap = Partial<Record<PortalAttentionStage, RevenueRoomAttentionItem[]>>;

export type RevenueRoomAttentionBlock = {
  blockType?: string | null;
  storagePath?: string | null;
  caption?: string | null;
  createdBy?: string | null;
  createdAt?: string | null;
  metadata?: Record<string, unknown> | null;
};

export type RevenueRoomAttentionRoom = {
  key: string;
  label?: string | null;
  type?: string | null;
  visibility?: string | null;
  blocks?: RevenueRoomAttentionBlock[];
};

export type RevenueRoomAttentionEvent = {
  eventType: string;
  createdAt?: string | null;
  actorType?: string | null;
  payload?: Record<string, unknown> | null;
};

export type RevenueRoomAttentionFacts = {
  phase: EngagementPhase;
  contractValueLabel: string;
  updatedLabel: string;
  latestChanges: string[];
  rooms: RevenueRoomAttentionRoom[];
  events: RevenueRoomAttentionEvent[];
  hasPrimaryContact: boolean;
  previousViewedAt?: string | null;
};

const stagePriority: Record<PortalAttentionStage, PortalAttentionType[]> = {
  discovery: ["forms", "messages", "files", "missing_info", "meetings"],
  recommendation: ["approvals", "messages", "files", "contracts", "forms", "missing_info"],
  decision: ["billing", "contracts", "approvals", "messages", "files", "onboarding"],
  delivery: ["tasks", "deliverables", "files", "messages", "meetings", "billing", "onboarding", "contracts"],
};

function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return count === 1 ? singular : plural;
}

function isDateAfter(value?: string | null, compareTo?: string | null) {
  if (!value || !compareTo) return false;
  const left = new Date(value).getTime();
  const right = new Date(compareTo).getTime();
  if (Number.isNaN(left) || Number.isNaN(right)) return false;
  return left > right;
}

function mapPhaseToRevenueStage(phase: EngagementPhase): PortalAttentionStage {
  switch (phase) {
    case "intake":
    case "qualification":
      return "discovery";
    case "proposal":
      return "recommendation";
    case "negotiation":
      return "decision";
    case "signed":
    case "delivery":
    case "completed":
    case "archived":
      return "delivery";
    default:
      return "discovery";
  }
}

function createAttentionItem(
  definition: PortalAttentionDefinition,
  detail: string,
  overrides?: Partial<Omit<RevenueRoomAttentionItem, "type" | "detail">>,
): RevenueRoomAttentionItem {
  return {
    type: definition.type,
    detail,
    label: overrides?.label ?? definition.compact.defaultLabel,
    cta: overrides?.cta ?? definition.compact.defaultCta,
    primary: overrides?.primary ?? definition.compact.defaultPrimary,
  };
}

export async function buildRevenueRoomAttentionMap(
  facts: RevenueRoomAttentionFacts,
): Promise<RevenueRoomAttentionMap> {
  const registryMap = await getPortalAttentionRegistryMapFromDb();
  const visibleRooms = facts.rooms.filter((room) => room.visibility === "client_view" || room.visibility === "client_edit");
  const clientEditableRooms = visibleRooms.filter((room) => room.visibility === "client_edit");
  const visibleBlocks = visibleRooms.flatMap((room) => room.blocks ?? []);
  const documentRooms = visibleRooms.filter((room) => room.type === "documents" || room.key === "documents");
  const deliverableRooms = visibleRooms.filter((room) => room.type === "deliverables");
  const meetingRooms = visibleRooms.filter((room) => room.type === "meetings");
  const fileBlocks = visibleBlocks.filter((block) =>
    Boolean(
      block.storagePath
      || block.blockType === "file"
      || (block.metadata && typeof block.metadata.mimeType === "string"),
    ),
  );
  const deliverableBlocks = deliverableRooms.flatMap((room) => room.blocks ?? []);
  const documentBlocks = documentRooms.flatMap((room) => room.blocks ?? []);
  const clientContextEvents = facts.events.filter((event) => event.eventType === "client_context_submitted");
  const clientFileEvents = facts.events.filter((event) => event.eventType === "client_file_uploaded");
  const recentEvents = facts.events.filter((event) => event.eventType !== "portal_viewed");
  const unseenEvents = facts.previousViewedAt
    ? recentEvents.filter((event) => isDateAfter(event.createdAt, facts.previousViewedAt))
    : recentEvents;
  const openClientInputRooms = clientEditableRooms.filter((room) => {
    const blocks = room.blocks ?? [];
    return !blocks.some((block) => block.createdBy === "client");
  }).length;
  const currentStage = mapPhaseToRevenueStage(facts.phase);
  const contractValueKnown = facts.contractValueLabel.trim().length > 0 && facts.contractValueLabel !== "Commercial approval";

  const candidates = new Map<PortalAttentionType, RevenueRoomAttentionItem>();

  const formsDefinition = registryMap.forms;
  if (clientContextEvents.length > 0 || openClientInputRooms > 0) {
    const detail = clientContextEvents.length > 0
      ? `${clientContextEvents.length} submitted ${pluralize(clientContextEvents.length, "response")} ready for review`
      : `${openClientInputRooms} client input ${pluralize(openClientInputRooms, "request")} ${openClientInputRooms === 1 ? "is" : "are"} waiting for a response`;
    candidates.set(
      "forms",
      createAttentionItem(formsDefinition, detail, {
        cta: clientContextEvents.length > 0 ? "Review form" : formsDefinition.compact.defaultCta,
        primary: clientContextEvents.length === 0,
      }),
    );
  }

  const messagesDefinition = registryMap.messages;
  if (recentEvents.length > 0 || facts.latestChanges.length > 0) {
    const eventCount = unseenEvents.length > 0 ? unseenEvents.length : Math.max(recentEvents.length, facts.latestChanges.length);
    const detail = unseenEvents.length > 0
      ? `${eventCount} recent ${pluralize(eventCount, "update")} since the last visit`
      : `${eventCount} recent room ${pluralize(eventCount, "update")} ${eventCount === 1 ? "is" : "are"} available`;
    candidates.set(
      "messages",
      createAttentionItem(messagesDefinition, detail, {
        primary: currentStage === "recommendation" && unseenEvents.length > 0,
      }),
    );
  }

  const filesDefinition = registryMap.files;
  if (fileBlocks.length > 0 || clientFileEvents.length > 0 || clientEditableRooms.length > 0) {
    const fileCount = Math.max(fileBlocks.length, clientFileEvents.length);
    const detail = fileCount > 0
      ? `${fileCount} ${pluralize(fileCount, "file")} ${fileCount === 1 ? "is" : "are"} attached in the room`
      : "Upload supporting files or notes to this room";
    candidates.set(
      "files",
      createAttentionItem(filesDefinition, detail, {
        cta: fileCount > 0 ? filesDefinition.compact.defaultCta : "Upload file",
      }),
    );
  }

  const contractsDefinition = registryMap.contracts;
  if (
    facts.phase === "proposal"
    || facts.phase === "negotiation"
    || facts.phase === "signed"
    || facts.phase === "delivery"
    || facts.phase === "completed"
    || facts.phase === "archived"
    || documentBlocks.length > 0
  ) {
    const detail = facts.phase === "proposal"
      ? "Agreement draft is being prepared for review"
      : facts.phase === "negotiation"
        ? "Agreement is ready for review and signature"
        : "Agreement is attached to the engagement";
    candidates.set(
      "contracts",
      createAttentionItem(contractsDefinition, detail, {
        cta: facts.phase === "negotiation" ? "Review contract" : contractsDefinition.compact.defaultCta,
        primary: facts.phase === "negotiation",
      }),
    );
  }

  const billingDefinition = registryMap.billing;
  if (
    contractValueKnown
    && (facts.phase === "negotiation" || facts.phase === "signed" || facts.phase === "delivery" || facts.phase === "completed" || facts.phase === "archived")
  ) {
    const detail = facts.phase === "negotiation"
      ? `${facts.contractValueLabel} is ready for payment`
      : `${facts.contractValueLabel} is recorded for this engagement`;
    candidates.set(
      "billing",
      createAttentionItem(billingDefinition, detail, {
        cta: facts.phase === "negotiation" ? "Pay now" : billingDefinition.compact.defaultCta,
        primary: facts.phase === "negotiation",
      }),
    );
  }

  const approvalsDefinition = registryMap.approvals;
  if (facts.phase === "proposal" || facts.phase === "negotiation") {
    const detail = facts.phase === "proposal"
      ? "Recommended plan is ready for client approval"
      : "Final approval is needed before kickoff";
    candidates.set(
      "approvals",
      createAttentionItem(approvalsDefinition, detail, {
        primary: true,
      }),
    );
  }

  const meetingsDefinition = registryMap.meetings;
  const meetingBlockCount = meetingRooms.flatMap((room) => room.blocks ?? []).length;
  if (meetingRooms.length > 0 || recentEvents.some((event) => event.eventType.includes("checkpoint") || event.eventType.includes("meeting"))) {
    const detail = meetingBlockCount > 0
      ? `${meetingBlockCount} meeting ${pluralize(meetingBlockCount, "update")} ${meetingBlockCount === 1 ? "is" : "are"} available`
      : "Book or confirm the next review";
    candidates.set("meetings", createAttentionItem(meetingsDefinition, detail));
  }

  const tasksDefinition = registryMap.tasks;
  if (currentStage === "delivery") {
    const taskCount = Math.max(openClientInputRooms, unseenEvents.length, facts.latestChanges.length, 1);
    const detail = `${taskCount} delivery ${pluralize(taskCount, "task")} currently ${taskCount === 1 ? "needs" : "need"} review`;
    candidates.set(
      "tasks",
      createAttentionItem(tasksDefinition, detail, {
        primary: true,
      }),
    );
  }

  const missingInfoDefinition = registryMap.missing_info;
  if (openClientInputRooms > 0 || !facts.hasPrimaryContact) {
    const detail = !facts.hasPrimaryContact
      ? "Primary contact details still need to be added"
      : `${openClientInputRooms} ${pluralize(openClientInputRooms, "room")} ${openClientInputRooms === 1 ? "is" : "are"} waiting on missing client context`;
    candidates.set("missing_info", createAttentionItem(missingInfoDefinition, detail));
  }

  const deliverablesDefinition = registryMap.deliverables;
  if (deliverableBlocks.length > 0 && (currentStage === "recommendation" || currentStage === "delivery")) {
    const detail = `${deliverableBlocks.length} ${pluralize(deliverableBlocks.length, "deliverable")} ready to review`;
    candidates.set("deliverables", createAttentionItem(deliverablesDefinition, detail));
  }

  const onboardingDefinition = registryMap.onboarding;
  if (facts.phase === "signed" || facts.phase === "delivery") {
    const detail = facts.phase === "signed"
      ? "Kickoff and onboarding can start now"
      : "Onboarding steps stay active in this room";
    candidates.set(
      "onboarding",
      createAttentionItem(onboardingDefinition, detail, {
        primary: facts.phase === "signed",
      }),
    );
  }

  return Object.fromEntries(
    (Object.keys(stagePriority) as PortalAttentionStage[]).map((stage) => {
      const items = stagePriority[stage]
        .filter((type) => {
          const candidate = candidates.get(type);
          const definition = registryMap[type];
          return Boolean(candidate && definition.supportedStages.includes(stage));
        })
        .map((type) => candidates.get(type)!)
        .slice(0, 4);

      return [stage, items];
    }),
  ) as RevenueRoomAttentionMap;
}

