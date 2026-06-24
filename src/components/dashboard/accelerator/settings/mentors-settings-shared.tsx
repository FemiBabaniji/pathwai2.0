"use client";

import type { Dispatch, SetStateAction } from "react";
import type { AcceleratorMentorAssignmentRecommendationRecord } from "@/lib/accelerator/mentor-recommendations";
import {
  SettingsAvatar,
  SettingsBadge,
  type SettingsDrawerView,
  SettingsLedgerHeader,
  SettingsLedgerRow,
  SettingsSelect,
  SettingsUtilityButton,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { buildInitials, formatDateLabel, mentorStatusMeta, mentorWorkspaceAccessMeta } from "./settings-page-helpers";
import { DrawerMeta, DrawerStat, toneForIndex } from "./settings-page-view-drawer";
import type { AcceleratorAdminFounderRow, SettingsAssignment, SettingsMentor, SettingsMentorAccess } from "./settings-page-types";

export type MentorsSettingsViewProps = {
  assignmentBusyKey: string | null;
  assignmentDrafts: Record<string, string>;
  assignmentsByPortalId: ReadonlyMap<string, SettingsAssignment[]>;
  editingAssignments: boolean;
  founders: readonly AcceleratorAdminFounderRow[];
  handleAssignMentor: (portalId: string) => Promise<void>;
  handleRemoveAssignment: (assignment: SettingsAssignment) => Promise<void>;
  mentorAccessByMentorId: ReadonlyMap<string, SettingsMentorAccess>;
  mentors: SettingsMentor[];
  mentorRecommendationBusyId: string | null;
  mentorRecommendations: readonly AcceleratorMentorAssignmentRecommendationRecord[];
  onOpenDrawer: (view: SettingsDrawerView) => void;
  onResolveMentorRecommendation: (args: {
    recommendationId: string;
    action: "accept" | "dismiss";
    mentorId?: string | null;
    note?: string | null;
  }) => Promise<void>;
  operatorCanControlReviewDecisions?: boolean;
  setAssignmentDrafts: Dispatch<SetStateAction<Record<string, string>>>;
};

export function openRegistryDrawer(args: Pick<MentorsSettingsViewProps, "mentorAccessByMentorId" | "mentors" | "onOpenDrawer">) {
  args.onOpenDrawer({
    section: "Mentors",
    title: "Registry",
    source: <DrawerMeta><DrawerStat label="Total" value={String(args.mentors.length)} /><DrawerStat label="Active" value={String(args.mentors.filter((mentor) => mentor.availability !== "paused").length)} /></DrawerMeta>,
    body: (
      <div>
        <SettingsLedgerHeader columns="1.2fr 1fr 110px 120px"><div>Mentor</div><div>Email</div><div>Status</div><div>Added</div></SettingsLedgerHeader>
        {args.mentors.length === 0 ? (
          <div className="px-5 py-6 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>No mentors in the registry yet.</div>
        ) : args.mentors.map((mentor, index) => {
          const status = mentorStatusMeta(mentor);
          const accessSummary = args.mentorAccessByMentorId.get(mentor.mentorId);
          const access = mentorWorkspaceAccessMeta({ access: accessSummary, assignmentCount: accessSummary?.assignedPortalCount ?? 0 });
          return (
            <SettingsLedgerRow key={mentor.mentorId} columns="1.2fr 1fr 110px 120px">
              <div className="flex items-center gap-3">
                <SettingsAvatar label={buildInitials(mentor.mentorName)} tone={toneForIndex(index)} />
                <div className="min-w-0">
                  <div>{mentor.mentorName}</div>
                  <div className="truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>{mentor.headline ?? "Mentor profile pending"}</div>
                </div>
              </div>
              <div className="truncate" style={{ color: "var(--color-bfn-ink-3)" }}>{mentor.email ?? "Email pending"}</div>
              <div>
                <div className="grid gap-1">
                  <SettingsBadge tone={status.tone === "active" ? "success" : status.tone === "pending" ? "warning" : "neutral"} value={status.label} />
                  <span className="text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>{access.label}</span>
                </div>
              </div>
              <div suppressHydrationWarning style={{ color: "var(--color-bfn-ink-3)" }}>{formatDateLabel(mentor.updatedAt ?? mentor.createdAt)}</div>
            </SettingsLedgerRow>
          );
        })}
      </div>
    ),
  });
}

export function openAssignmentsDrawer(args: Pick<MentorsSettingsViewProps, "assignmentBusyKey" | "assignmentDrafts" | "assignmentsByPortalId" | "editingAssignments" | "founders" | "handleAssignMentor" | "handleRemoveAssignment" | "mentorAccessByMentorId" | "mentors" | "onOpenDrawer" | "setAssignmentDrafts">) {
  const assignmentCount = Array.from(args.assignmentsByPortalId.values()).reduce((total, items) => total + items.length, 0);
  args.onOpenDrawer({
    section: "Mentors",
    title: "Assignments",
    source: <DrawerMeta><DrawerStat label="Founders" value={String(args.founders.length)} /><DrawerStat label="Active pairings" value={String(assignmentCount)} /></DrawerMeta>,
    body: (
      <div>
        <SettingsLedgerHeader columns="1fr 1fr 1.4fr"><div>Founder</div><div>Venture</div><div>Assigned mentors</div></SettingsLedgerHeader>
        {args.founders.map((founder) => {
          const currentAssignments = args.assignmentsByPortalId.get(founder.portalId) ?? [];
          const availableMentors = args.mentors.filter((mentor) => !currentAssignments.some((assignment) => assignment.mentorId === mentor.mentorId));
          const draftValue = args.assignmentDrafts[founder.portalId] ?? "";
          return (
            <SettingsLedgerRow key={founder.portalId} columns="1fr 1fr 1.4fr">
              <FounderCell founder={founder} />
              <div className="grid gap-2">
                <div className="flex flex-wrap gap-2">
                  {currentAssignments.length === 0 ? <span className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>No mentors assigned yet.</span> : currentAssignments.map((assignment) => (
                    <button key={assignment.id} type="button" disabled={!args.editingAssignments} onClick={args.editingAssignments ? () => void args.handleRemoveAssignment(assignment) : undefined} className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px]" style={{ background: "var(--color-bfn-surface-alt)", borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-2)", opacity: args.editingAssignments ? 1 : 0.8 }}>{assignment.mentorName}</button>
                  ))}
                </div>
                {currentAssignments.length > 0 ? (
                  <div className="flex flex-wrap gap-2 text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    {currentAssignments.map((assignment) => {
                      const access = mentorWorkspaceAccessMeta({ access: args.mentorAccessByMentorId.get(assignment.mentorId), assignmentCount: 1 });
                      return <span key={`${assignment.id}:access`}>{assignment.mentorName} · {access.label}</span>;
                    })}
                  </div>
                ) : null}
                {args.editingAssignments ? (
                  <div className="flex flex-col gap-2 xl:flex-row">
                    <SettingsSelect value={draftValue} onChange={(value) => args.setAssignmentDrafts((current) => ({ ...current, [founder.portalId]: value }))}>
                      <option value="">Choose mentor</option>
                      {availableMentors.map((mentor) => <option key={mentor.mentorId} value={mentor.mentorId}>{mentor.mentorName}</option>)}
                    </SettingsSelect>
                    <SettingsUtilityButton disabled={!draftValue || args.assignmentBusyKey !== null} onClick={() => void args.handleAssignMentor(founder.portalId)}>
                      {args.assignmentBusyKey === `assign:${founder.portalId}:${draftValue}` ? "Working..." : "Add"}
                    </SettingsUtilityButton>
                  </div>
                ) : null}
              </div>
            </SettingsLedgerRow>
          );
        })}
      </div>
    ),
  });
}

