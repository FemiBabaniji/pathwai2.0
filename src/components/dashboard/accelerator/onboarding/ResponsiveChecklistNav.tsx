"use client";

import type { OnboardingStep } from "@/lib/tenant/onboarding";
import { getReadinessStatusMeta, type StepReadinessStatus } from "@/components/dashboard/accelerator/onboarding/ReadinessCard";

type Item = {
  status: StepReadinessStatus;
  step: OnboardingStep;
  stepNumber: number;
};

type Props = {
  items: Item[];
  onSelect: (stepKey: OnboardingStep["key"]) => void;
  selectedKey: OnboardingStep["key"] | null;
};

export default function ResponsiveChecklistNav({
  items,
  onSelect,
  selectedKey,
}: Props) {
  return (
    <aside
      aria-label="Setup checklist navigation"
      className="hidden md:grid"
      style={{ gap: 10, alignContent: "start" }}
    >
      {items.map((item) => {
        const selected = item.step.key === selectedKey;
        const meta = getReadinessStatusMeta(item.status);

        return (
          <button
            key={item.step.key}
            type="button"
            onClick={() => onSelect(item.step.key)}
            aria-current={selected ? "step" : undefined}
            style={{
              textAlign: "left",
              borderRadius: 20,
              border: selected ? "1px solid #111827" : "1px solid #e7e5e4",
              background: selected ? "#fffaf0" : "#ffffff",
              padding: "16px 18px",
              cursor: "pointer",
              boxShadow: selected
                ? "0 14px 28px rgba(15, 23, 42, 0.08)"
                : "0 8px 20px rgba(15, 23, 42, 0.04)",
              display: "grid",
              gap: 10,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 12,
                alignItems: "center",
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  minWidth: 30,
                  height: 30,
                  borderRadius: 999,
                  background: meta.background,
                  color: meta.accent,
                  border: `1px solid ${meta.border}`,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                {item.step.done ? "✓" : item.stepNumber}
              </span>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 999,
                  background: meta.background,
                  color: meta.accent,
                  padding: "5px 10px",
                  fontSize: 11,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                }}
              >
                {meta.badgeLabel}
              </span>
            </div>
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ color: "#111827", fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>
                {item.step.title}
              </div>
              <div style={{ color: "#64748b", fontSize: 13, lineHeight: 1.5 }}>
                {item.step.cta.label}
              </div>
            </div>
          </button>
        );
      })}
    </aside>
  );
}
