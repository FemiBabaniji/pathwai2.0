import type { AcceleratorMetricCard } from "@/components/accelerator/sections/types";

export function MetricCard({
  metric,
  accent,
  surface,
  text,
  mutedText,
  border,
}: {
  metric: AcceleratorMetricCard;
  accent: string;
  surface: string;
  text: string;
  mutedText: string;
  border: string;
}) {
  return (
    <div
      style={{
        border: `1px solid ${border}`,
        borderRadius: 22,
        background: surface,
        padding: 20,
        display: "grid",
        gap: 8,
      }}
    >
      <div style={{ fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: mutedText }}>
        {metric.label}
      </div>
      <div style={{ fontSize: 30, fontWeight: 600, color: text, letterSpacing: "-0.04em" }}>
        {metric.value}
      </div>
      {metric.context ? (
        <div style={{ fontSize: 13, lineHeight: 1.5, color: accent }}>
          {metric.context}
        </div>
      ) : null}
    </div>
  );
}
