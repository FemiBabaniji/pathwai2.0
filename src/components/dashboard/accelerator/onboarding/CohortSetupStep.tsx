"use client";

import type { AcceleratorAdminIntakeErrors, AcceleratorAdminIntakeValues } from "@/lib/accelerator/admin-settings";
import CohortSetupStepContent from "@/components/dashboard/accelerator/onboarding/CohortSetupStepContent";

type Props = { errors: AcceleratorAdminIntakeErrors; isPending: boolean; onBack: () => void; onChange: (patch: Partial<AcceleratorAdminIntakeValues>) => void; onSubmit: () => void; saveState: "idle" | "saving" | "saved" | "error"; values: AcceleratorAdminIntakeValues };

export default function CohortSetupStep({ errors, isPending, onBack, onChange, onSubmit, saveState, values }: Props) {
  return (
    <section
      id="cohort-setup"
      style={{
        border: "1px solid #e6e3da",
        borderRadius: 24,
        background: "#ffffff",
        padding: 24,
        minHeight: "100%",
        height: "100%",
        boxSizing: "border-box",
        display: "flex",
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", minHeight: 0, height: "100%", width: "100%" }}>
        <CohortSetupStepContent errors={errors} isPending={isPending} onBack={onBack} onChange={onChange} onSubmit={onSubmit} saveState={saveState} values={values} />
      </div>
    </section>
  );
}
