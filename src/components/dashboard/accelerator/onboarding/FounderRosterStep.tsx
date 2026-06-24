"use client";

import type { AcceleratorOnboardingFounderRosterRecord } from "@/lib/accelerator/operator-workspace";

export type FounderRosterSummary = {
  assignedCount: number;
  missingMentorCoverageCount: number;
  needsAttentionCount: number;
  totalCount: number;
};

type Props = {
  directoryHref?: string | null;
  founders: readonly AcceleratorOnboardingFounderRosterRecord[];
  id?: string;
};

function statusMeta(status: AcceleratorOnboardingFounderRosterRecord["status"]) {
  switch (status) {
    case "healthy":
      return {
        background: "#f0fdf4",
        border: "#bbf7d0",
        color: "#166534",
        label: "Healthy",
      };
    case "in_review":
      return {
        background: "#eff6ff",
        border: "#bfdbfe",
        color: "#1d4ed8",
        label: "In review",
      };
    case "blocked":
      return {
        background: "#fff8eb",
        border: "#f3d08b",
        color: "#9a6700",
        label: "Blocked",
      };
    default:
      return {
        background: "#fff7ed",
        border: "#fdba74",
        color: "#c2410c",
        label: "Needs attention",
      };
  }
}

function metricTone(kind: "default" | "success" | "warning") {
  if (kind === "success") {
    return {
      background: "#f0fdf4",
      color: "#166534",
    };
  }

  if (kind === "warning") {
    return {
      background: "#fff8eb",
      color: "#9a6700",
    };
  }

  return {
    background: "#f8fafc",
    color: "#0f172a",
  };
}

export function buildFounderRosterSummary(
  founders: readonly AcceleratorOnboardingFounderRosterRecord[],
): FounderRosterSummary {
  const assignedCount = founders.filter((founder) => founder.assignmentCount > 0).length;
  const needsAttentionCount = founders.filter((founder) => founder.status !== "healthy").length;

  return {
    totalCount: founders.length,
    assignedCount,
    missingMentorCoverageCount: founders.length - assignedCount,
    needsAttentionCount,
  };
}

function MetricCard({
  label,
  tone,
  value,
}: {
  label: string;
  tone: "default" | "success" | "warning";
  value: string;
}) {
  const colors = metricTone(tone);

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

export default function FounderRosterStep({
  directoryHref = "/directory",
  founders,
  id,
}: Props) {
  const summary = buildFounderRosterSummary(founders);

  return (
    <section
      id={id}
      style={{
        borderRadius: 28,
        border: "1px solid #e7e5e4",
        background: "#ffffff",
        padding: 24,
        boxShadow: "0 16px 32px rgba(15, 23, 42, 0.05)",
        display: "grid",
        gap: 18,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          gap: 14,
          alignItems: "flex-start",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "grid", gap: 8, maxWidth: 760 }}>
          <div
            style={{
              color: "#9a6700",
              fontSize: 12,
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            Founder roster
          </div>
          <h2 style={{ margin: 0, fontSize: 28, lineHeight: 1.15, color: "#111827" }}>
            Review the accepted founders already pushed into CoArray.
          </h2>
          <p style={{ margin: 0, color: "#475569", fontSize: 15, lineHeight: 1.7 }}>
            This roster is downstream of accepted Airtable records. Use it to confirm who is already in the
            workspace, who still needs mentor coverage, and which founder records need operator attention before
            assignments begin.
          </p>
        </div>

        {directoryHref ? (
          <a
            href={directoryHref}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 44,
              padding: "0 16px",
              borderRadius: 12,
              background: "#111827",
              color: "#ffffff",
              textDecoration: "none",
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            Open directory
          </a>
        ) : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Accepted founders" tone="default" value={String(summary.totalCount)} />
        <MetricCard label="Mentor-covered" tone="success" value={String(summary.assignedCount)} />
        <MetricCard
          label="Missing mentor coverage"
          tone={summary.missingMentorCoverageCount > 0 ? "warning" : "success"}
          value={String(summary.missingMentorCoverageCount)}
        />
        <MetricCard
          label="Needs attention"
          tone={summary.needsAttentionCount > 0 ? "warning" : "default"}
          value={String(summary.needsAttentionCount)}
        />
      </div>

      {founders.length === 0 ? (
        <div
          style={{
            borderRadius: 20,
            border: "1px dashed #cbd5e1",
            background: "#f8fafc",
            padding: 18,
            color: "#475569",
            fontSize: 14,
            lineHeight: 1.7,
          }}
        >
          No accepted founders have synced into the workspace yet. Once Airtable acceptance records land, the live
          cohort roster will appear here automatically.
        </div>
      ) : (
        <div className="grid gap-3 xl:grid-cols-2">
          {founders.map((founder) => {
            const status = statusMeta(founder.status);
            const coverageLabel = founder.assignmentCount > 0
              ? `${founder.assignmentCount} mentor${founder.assignmentCount === 1 ? "" : "s"} assigned`
              : "No mentor coverage yet";

            return (
              <article
                key={founder.portalId}
                style={{
                  borderRadius: 22,
                  border: "1px solid #e7e5e4",
                  background: "#fcfcfd",
                  padding: 18,
                  display: "grid",
                  gap: 14,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    alignItems: "flex-start",
                    flexWrap: "wrap",
                  }}
                >
                  <div style={{ display: "grid", gap: 4 }}>
                    <div style={{ color: "#111827", fontSize: 17, fontWeight: 700 }}>
                      {founder.founderName ?? "Founder"}
                    </div>
                    <div style={{ color: "#475569", fontSize: 14, lineHeight: 1.6 }}>
                      {founder.founderEmail ?? "Email pending"}
                    </div>
                  </div>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      borderRadius: 999,
                      border: `1px solid ${status.border}`,
                      background: status.background,
                      color: status.color,
                      padding: "6px 12px",
                      fontSize: 12,
                      fontWeight: 700,
                    }}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <div
                      style={{
                        color: "#64748b",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      Venture
                    </div>
                    <div style={{ marginTop: 6, color: "#111827", fontSize: 15, fontWeight: 600 }}>
                      {founder.startupName}
                    </div>
                    <div style={{ marginTop: 4, color: "#475569", fontSize: 13 }}>
                      {founder.stage ?? founder.readinessLabel ?? "Stage pending"}
                    </div>
                  </div>
                  <div>
                    <div
                      style={{
                        color: "#64748b",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.08em",
                        textTransform: "uppercase",
                      }}
                    >
                      Mentor coverage
                    </div>
                    <div style={{ marginTop: 6, color: "#111827", fontSize: 15, fontWeight: 600 }}>
                      {coverageLabel}
                    </div>
                    <div style={{ marginTop: 4, color: "#475569", fontSize: 13, lineHeight: 1.6 }}>
                      {founder.assignedMentorNames.length > 0
                        ? founder.assignedMentorNames.join(", ")
                        : "This founder is ready for their first mentor assignment."}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
