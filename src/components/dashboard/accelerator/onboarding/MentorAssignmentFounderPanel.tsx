import type { AcceleratorOnboardingFounderRosterRecord } from "@/lib/accelerator/operator-workspace";

type CoverageFilter = "needs_coverage" | "all";

type Props = {
  assignmentsByPortalId: ReadonlyMap<string, readonly unknown[]>;
  coverageFilter: CoverageFilter;
  onChangeCoverageFilter: (value: CoverageFilter) => void;
  onSelectFounder: (portalId: string) => void;
  selectedFounderId: string | null;
  visibleFounders: readonly AcceleratorOnboardingFounderRosterRecord[];
};

export default function MentorAssignmentFounderPanel({
  assignmentsByPortalId,
  coverageFilter,
  onChangeCoverageFilter,
  onSelectFounder,
  selectedFounderId,
  visibleFounders,
}: Props) {
  return (
    <section
      style={{
        borderRadius: 22,
        border: "1px solid #e7e5e4",
        background: "#fcfcfd",
        padding: 18,
        display: "grid",
        gap: 14,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <div style={{ color: "#111827", fontSize: 16, fontWeight: 700 }}>
            Choose a founder
          </div>
          <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.6 }}>
            Start with founders who still need their first mentor.
          </div>
        </div>
        <div
          style={{
            display: "inline-flex",
            gap: 6,
            borderRadius: 999,
            background: "#ffffff",
            padding: 4,
            border: "1px solid #e7e5e4",
          }}
        >
          {([
            ["needs_coverage", "Needs coverage"],
            ["all", "All founders"],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={coverageFilter === value}
              onClick={() => onChangeCoverageFilter(value)}
              style={{
                border: "none",
                borderRadius: 999,
                background: coverageFilter === value ? "#111827" : "transparent",
                color: coverageFilter === value ? "#ffffff" : "#475569",
                padding: "8px 12px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {visibleFounders.length === 0 ? (
        <div
          style={{
            borderRadius: 18,
            border: "1px dashed #cbd5e1",
            background: "#ffffff",
            padding: 16,
            color: "#475569",
            fontSize: 14,
            lineHeight: 1.7,
          }}
        >
          All accepted founders currently have mentor coverage.
        </div>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {visibleFounders.map((founder) => {
            const assignmentCount = assignmentsByPortalId.get(founder.portalId)?.length ?? 0;
            const selected = founder.portalId === selectedFounderId;

            return (
              <button
                key={founder.portalId}
                type="button"
                onClick={() => onSelectFounder(founder.portalId)}
                style={{
                  textAlign: "left",
                  borderRadius: 18,
                  border: selected ? "1px solid #111827" : "1px solid #e7e5e4",
                  background: selected ? "#111827" : "#ffffff",
                  color: selected ? "#ffffff" : "#111827",
                  padding: 16,
                  display: "grid",
                  gap: 8,
                  cursor: "pointer",
                  boxShadow: selected ? "0 12px 28px rgba(15, 23, 42, 0.12)" : "none",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "flex-start" }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>
                      {founder.founderName ?? founder.startupName}
                    </div>
                    <div
                      style={{
                        color: selected ? "rgba(255,255,255,0.8)" : "#64748b",
                        fontSize: 13,
                        lineHeight: 1.6,
                      }}
                    >
                      {founder.startupName}
                      {founder.stage ? ` • ${founder.stage}` : ""}
                    </div>
                  </div>
                  <span
                    style={{
                      borderRadius: 999,
                      background: assignmentCount > 0
                        ? (selected ? "rgba(255,255,255,0.18)" : "#f0fdf4")
                        : (selected ? "rgba(255,255,255,0.12)" : "#fff8eb"),
                      color: assignmentCount > 0
                        ? (selected ? "#ffffff" : "#166534")
                        : (selected ? "#ffffff" : "#9a6700"),
                      padding: "6px 10px",
                      fontSize: 12,
                      fontWeight: 700,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {assignmentCount > 0
                      ? `${assignmentCount} mentor${assignmentCount === 1 ? "" : "s"}`
                      : "Unassigned"}
                  </span>
                </div>
                <div
                  style={{
                    color: selected ? "rgba(255,255,255,0.78)" : "#475569",
                    fontSize: 13,
                    lineHeight: 1.6,
                  }}
                >
                  {founder.founderEmail ?? "Email pending"}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
