"use client";

import { ACCELERATOR_ADMIN_COHORT_OPTIONS, type AcceleratorAdminIntakeErrors, type AcceleratorAdminIntakeValues } from "@/lib/accelerator/admin-settings-shared";

type Props = {
  errors: AcceleratorAdminIntakeErrors;
  isPending: boolean;
  onBack: () => void;
  onChange: (patch: Partial<AcceleratorAdminIntakeValues>) => void;
  onSubmit: () => void;
  saveState: "idle" | "saving" | "saved" | "error";
  values: AcceleratorAdminIntakeValues;
};

function fieldStyle(hasError: boolean) {
  return { width: "100%", borderRadius: 14, border: `1px solid ${hasError ? "#dc2626" : "#e6e3da"}`, background: "#fff", color: "#1f2937", fontSize: 14, lineHeight: 1.4, padding: "14px 16px", outline: "none" } as const;
}

function PreferenceButton({ active, body, onClick, title }: { active: boolean; body: string; onClick: () => void; title: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{ textAlign: "left", borderRadius: 18, border: `1px solid ${active ? "#1f2533" : "#e6e3da"}`, background: active ? "#f3f2ee" : "#fff", color: "#1f2937", padding: 16, cursor: "pointer" }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 500 }}>{title}</div>
        {active ? <span style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 999, background: "#1f2533", color: "#ffffff", padding: "4px 8px", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>Selected</span> : null}
      </div>
      <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.7, color: "#6f7485" }}>{body}</div>
    </button>
  );
}

function saveStateLabel(saveState: Props["saveState"]) {
  switch (saveState) {
    case "saving":
      return "Saving draft...";
    case "saved":
      return "Draft saved";
    case "error":
      return "Draft save needs attention";
    default:
      return "These defaults will shape founder visibility and mentor operations.";
  }
}

function ProgramFields({ errors, onChange, values }: Pick<Props, "errors" | "onChange" | "values">) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      <label style={{ display: "grid", gap: 8 }}>
        <span style={{ color: "#1f2937", fontSize: 15, fontWeight: 500 }}>Program name</span>
        <input value={values.programName} onChange={(event) => onChange({ programName: event.target.value })} placeholder="Black Founders Network" style={fieldStyle(Boolean(errors.programName))} />
        {errors.programName ? <span style={{ color: "#b91c1c", fontSize: 13 }}>{errors.programName}</span> : null}
      </label>

      <div style={{ display: "grid", gap: 8 }}>
        <label style={{ display: "grid", gap: 8 }}>
          <span style={{ color: "#1f2937", fontSize: 15, fontWeight: 500 }}>Cohort label</span>
          <input value={values.cohortLabel} onChange={(event) => onChange({ cohortLabel: event.target.value })} placeholder="Summer 2026" style={fieldStyle(Boolean(errors.cohortLabel))} />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {ACCELERATOR_ADMIN_COHORT_OPTIONS.map((option) => (
            <button key={option} type="button" onClick={() => onChange({ cohortLabel: option })} style={{ border: "1px solid #e6e3da", borderRadius: 999, background: option === values.cohortLabel ? "#1f2533" : "#f3f2ee", color: option === values.cohortLabel ? "#fff" : "#1f2937", padding: "8px 12px", fontSize: 13, cursor: "pointer" }}>
              {option}
            </button>
          ))}
        </div>
        {errors.cohortLabel ? <span style={{ color: "#b91c1c", fontSize: 13 }}>{errors.cohortLabel}</span> : null}
      </div>
    </div>
  );
}

function PublishPolicy({ onChange, values }: Pick<Props, "onChange" | "values">) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ color: "#1f2937", fontSize: 15, fontWeight: 500 }}>Directory publish policy</div>
      <div style={{ display: "grid", gap: 12 }}>
        <PreferenceButton active={values.reviewBeforePublish} onClick={() => onChange({ reviewBeforePublish: true })} title="Review before publish" body="Accepted Airtable records can land in CoArray immediately, but stay admin-reviewed before they become directory-ready." />
        <PreferenceButton active={!values.reviewBeforePublish} onClick={() => onChange({ reviewBeforePublish: false })} title="Publish without review gate" body="Use this only if accepted applicant records are already complete enough to appear without a second admin pass." />
      </div>
    </div>
  );
}

function MentorPreference({ onChange, values }: Pick<Props, "onChange" | "values">) {
  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ color: "#1f2937", fontSize: 15, fontWeight: 500 }}>Mentor assignment preference</div>
      <div style={{ display: "grid", gap: 12 }}>
        <PreferenceButton active={!values.autoAssignNewMembers} onClick={() => onChange({ autoAssignNewMembers: false })} title="Manual assignment review" body="Keep mentor matching operator-led so your team can review each founder fit before a mentor is attached." />
        <PreferenceButton active={values.autoAssignNewMembers} onClick={() => onChange({ autoAssignNewMembers: true })} title="Prepare recommendations automatically" body="Approved founders get a ranked mentor recommendation queue so operators can confirm the final match." />
      </div>
    </div>
  );
}

function CohortSetupActions({ isPending, onBack, onSubmit, saveState }: Pick<Props, "isPending" | "onBack" | "onSubmit" | "saveState">) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, paddingTop: 12 }}>
      <div style={{ color: saveState === "error" ? "#b91c1c" : "#6b7280", fontSize: 13 }}>{saveStateLabel(saveState)}</div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
        <button type="button" onClick={onBack} style={{ border: "1px solid #e6e3da", borderRadius: 999, background: "#fff", color: "#1f2937", fontSize: 14, fontWeight: 500, padding: "12px 18px", cursor: "pointer" }}>
          Back
        </button>
        <button type="button" onClick={onSubmit} disabled={isPending} style={{ border: "none", borderRadius: 999, background: "#1f2533", color: "#fff", fontSize: 14, fontWeight: 500, padding: "12px 18px", cursor: isPending ? "wait" : "pointer", minWidth: 176 }}>
          Save and continue
        </button>
      </div>
    </div>
  );
}

export default function CohortSetupStepContent({ errors, isPending, onBack, onChange, onSubmit, saveState, values }: Props) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, flex: 1, minHeight: 0, overflowY: "auto", paddingRight: 4 }}>
      <div>
        <div style={{ color: "#6f7485", fontSize: 12, fontWeight: 600, letterSpacing: "0.16em", textTransform: "uppercase" }}>Step 2 of 2</div>
        <h2 style={{ margin: "10px 0 0", fontSize: 21, lineHeight: 1.25, color: "#1f2937", fontWeight: 500 }}>Confirm cohort defaults</h2>
        <p style={{ margin: "10px 0 0", color: "#6f7485", fontSize: 14, lineHeight: 1.8 }}>
          This is the only workspace setup we need up front: the program label founders will see, the cohort cycle, and how accepted Airtable records should move into the directory.
        </p>
      </div>
      <ProgramFields errors={errors} onChange={onChange} values={values} />
      <PublishPolicy onChange={onChange} values={values} />
      <MentorPreference onChange={onChange} values={values} />
      <CohortSetupActions isPending={isPending} onBack={onBack} onSubmit={onSubmit} saveState={saveState} />
    </div>
  );
}
