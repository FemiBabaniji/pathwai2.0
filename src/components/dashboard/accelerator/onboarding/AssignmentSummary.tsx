"use client";

import Link from "next/link";
import type {
  AcceleratorOnboardingFounderRosterRecord,
  OperatorWorkspaceMentor,
  OperatorWorkspaceMentorAssignment,
} from "@/lib/accelerator/operator-workspace";

type Props = {
  continueHref: string;
  continueLabel: string;
  founders: readonly AcceleratorOnboardingFounderRosterRecord[];
  isComplete: boolean;
  mentors: readonly OperatorWorkspaceMentor[];
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[];
  selectedFounderId?: string | null;
};

function buildAssignmentCountsByMentorId(
  mentorAssignments: readonly OperatorWorkspaceMentorAssignment[],
) {
  const counts = new Map<string, number>();

  for (const assignment of mentorAssignments) {
    counts.set(assignment.mentorId, (counts.get(assignment.mentorId) ?? 0) + 1);
  }

  return counts;
}

function MetricCard({
  label,
  tone = "default",
  value,
}: {
  label: string;
  tone?: "default" | "success" | "warning";
  value: string;
}) {
  const colors = tone === "success"
    ? { background: "#f0fdf4", color: "#166534" }
    : tone === "warning"
      ? { background: "#fff8eb", color: "#9a6700" }
      : { background: "#f8fafc", color: "#0f172a" };

  return (
    <div
      style={{
        borderRadius: 18,
        background: colors.background,
        padding: "14px 16px",
      }}
    >
      <div
        style={{
          color: "#64748b",
          fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.08em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 8,
          color: colors.color,
          fontSize: 28,
          fontWeight: 700,
          lineHeight: 1,
        }}
      >
        {value}
      </div>
    </div>
  );
}

