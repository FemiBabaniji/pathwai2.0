"use client";

import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
  OperatorWorkspaceSnapshot,
} from "@/lib/accelerator/operator-workspace";
import {
  EDITORIAL_SERIF,
  MentorFlowStep,
  MentorTag,
  mentorCardShadow,
  mentorRegistryPalette,
} from "./operator-mentor-registry-shared";

export default function OperatorMentorRegistrySummaryCards(args: {
  assignedMentors: readonly OperatorWorkspaceMentor[];
  detail: OperatorWorkspaceFounderDetail | null;
  founderSummaryLine: string | null;
  snapshot: OperatorWorkspaceSnapshot;
}) {
  return (
    <>
      <div style={{ display: "grid", gap: 8 }}>
        <div
          style={{
            color: mentorRegistryPalette.gravel,
            fontSize: 13,
            letterSpacing: "0.12em",
            textTransform: "uppercase",
          }}
        >
          Mentor registry
        </div>
        <h2
          style={{
            margin: 0,
            color: mentorRegistryPalette.obsidian,
            fontFamily: EDITORIAL_SERIF,
            fontSize: "clamp(30px, 3vw, 42px)",
            fontWeight: 300,
            letterSpacing: "-0.02em",
            lineHeight: 1.08,
          }}
        >
          Keep mentors reusable, then tag them to the right founders.
        </h2>
        <p
          style={{
            margin: 0,
            color: mentorRegistryPalette.gravel,
            fontSize: 15,
            lineHeight: 1.6,
            maxWidth: 760,
          }}
        >
          This is Faizah&apos;s operating layer for mentor creation, capacity tracking, and founder assignment. The
          public-facing directory stays separate; this panel is for the internal tagging workflow and campaign prep.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gap: 16,
          gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))",
        }}
      >
        <div
          style={{
            background: mentorRegistryPalette.white,
            border: `1px solid ${mentorRegistryPalette.chalk}`,
            padding: 18,
            boxShadow: mentorCardShadow(),
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ color: mentorRegistryPalette.gravel, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.12em" }}>
            Directory-aware assignment
          </div>
          <div style={{ color: mentorRegistryPalette.obsidian, fontSize: 20, fontWeight: 500 }}>
            {args.detail ? args.detail.startupName : "Choose a founder from the queue"}
          </div>
          <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
            {args.detail
              ? args.founderSummaryLine
              : "Select a founder in the left-hand queue to assign mentors, review suggested fits, and see who is already tagged."}
          </div>
          {args.detail ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              <MentorTag label={`${args.assignedMentors.length} assigned`} tone="soft" />
              <MentorTag label={`${args.detail.mentorMatches.length} suggested`} tone="blue" />
            </div>
          ) : null}
        </div>

        <div
          style={{
            background: mentorRegistryPalette.white,
            border: `1px solid ${mentorRegistryPalette.chalk}`,
            padding: 18,
            boxShadow: mentorCardShadow(),
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ color: mentorRegistryPalette.gravel, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.12em" }}>
            Registry health
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <MentorTag label={`${args.snapshot.mentors.length} mentors`} tone="soft" />
            <MentorTag label={`${args.snapshot.mentorAssignments.length} assignments`} tone="soft" />
            <MentorTag label={`${args.snapshot.mentorMatches.length} fit signals`} tone="blue" />
          </div>
          <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
            Every mentor stays reusable across the BFN directory, while assignments remain founder-specific.
          </div>
        </div>

        <div
          style={{
            background: mentorRegistryPalette.white,
            border: `1px solid ${mentorRegistryPalette.chalk}`,
            padding: 18,
            boxShadow: mentorCardShadow(),
            display: "grid",
            gap: 10,
          }}
        >
          <div style={{ color: mentorRegistryPalette.gravel, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.12em" }}>
            Operator flow
          </div>
          <MentorFlowStep index={1} body="Select the founder from the queue so the console knows who the assignment belongs to." />
          <MentorFlowStep index={2} body="Review suggested fits or create a cleaner mentor profile with stage, industry, and expertise signals." />
          <MentorFlowStep index={3} body="Tag the right mentor, then switch back to campaigns when the founder needs broader outreach." />
        </div>
      </div>
    </>
  );
}
