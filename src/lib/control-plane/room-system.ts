import { buildFleetRows, getObjective } from "./fleet";
import type {
  FleetRoomType,
  IntakeRecord,
  RoomTypeDefinition,
} from "./types";
import type { EngagementSummary } from "@/types/engagement";

export const VALID_ROOM_TYPES: FleetRoomType[] = [
  "sales",
  "onboarding",
  "engagement",
  "renewal",
];

const ROOM_TYPE_DEFINITIONS: Record<FleetRoomType, RoomTypeDefinition> = {
  sales: {
    id: "sales",
    label: "Sales Room",
    fleetLabel: "Sales Fleet",
    entersFrom: "Qualified lead, proposal, or negotiation stage",
    defaultObjective: "Book a call, align on scope, or approve the proposal",
    requiredBeforeLive: ["Client", "Owner", "Primary contact", "Commercial summary"],
    entryRules: [
      "Create when a qualified lead moves into proposal or negotiation.",
      "Allow manual create for strategic accounts before proposal is sent.",
    ],
    defaults: [
      "Default objective: approve proposal",
      "Default layout: commercial room",
    ],
    automation: [
      "Move to Needs Update when buyer activity goes quiet for 5 days.",
      "Move to At Risk when pricing or source evidence is missing.",
    ],
    exceptions: [
      "Possible duplicate lead",
      "Missing commercial owner",
      "Proposal artifact not synced",
    ],
  },
  onboarding: {
    id: "onboarding",
    label: "Onboarding Room",
    fleetLabel: "Onboarding Fleet",
    entersFrom: "Closed won, signed, or kickoff handoff",
    defaultObjective: "Confirm kickoff and complete setup",
    requiredBeforeLive: ["Client", "Owner", "Kickoff date", "Setup checklist"],
    entryRules: [
      "Create when a closed-won or signed engagement needs kickoff coordination.",
      "Allow manual create when an onboarding handoff is initiated outside CRM.",
    ],
    defaults: [
      "Default objective: prepare kickoff and confirm handoff",
      "Default layout: onboarding room",
    ],
    automation: [
      "Move to Needs Update when kickoff slips or setup ages past 5 days.",
      "Move to At Risk when owner or onboarding source data is missing.",
    ],
    exceptions: [
      "Missing kickoff owner",
      "Duplicate onboarding handoff",
      "No setup source connected",
    ],
  },
  engagement: {
    id: "engagement",
    label: "Engagement Room",
    fleetLabel: "Engagement Fleet",
    entersFrom: "Active delivery, milestone sync, or ongoing review",
    defaultObjective: "Review progress and confirm the next milestone",
    requiredBeforeLive: ["Client", "Owner", "Next step", "Delivery source health"],
    entryRules: [
      "Create when active delivery starts or a milestone handoff is complete.",
      "Allow manual create for ongoing advisory relationships.",
    ],
    defaults: [
      "Default objective: review next milestone",
      "Default layout: delivery room",
    ],
    automation: [
      "Move to Needs Update when the room ages beyond 5 days without a fresh update.",
      "Move to At Risk when required source data is missing or review debt is critical.",
    ],
    exceptions: [
      "Duplicate client match",
      "Missing owner",
      "No delivery source linked",
    ],
  },
  renewal: {
    id: "renewal",
    label: "Renewal Room",
    fleetLabel: "Renewal Fleet",
    entersFrom: "Outcome review, renewal window, or archived engagement follow-up",
    defaultObjective: "Review outcomes and prepare renewal",
    requiredBeforeLive: ["Client", "Owner", "Renewal window", "Outcome summary"],
    entryRules: [
      "Create when an engagement enters the renewal window or outcome review.",
      "Allow manual create for expansion planning before formal renewal.",
    ],
    defaults: [
      "Default objective: approve renewal",
      "Default layout: renewal room",
    ],
    automation: [
      "Move to Needs Update when activity goes quiet inside the renewal window.",
      "Move to At Risk when renewal timing or outcome evidence is missing.",
    ],
    exceptions: [
      "No recent client activity",
      "Missing renewal owner",
      "Outcome summary not linked",
    ],
  },
};

export function isFleetRoomType(value: string): value is FleetRoomType {
  return VALID_ROOM_TYPES.includes(value as FleetRoomType);
}

export function formatRoomTypeLabel(roomType: FleetRoomType) {
  return ROOM_TYPE_DEFINITIONS[roomType].label.replace(" Room", "");
}

export function getRoomTypeDefinitions() {
  return VALID_ROOM_TYPES.map((roomType) => ROOM_TYPE_DEFINITIONS[roomType]);
}

export function getRoomTypeDefinition(roomType: FleetRoomType) {
  return ROOM_TYPE_DEFINITIONS[roomType];
}

export function getIntakeTriggerLabel(roomType: FleetRoomType) {
  if (roomType === "sales") return "Proposal or negotiation signal";
  if (roomType === "onboarding") return "Closed won or kickoff handoff";
  if (roomType === "engagement") return "Delivery update or milestone sync";
  return "Renewal window or outcome review";
}

export function buildIntakeRecords(engagements: EngagementSummary[]): IntakeRecord[] {
  const rows = buildFleetRows(engagements);

  return rows
    .filter((row) => row.outputFlags.hasBlockedSources || row.outputFlags.hasValidationErrors || row.outputFlags.hasPendingCriticalReview)
    .map((row) => {
      const matchStatus =
        row.engagement.clientId || row.engagement.clientName
          ? row.outputFlags.hasBlockedSources
            ? "matched"
            : "possible_duplicate"
          : "unmatched";

      const requiredDataStatus =
        row.outputFlags.hasBlockedSources || row.outputFlags.hasValidationErrors
          ? "missing_required"
          : row.outputFlags.hasPendingCriticalReview
            ? "blocked"
            : "complete";

      const triageStatus =
        row.outputFlags.hasBlockedSources || row.outputFlags.hasValidationErrors || row.outputFlags.hasPendingCriticalReview
          ? "needs_triage"
          : "auto_routed";

      const resolution =
        triageStatus === "needs_triage"
          ? matchStatus === "possible_duplicate"
            ? "merge_candidate"
            : "hold"
          : "create_room";

      const normalizedPayload = {
        engagementId: row.engagementId,
        clientName: row.clientName,
        engagementName: row.engagementName,
        objective: getObjective(row.engagement),
        sourceHealth: row.sourceHealth,
        outputState: row.outputState,
      };

      return {
        id: row.engagementId,
        source: row.engagement.source || "Workspace source",
        sourceRecordId: row.engagementId,
        roomType: row.roomType,
        clientName: row.clientName,
        title: row.engagementName,
        normalizedPayload,
        identityMatch:
          matchStatus === "matched"
            ? `${row.clientName} matched`
            : matchStatus === "possible_duplicate"
              ? `Possible duplicate: ${row.clientName}`
              : "No client match found",
        matchStatus,
        requiredDataStatus,
        triageStatus,
        resolution,
        reason:
          row.outputFlags.hasBlockedSources
            ? row.sourceHealthSummary
            : row.outputFlags.hasPendingCriticalReview
              ? "Critical review is still blocking room creation or update."
              : "Required room data is incomplete.",
        updatedAt: row.engagement.lastActivityAt ?? null,
      };
    });
}
