"use client";

import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import {
  mentorCardShadow,
  mentorRegistryPalette,
} from "./operator-mentor-registry-shared";
import OperatorMentorRegistryAssignedPanel from "./OperatorMentorRegistryAssignedPanel";
import OperatorMentorRegistrySuggestedFitsPanel from "./OperatorMentorRegistrySuggestedFitsPanel";
import OperatorMentorRegistrySummaryCards from "./OperatorMentorRegistrySummaryCards";

export default function OperatorMentorRegistryOverview(args: {
  assignedMentors: readonly OperatorWorkspaceMentor[];
  busyKey: string | null;
  detail: OperatorWorkspaceFounderDetail | null;
  founderSummaryLine: string | null;
  mentorMap: Map<string, OperatorWorkspaceMentor>;
  snapshot: OperatorWorkspaceSnapshot;
  toggleAssignment: (mentor: OperatorWorkspaceMentor) => Promise<void>;
}) {
  return (
    <section
      style={{
        background: mentorRegistryPalette.eggshell,
        border: `1px solid ${mentorRegistryPalette.chalk}`,
        padding: 24,
        boxShadow: mentorCardShadow(),
        display: "grid",
        gap: 18,
      }}
    >
      <OperatorMentorRegistrySummaryCards
        assignedMentors={args.assignedMentors}
        detail={args.detail}
        founderSummaryLine={args.founderSummaryLine}
        snapshot={args.snapshot}
      />

      {args.detail ? (
        <div
          style={{
            display: "grid",
            gap: 16,
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          }}
        >
          <OperatorMentorRegistryAssignedPanel assignedMentors={args.assignedMentors} />
          <OperatorMentorRegistrySuggestedFitsPanel
            busyKey={args.busyKey}
            detail={args.detail}
            mentorMap={args.mentorMap}
            toggleAssignment={args.toggleAssignment}
          />
        </div>
      ) : null}
    </section>
  );
}