export default function AssignmentSummary({
  continueHref,
  continueLabel,
  founders,
  isComplete,
  mentors,
  mentorAssignments,
  selectedFounderId = null,
}: Props) {
  const assignedFounderIds = new Set(mentorAssignments.map((assignment) => assignment.portalId));
  const assignmentCountsByMentorId = buildAssignmentCountsByMentorId(mentorAssignments);
  const assignedFounderCount = founders.filter((founder) => assignedFounderIds.has(founder.portalId)).length;
  const unassignedFounderCount = founders.length - assignedFounderCount;
  const activeMentorCount = mentors.filter((mentor) => mentor.availability === "available").length;
  const selectedFounder = selectedFounderId
    ? founders.find((founder) => founder.portalId === selectedFounderId) ?? null
    : null;

  const mentorLoad = mentors
    .map((mentor) => ({
      ...mentor,
      assignmentCount: assignmentCountsByMentorId.get(mentor.mentorId) ?? 0,
    }))
    .sort((left, right) => (
      right.assignmentCount - left.assignmentCount
      || left.mentorName.localeCompare(right.mentorName)
      || left.mentorId.localeCompare(right.mentorId)
    ));

  return (
    <aside
      style={{
        borderRadius: 24,
        border: "1px solid #e7e5e4",
        background: "#fcfcfd",
        padding: 20,
        display: "grid",
        gap: 18,
        boxShadow: "0 16px 32px rgba(15, 23, 42, 0.04)",
      }}
    >
      <div style={{ display: "grid", gap: 8 }}>
        <div
          style={{
            color: "#9a6700",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Finish state
        </div>
        <h3 style={{ margin: 0, fontSize: 24, lineHeight: 1.2, color: "#111827" }}>
          {isComplete
            ? "The workspace is operational. Remaining follow-through stays visible."
            : "Make the first live assignment, then hand off into the workspace."}
        </h3>
        <p style={{ margin: 0, color: "#475569", fontSize: 14, lineHeight: 1.7 }}>
          {isComplete
            ? "The onboarding handoff is unlocked, but unassigned founders still stay visible here so the team does not lose coverage gaps."
            : "This summary keeps the real assignment load in view while you work through mentor coverage from the same onboarding surface."}
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
        <MetricCard label="Accepted founders" value={String(founders.length)} />
        <MetricCard label="Assigned founders" tone="success" value={String(assignedFounderCount)} />
        <MetricCard
          label="Still unassigned"
          tone={unassignedFounderCount > 0 ? "warning" : "success"}
          value={String(unassignedFounderCount)}
        />
        <MetricCard label="Active mentors" value={String(activeMentorCount)} />
      </div>

      {selectedFounder ? (
        <div
          style={{
            borderRadius: 20,
            border: "1px solid #e7e5e4",
            background: "#ffffff",
            padding: 16,
            display: "grid",
            gap: 6,
          }}
        >
          <div
            style={{
              color: "#64748b",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Current founder
          </div>
          <div style={{ color: "#111827", fontSize: 16, fontWeight: 700 }}>
            {selectedFounder.founderName ?? selectedFounder.startupName}
          </div>
          <div style={{ color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
            {selectedFounder.startupName}
            {selectedFounder.stage ? ` • ${selectedFounder.stage}` : ""}
          </div>
        </div>
      ) : null}

      <div
        style={{
          borderRadius: 20,
          border: "1px solid #e7e5e4",
          background: "#ffffff",
          padding: 16,
          display: "grid",
          gap: 10,
        }}
      >
        <div
          style={{
            color: "#64748b",
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
          }}
        >
          Assignment load
        </div>

        {mentorLoad.length === 0 ? (
          <div style={{ color: "#475569", fontSize: 14, lineHeight: 1.7 }}>
            Invite mentors first, then the live assignment load will appear here.
          </div>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {mentorLoad.slice(0, 6).map((mentor) => (
              <div
                key={mentor.mentorId}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: "#111827", fontSize: 14, fontWeight: 700 }}>
                    {mentor.mentorName}
                  </div>
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: 12,
                      lineHeight: 1.5,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {mentor.headline ?? mentor.email ?? "Mentor profile pending"}
                  </div>
                </div>
                <span
                  style={{
                    borderRadius: 999,
                    background: mentor.assignmentCount > 0 ? "#f0fdf4" : "#f8fafc",
                    color: mentor.assignmentCount > 0 ? "#166534" : "#475569",
                    padding: "6px 10px",
                    fontSize: 12,
                    fontWeight: 700,
                    whiteSpace: "nowrap",
                  }}
                >
                  {mentor.assignmentCount} founder{mentor.assignmentCount === 1 ? "" : "s"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div
        style={{
          borderRadius: 20,
          border: "1px solid #e7e5e4",
          background: isComplete ? "#f8fafc" : "#fff8eb",
          padding: 16,
          display: "grid",
          gap: 10,
        }}
      >
        <div style={{ color: "#111827", fontSize: 14, fontWeight: 700 }}>
          {isComplete
            ? unassignedFounderCount > 0
              ? `${unassignedFounderCount} founder${unassignedFounderCount === 1 ? " still needs" : "s still need"} mentor coverage.`
              : "All accepted founders currently have mentor coverage."
            : "The workspace handoff unlocks after the first live assignment is saved."}
        </div>
        <div style={{ color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
          Even after you move into the workspace, this onboarding checklist remains available at
          {" "}
          <Link href="/dashboard/onboarding" style={{ color: "#111827", fontWeight: 700 }}>
            /dashboard/onboarding
          </Link>
          .
        </div>

        {isComplete ? (
          <Link
            href={continueHref}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 44,
              borderRadius: 12,
              background: "#111827",
              color: "#ffffff",
              fontSize: 13,
              fontWeight: 700,
              textDecoration: "none",
              padding: "0 16px",
            }}
          >
            {continueLabel}
          </Link>
        ) : null}
      </div>
    </aside>
  );
}
