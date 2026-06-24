"use client";

import type { OperatorWorkspaceMentor } from "@/lib/accelerator/operator-workspace";
import {
  MentorTag,
  mentorCardShadow,
  mentorRegistryPalette,
} from "./operator-mentor-registry-shared";

export default function OperatorMentorRegistryAssignedPanel(args: {
  assignedMentors: readonly OperatorWorkspaceMentor[];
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
        Assigned now
      </div>
      {args.assignedMentors.length === 0 ? (
        <div style={{ color: mentorRegistryPalette.gravel, fontSize: 14, lineHeight: 1.55 }}>
          No mentors are assigned yet. Use the suggestions or tag someone from the registry below.
        </div>
      ) : args.assignedMentors.map((mentor) => (
        <div
          key={`assigned:${mentor.mentorId}`}
          style={{
            border: `1px solid ${mentorRegistryPalette.chalk}`,
            background: mentorRegistryPalette.powder,
            padding: 14,
            display: "grid",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
            <div>
              <div style={{ color: mentorRegistryPalette.obsidian, fontSize: 15, fontWeight: 500 }}>{mentor.mentorName}</div>
              <div style={{ color: mentorRegistryPalette.gravel, fontSize: 13 }}>{mentor.headline ?? "Mentor profile pending"}</div>
            </div>
            <MentorTag label="Assigned" tone="blue" />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {mentor.expertise.slice(0, 3).map((value) => (
              <MentorTag key={`${mentor.mentorId}:${value}`} label={value} tone="soft" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
