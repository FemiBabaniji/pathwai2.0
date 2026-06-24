"use client";

import { RefreshCw, Shield } from "lucide-react";
import type { OnboardingStep } from "@/lib/tenant/onboarding";
import { getReadinessStatusMeta, type StepReadinessStatus } from "@/components/dashboard/accelerator/onboarding/ReadinessCard";

export type AdminSetupHubItem = { status: StepReadinessStatus; step: OnboardingStep; stepNumber: number };

type Props = {
  completedCount: number;
  isComplete: boolean;
  isPending?: boolean;
  items: AdminSetupHubItem[];
  onRefresh?: () => void;
  onSelectStep: (stepKey: OnboardingStep["key"]) => void;
  selectedStepKey: OnboardingStep["key"] | null;
  tenantName: string;
  totalSteps: number;
};

function StepTab({ active, item, onClick }: { active: boolean; item: AdminSetupHubItem; onClick: () => void }) {
  const meta = getReadinessStatusMeta(item.status);

  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "step" : undefined}
      style={{ border: "none", borderRadius: 999, background: active ? "#1f2533" : "#f3f2ee", color: active ? "#ffffff" : "#1f2937", padding: "10px 16px", textAlign: "center", cursor: "pointer", minWidth: "max-content" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, lineHeight: 1.2 }}>{item.step.title}</span>
        <span
          style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 999, background: active ? "rgba(255,255,255,0.16)" : meta.background, color: active ? "#ffffff" : meta.accent, padding: "4px 8px", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}
        >
          {meta.badgeLabel}
        </span>
      </div>
    </button>
  );
}

export default function AdminSetupHubOverview({ completedCount, isComplete, isPending = false, items, onRefresh, onSelectStep, selectedStepKey, tenantName, totalSteps }: Props) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 999, background: "#f3f2ee", color: "#6f7485", padding: "8px 14px", fontSize: 12, fontWeight: 600, letterSpacing: "0.14em", textTransform: "uppercase" }}>
        <Shield size={14} />
        Incubator admin
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 6, maxWidth: 760 }}>
          <div style={{ color: "#6f7485", fontSize: 12, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>{tenantName}</div>
          <h2 style={{ margin: 0, fontSize: 34, lineHeight: 1, color: "#1f2533", letterSpacing: "-0.05em", fontWeight: 600 }}>Onboarding</h2>
          <p style={{ margin: 0, color: "#6f7485", fontSize: 14, lineHeight: 1.8, maxWidth: 760 }}>
            {isComplete ? "The workspace is operational. Revisit any onboarding task from the same surface." : "Move through one focused setup task at a time."}
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 10, borderRadius: 999, border: "1px solid #e6e3da", background: "#ffffff", padding: "10px 14px", color: "#1f2937", fontSize: 13, fontWeight: 600 }}>
            <span>{completedCount} / {totalSteps}</span>
            <span style={{ color: "#6f7485", fontWeight: 500 }}>steps ready</span>
          </div>
          {onRefresh ? (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isPending}
              style={{ display: "inline-flex", alignItems: "center", gap: 8, borderRadius: 14, border: "1px solid #e6e3da", background: "#ffffff", color: "#1f2937", padding: "10px 14px", fontSize: 13, fontWeight: 500, cursor: isPending ? "wait" : "pointer" }}
            >
              <RefreshCw size={14} />
              Refresh
            </button>
          ) : null}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "flex-start", alignContent: "flex-start" }}>
        {items.map((item) => (
          <StepTab key={item.step.key} active={item.step.key === selectedStepKey} item={item} onClick={() => onSelectStep(item.step.key)} />
        ))}
      </div>
    </div>
  );
}
