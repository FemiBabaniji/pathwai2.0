"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import type { OnboardingState, OnboardingStep } from "@/lib/tenant/onboarding";
import AdminSetupHubOverview, { type AdminSetupHubItem } from "@/components/dashboard/accelerator/onboarding/AdminSetupHubOverview";
import ReadinessCard, { type StepReadinessStatus } from "@/components/dashboard/accelerator/onboarding/ReadinessCard";

type Props = { isPending?: boolean; onMarkDone: (stepKey: OnboardingStep["key"]) => void; onRefresh?: () => void; onSelectStep?: (stepKey: OnboardingStep["key"]) => void; panel?: ReactNode; selectedStepKey?: OnboardingStep["key"] | null; state: OnboardingState; tenantName: string };

function buildHubItems(state: OnboardingState): AdminSetupHubItem[] {
  const currentIndex = state.currentStepKey
    ? state.steps.findIndex((step) => step.key === state.currentStepKey)
    : -1;

  return state.steps.map((step, index) => {
    let status: StepReadinessStatus = "pending";
    if (step.done) {
      status = "done";
    } else if (index === currentIndex) {
      status = "next";
    } else if (currentIndex >= 0 && index > currentIndex) {
      status = "blocked";
    }

    return {
      step,
      stepNumber: index + 1,
      status,
    };
  });
}

export default function AdminSetupHub({ isPending = false, onMarkDone, onRefresh, onSelectStep, panel = null, selectedStepKey, state, tenantName }: Props) {
  const items = useMemo(() => buildHubItems(state), [state]);
  const currentItem = items.find((item) => item.status === "next") ?? null;
  const [internalSelectedKey, setInternalSelectedKey] = useState<OnboardingStep["key"] | null>(
    currentItem?.step.key ?? items[0]?.step.key ?? null,
  );
  const effectiveSelectedKey = selectedStepKey ?? internalSelectedKey;
  const selectedItem = items.find((item) => item.step.key === effectiveSelectedKey) ?? currentItem ?? items[0] ?? null;
  const completedCount = items.filter((item) => item.step.done).length;

  const handleSelectStep = (stepKey: OnboardingStep["key"]) => {
    setInternalSelectedKey(stepKey);
    onSelectStep?.(stepKey);
  };

  return (
    <section
      aria-label="Admin setup workspace"
      style={{
        marginTop: 8,
        display: "grid",
        gap: 16,
      }}
    >
      <AdminSetupHubOverview
        completedCount={completedCount}
        isComplete={state.isComplete}
        isPending={isPending}
        items={items}
        onRefresh={onRefresh}
        onSelectStep={handleSelectStep}
        selectedStepKey={selectedItem?.step.key ?? null}
        tenantName={tenantName}
        totalSteps={state.totalSteps}
      />

      <div
        style={{
          borderRadius: 24,
          border: "1px solid #e6e3da",
          background: "#ffffff",
          overflow: "hidden",
          height: "clamp(400px, calc(100vh - 320px), 720px)",
        }}
      >
        <div
          style={{
            height: "100%",
            overflowY: "auto",
            padding: 16,
          }}
        >
          {panel ?? (selectedItem ? (
            <ReadinessCard
              blockerTitle={currentItem?.step.title ?? null}
              isPending={isPending}
              onMarkDone={onMarkDone}
              step={selectedItem.step}
              stepNumber={selectedItem.stepNumber}
              status={selectedItem.status}
              variant="detail"
            />
          ) : null)}
        </div>
      </div>
    </section>
  );
}
