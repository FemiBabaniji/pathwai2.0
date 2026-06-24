"use client";

import type {
  OperatorWorkspaceFounderDetail,
  OperatorWorkspaceMentor,
} from "@/lib/accelerator/operator-workspace";
import {
  MentorTag,
  mentorCardShadow,
  mentorPillButtonStyle,
  mentorRegistryPalette,
} from "./operator-mentor-registry-shared";

export default function OperatorMentorRegistrySuggestedFitsPanel(args: {
  busyKey: string | null;
  detail: OperatorWorkspaceFounderDetail;
  mentorMap: Map<string, OperatorWorkspaceMentor>;
  toggleAssignment: (mentor: OperatorWorkspaceMentor) => Promise<void>;
}) {
  return (
    <div
      style={{
        background: mentorRegistryPalette.white,
        border: `1px solid ${mentorRegistryPalette.chalk}`,
        padding: 18,
        boxShadow: mentorCardShadow(),
        display: "grid",
        gap: 12,
      }}
    >
      <div style={{ color: mentorRegistryPalette.obsidian, fontSize: 18, fontWeight: 500 }}>
        Suggested fits
      </div>
      {args.detail.mentorMatches.length === 0 ? (
        <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
          No mentor suggestions are available yet. Add mentors with industry, stage, and expertise signals to activate matching.
        </div>
      ) : args.detail.mentorMatches.slice(0, 3).map((match) => {
        const mentor = args.mentorMap.get(match.mentorId);
        if (!mentor) {
          return null;
        }

        const requestKey = `${match.assigned ? "unassign" : "assign"}:${match.mentorId}:${args.detail.portalId}`;
        return (
          <div
            key={`match:${match.mentorId}`}
            style={{
              border: `1px solid ${mentorRegistryPalette.chalk}`,
              background: mentorRegistryPalette.powderBlue,
              padding: 14,
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
              <div>
                <div style={{ color: mentorRegistryPalette.obsidian, fontSize: 15, fontWeight: 500 }}>{match.mentorName}</div>
                <div style={{ color: mentorRegistryPalette.gravel, fontSize: 13 }}>{mentor.headline ?? "Mentor profile pending"}</div>
              </div>
              <MentorTag label={`Fit ${match.score}`} tone="blue" />
            </div>
            <div style={{ display: "grid", gap: 8 }}>
              <div style={{ color: mentorRegistryPalette.gravel, fontSize: 11, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase" }}>
                Why this match
              </div>
              {match.reasons.length > 0 ? match.reasons.slice(0, 3).map((reason, index) => (
                <div
                  key={`${match.mentorId}:${reason}`}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "20px minmax(0,1fr)",
                    gap: 10,
                    alignItems: "start",
                    color: mentorRegistryPalette.obsidian,
                    fontSize: 14,
                    lineHeight: 1.55,
                  }}
                >
                  <span
                    style={{
                      display: "grid",
                      width: 20,
                      height: 20,
                      placeItems: "center",
                      borderRadius: 999,
                      background: mentorRegistryPalette.white,
                      border: `1px solid ${mentorRegistryPalette.chalk}`,
                      fontSize: 10,
                      fontWeight: 600,
                      color: mentorRegistryPalette.signalBlue,
                    }}
                  >
                    {index + 1}
                  </span>
                  <span>{reason}</span>
                </div>
              )) : (
                <div style={{ color: mentorRegistryPalette.obsidian, fontSize: 14, lineHeight: 1.55 }}>
                  A strong mentor fit is available for this founder.
                </div>
              )}
            </div>
            <button
              type="button"
              disabled={args.busyKey === requestKey}
              onClick={() => {
                void args.toggleAssignment(mentor);
              }}
              style={mentorPillButtonStyle(match.assigned ? "ghost" : "filled")}
            >
              {args.busyKey === requestKey
                ? "Saving..."
                : match.assigned
                  ? "Remove assignment"
                  : "Assign mentor"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
