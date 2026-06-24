"use client";

import type { AcceleratorAdminIntakeValues } from "@/lib/accelerator/admin-settings";

type Props = {
  activeStep: number;
  completedAt: string | null;
  currentChecklistStepTitle: string | null;
  saveState: "idle" | "saving" | "saved" | "error";
  values: AcceleratorAdminIntakeValues;
};

function summaryRow(label: string, value: string) {
  return (
    <div style={{ display: "grid", gap: 4 }}>
      <div style={{ color: "#6f7485", fontSize: 12, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>
        {label}
      </div>
      <div style={{ color: "#1f2937", fontSize: 14, lineHeight: 1.6 }}>{value}</div>
    </div>
  );
}

function saveTone(saveState: Props["saveState"]) {
  switch (saveState) {
    case "saving":
      return { label: "Saving draft", color: "#9a6700", background: "#fff7db" };
    case "saved":
      return { label: "Draft saved", color: "#166534", background: "#ecfdf3" };
    case "error":
      return { label: "Needs attention", color: "#b91c1c", background: "#fee2e2" };
    default:
      return { label: "Server backed", color: "#334155", background: "#eef2f7" };
  }
}

export default function SetupSummaryRail({
  activeStep,
  completedAt,
  currentChecklistStepTitle,
  saveState,
  values,
}: Props) {
  const tone = saveTone(saveState);

  return (
    <aside
      style={{
        display: "grid",
        gap: 14,
        alignContent: "start",
      }}
    >
      <section
        style={{
          border: "1px solid #e6e3da",
          borderRadius: 24,
          background: "#fff",
          padding: 20,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            borderRadius: 999,
            background: tone.background,
            color: tone.color,
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.16em",
            textTransform: "uppercase",
            padding: "7px 10px",
          }}
        >
          {tone.label}
        </div>
        <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
          {summaryRow("Current step", activeStep === 0 ? "Admin profile confirmation" : "Cohort defaults")}
          {summaryRow("Program", values.programName || "Waiting for program name")}
          {summaryRow("Cohort", values.cohortLabel || "Waiting for cohort label")}
          {summaryRow(
            "Publish policy",
            values.reviewBeforePublish ? "Review accepted founders before publish" : "Accepted founders can publish without review",
          )}
          {summaryRow(
            "Assignment mode",
            values.autoAssignNewMembers ? "Auto-prepare mentor recommendations" : "Manual mentor assignment review",
          )}
        </div>
      </section>

      <section
        style={{
          border: "1px solid #e6e3da",
          borderRadius: 24,
          background: "#ffffff",
          color: "#1f2937",
          padding: 20,
        }}
      >
        <div style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase", color: "#6f7485" }}>
          What this unlocks
        </div>
        <p style={{ margin: "10px 0 0", color: "#1f2937", fontSize: 16, lineHeight: 1.7 }}>
          Accepted Airtable applicants can flow into a cohort-specific directory state without asking this admin to rebuild the workspace from scratch.
        </p>
        <p style={{ margin: "14px 0 0", color: "#6f7485", fontSize: 13, lineHeight: 1.7 }}>
          {completedAt
            ? "Compact intake is already complete. The checklist below can focus on roster, mentors, and launch readiness."
            : `After this save, the checklist can move on to ${currentChecklistStepTitle ?? "the next readiness task"}.`}
        </p>
      </section>
    </aside>
  );
}
