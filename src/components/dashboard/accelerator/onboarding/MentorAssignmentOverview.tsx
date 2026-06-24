import { MetricCard } from "@/components/dashboard/accelerator/onboarding/mentor-assignment-primitives";

type Props = {
  activeMentorCount: number;
  assignmentCount: number;
  errorMessage: string | null;
  foundersNeedingCoverageCount: number;
  mentorCount: number;
  statusMessage: string | null;
  tenantName: string;
};

export default function MentorAssignmentOverview({
  activeMentorCount,
  assignmentCount,
  errorMessage,
  foundersNeedingCoverageCount,
  mentorCount,
  statusMessage,
  tenantName,
}: Props) {
  return (
    <>
      <div style={{ display: "grid", gap: 8, maxWidth: 880 }}>
        <div
          style={{
            color: "#9a6700",
            fontSize: 12,
            fontWeight: 700,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Mentor assignment
        </div>
        <h2 style={{ margin: 0, fontSize: 28, lineHeight: 1.15, color: "#111827" }}>
          Assign mentors from onboarding using the same live tenant workflow as settings.
        </h2>
        <p style={{ margin: 0, color: "#475569", fontSize: 15, lineHeight: 1.7 }}>
          Pick a founder first, then choose a mentor from the live registry. This keeps the mobile flow stacked,
          expands into a two-pane review on tablet, and adds an assignment-load summary on desktop without forking
          the underlying write path for {tenantName}.
        </p>
      </div>

      {statusMessage ? (
        <div
          role="status"
          style={{
            borderRadius: 16,
            background: "#f0fdf4",
            color: "#166534",
            padding: "12px 14px",
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          {statusMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          style={{
            borderRadius: 16,
            background: "#fee2e2",
            color: "#991b1b",
            padding: "12px 14px",
            fontSize: 14,
            lineHeight: 1.6,
          }}
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Founders needing coverage"
          tone={foundersNeedingCoverageCount > 0 ? "warning" : "success"}
          value={String(foundersNeedingCoverageCount)}
        />
        <MetricCard label="Mentors in registry" value={String(mentorCount)} />
        <MetricCard
          label="Assignments live"
          tone={assignmentCount > 0 ? "success" : "default"}
          value={String(assignmentCount)}
        />
        <MetricCard label="Active mentors" value={String(activeMentorCount)} />
      </div>
    </>
  );
}