export function openRecommendationsDrawer(args: Pick<MentorsSettingsViewProps, "founders" | "mentorRecommendationBusyId" | "mentorRecommendations" | "onOpenDrawer" | "onResolveMentorRecommendation" | "operatorCanControlReviewDecisions">) {
  const pendingRecommendations = args.mentorRecommendations.filter((recommendation) => recommendation.status === "pending");
  args.onOpenDrawer({
    section: "Mentors",
    title: "Recommendation queue",
    source: <DrawerMeta><DrawerStat label="Pending" value={String(pendingRecommendations.length)} /><DrawerStat label="Resolved" value={String(args.mentorRecommendations.length - pendingRecommendations.length)} /></DrawerMeta>,
    body: (
      <div>
        <SettingsLedgerHeader columns="1fr 1fr 1.4fr"><div>Founder</div><div>Recommendation</div><div style={{ textAlign: "right" }}>Decision</div></SettingsLedgerHeader>
        {args.mentorRecommendations.length === 0 ? (
          <div className="px-5 py-6 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>No mentor recommendations are waiting for review.</div>
        ) : args.mentorRecommendations.map((recommendation) => {
          const founder = args.founders.find((entry) => entry.portalId === recommendation.portalId);
          const busy = args.mentorRecommendationBusyId === recommendation.id;
          return (
            <SettingsLedgerRow key={recommendation.id} columns="1fr 1fr 1.4fr">
              <FounderCell founder={founder ?? { founderEmail: null, founderName: "Founder pending", portalId: recommendation.portalId, stage: null, startupName: "Startup" }} />
              <div className="grid gap-2">
                <div><SettingsBadge tone={recommendation.status === "accepted" ? "success" : recommendation.status === "pending" ? "warning" : "neutral"} value={recommendation.status.replace(/_/g, " ")} /></div>
                {recommendation.recommendedMentors.length > 0 ? recommendation.recommendedMentors.map((candidate) => (
                  <div key={`${recommendation.id}:${candidate.mentorId}`} className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    <span style={{ color: "var(--color-bfn-ink-2)" }}>{candidate.mentorName}</span>
                    {candidate.confidence !== null ? ` · ${Math.round(candidate.confidence * 100)}%` : ""}
                  </div>
                )) : <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>No candidate mentors recorded.</div>}
              </div>
              <div className="flex justify-end gap-2">
                {recommendation.status === "pending" ? (
                  <>
                    {recommendation.recommendedMentors.slice(0, 1).map((candidate) => (
                      <SettingsUtilityButton key={candidate.mentorId} disabled={!args.operatorCanControlReviewDecisions || busy} onClick={() => void args.onResolveMentorRecommendation({ recommendationId: recommendation.id, action: "accept", mentorId: candidate.mentorId })}>
                        {busy ? "Working..." : `Accept ${candidate.mentorName.split(" ")[0] ?? candidate.mentorName}`}
                      </SettingsUtilityButton>
                    ))}
                    <SettingsUtilityButton disabled={!args.operatorCanControlReviewDecisions || busy} onClick={() => void args.onResolveMentorRecommendation({ recommendationId: recommendation.id, action: "dismiss" })}>Dismiss</SettingsUtilityButton>
                  </>
                ) : <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{recommendation.status === "accepted" ? "Resolved with assignment" : "Dismissed"}</div>}
              </div>
            </SettingsLedgerRow>
          );
        })}
      </div>
    ),
  });
}

function FounderCell({ founder }: { founder: Pick<AcceleratorAdminFounderRow, "founderEmail" | "founderName" | "startupName" | "stage"> }) {
  return (
    <div className="min-w-0">
      <div>{founder.founderName ?? "Founder"}</div>
      <div className="truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>{founder.founderEmail ?? founder.startupName}</div>
      <div className="text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>{founder.stage ?? founder.startupName}</div>
    </div>
  );
}
