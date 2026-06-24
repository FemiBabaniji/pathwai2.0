"use client";

import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
} from "@/lib/accelerator/operator-workspace";
import { formatTimestamp } from "./format";
import {
  EDITORIAL_SERIF,
  MentorTag,
  formatAvailability,
  mentorCardShadow,
  mentorPillButtonStyle,
  mentorRegistryPalette,
} from "./operator-mentor-registry-shared";

export default function OperatorMentorRegistryList(args: {
  assignedMentorIds: ReadonlySet<string>;
  busyKey: string | null;
  detail: OperatorWorkspaceFounderDetail | null;
  mentors: readonly OperatorWorkspaceMentor[];
  onDeleteMentor: (mentor: OperatorWorkspaceMentor) => Promise<void>;
  onStartEditingMentor: (mentor: OperatorWorkspaceMentor) => void;
  onToggleAssignment: (mentor: OperatorWorkspaceMentor) => Promise<void>;
}) {
  return (
    <section
      style={{
        background: mentorRegistryPalette.white,
        border: `1px solid ${mentorRegistryPalette.chalk}`,
        padding: 20,
        boxShadow: mentorCardShadow(),
        display: "grid",
        gap: 14,
      }}
    >
      <div style={{ display: "grid", gap: 6 }}>
        <div style={{ color: mentorRegistryPalette.gravel, fontSize: 12, textTransform: "uppercase", letterSpacing: "0.12em" }}>
          Registry list
        </div>
        <div
          style={{
            color: mentorRegistryPalette.obsidian,
            fontFamily: EDITORIAL_SERIF,
            fontSize: 30,
            fontWeight: 300,
            letterSpacing: "-0.02em",
            lineHeight: 1.08,
          }}
        >
          All mentors
        </div>
      </div>

      {args.mentors.length === 0 ? (
        <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
          No mentors have been added yet. Create the first registry profile on the left to activate assignment and matching.
        </div>
      ) : args.mentors.map((mentor) => {
        const isAssigned = args.assignedMentorIds.has(mentor.mentorId);
        const requestKey = `${isAssigned ? "unassign" : "assign"}:${mentor.mentorId}:${args.detail?.portalId ?? "portal"}`;

        return (
          <article
            key={mentor.mentorId}
            style={{
              border: `1px solid ${mentorRegistryPalette.chalk}`,
              background: mentorRegistryPalette.eggshell,
              padding: 16,
              display: "grid",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
              <div style={{ display: "grid", gap: 6 }}>
                <div style={{ color: mentorRegistryPalette.obsidian, fontSize: 17, fontWeight: 500 }}>{mentor.mentorName}</div>
                <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
                  {mentor.headline ?? "Mentor profile pending"}
                </div>
                <div style={{ color: mentorRegistryPalette.slate, fontSize: 12 }}>
                  Updated {formatTimestamp(mentor.updatedAt)}
                </div>
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <MentorTag label={formatAvailability(mentor.availability)} tone={mentor.availability === "available" ? "blue" : "soft"} />
                <MentorTag label={`${mentor.assignmentCount} assigned`} tone="soft" />
                {mentor.capacity !== null ? <MentorTag label={`Capacity ${mentor.capacity}`} tone="soft" /> : null}
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {mentor.expertise.slice(0, 3).map((value) => <MentorTag key={`${mentor.mentorId}:${value}`} label={value} tone="soft" />)}
              {mentor.industries.slice(0, 2).map((value) => <MentorTag key={`${mentor.mentorId}:industry:${value}`} label={value} tone="soft" />)}
              {mentor.compatibleStages.slice(0, 2).map((value) => <MentorTag key={`${mentor.mentorId}:stage:${value}`} label={value} tone="soft" />)}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
              {args.detail ? (
                <button
                  type="button"
                  disabled={args.busyKey === requestKey}
                  onClick={() => {
                    void args.onToggleAssignment(mentor);
                  }}
                  style={mentorPillButtonStyle(isAssigned ? "ghost" : "filled")}
                >
                  {args.busyKey === requestKey
                    ? "Saving..."
                    : isAssigned
                      ? `Remove from ${args.detail.startupName}`
                      : `Assign to ${args.detail.startupName}`}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => args.onStartEditingMentor(mentor)}
                style={mentorPillButtonStyle("ghost")}
              >
                Edit mentor
              </button>
              <button
                type="button"
                disabled={args.busyKey === `delete:${mentor.mentorId}`}
                onClick={() => {
                  void args.onDeleteMentor(mentor);
                }}
                style={mentorPillButtonStyle("ghost")}
              >
                {args.busyKey === `delete:${mentor.mentorId}` ? "Removing..." : "Delete"}
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
}
