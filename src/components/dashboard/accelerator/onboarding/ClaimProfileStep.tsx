"use client";

import type { AcceleratorAdminIntakeErrors, AcceleratorAdminIntakeValues } from "@/lib/accelerator/admin-settings";

type Props = {
  email: string | null;
  errors: AcceleratorAdminIntakeErrors;
  isPending: boolean;
  onChange: (patch: Partial<AcceleratorAdminIntakeValues>) => void;
  onContinue: () => void;
  saveState: "idle" | "saving" | "saved" | "error";
  values: AcceleratorAdminIntakeValues;
};

function fieldStyle(hasError: boolean) {
  return {
    width: "100%",
    borderRadius: 14,
    border: `1px solid ${hasError ? "#dc2626" : "#e6e3da"}`,
    background: "#fff",
    color: "#1f2937",
    fontSize: 14,
    lineHeight: 1.4,
    padding: "14px 16px",
    outline: "none",
  } as const;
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
      return "Draft stays synced while you work.";
  }
}

export default function ClaimProfileStep({
  email,
  errors,
  isPending,
  onChange,
  onContinue,
  saveState,
  values,
}: Props) {
  return (
    <section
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
        <div style={{ display: "flex", flexDirection: "column", gap: 20, flex: 1, minHeight: 0, overflowY: "auto", paddingRight: 4 }}>
          <div>
            <div
              style={{
                color: "#6f7485",
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
              }}
            >
              Step 1 of 2
            </div>
            <h2 style={{ margin: "10px 0 0", fontSize: 21, lineHeight: 1.25, color: "#1f2937", fontWeight: 500 }}>
              Confirm your admin profile
            </h2>
            <p style={{ margin: "10px 0 0", color: "#6f7485", fontSize: 14, lineHeight: 1.8 }}>
              Keep this short. We only need the operator name founders and mentors should see, plus an optional phone number for follow-up.
            </p>
          </div>

          <div
            style={{
              borderRadius: 18,
              background: "#f3f2ee",
              padding: 16,
              border: "1px solid #e6e3da",
            }}
          >
            <div style={{ color: "#6f7485", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.16em" }}>
              Invited email
            </div>
            <div style={{ marginTop: 6, color: "#1f2937", fontSize: 15, fontWeight: 500 }}>
              {email ?? "Signed-in admin"}
            </div>
          </div>

          <div style={{ display: "grid", gap: 16 }}>
            <label style={{ display: "grid", gap: 8 }}>
              <span style={{ color: "#1f2937", fontSize: 15, fontWeight: 500 }}>Full name</span>
              <input
                value={values.fullName}
                onChange={(event) => onChange({ fullName: event.target.value })}
                placeholder="BFN admin name"
                autoComplete="name"
                style={fieldStyle(Boolean(errors.fullName))}
              />
              {errors.fullName ? (
                <span style={{ color: "#b91c1c", fontSize: 13 }}>{errors.fullName}</span>
              ) : null}
            </label>

            <label style={{ display: "grid", gap: 8 }}>
              <span style={{ color: "#1f2937", fontSize: 15, fontWeight: 500 }}>Phone number</span>
              <input
                value={values.phone}
                onChange={(event) => onChange({ phone: event.target.value })}
                placeholder="Optional"
                autoComplete="tel"
                inputMode="tel"
                style={fieldStyle(Boolean(errors.phone))}
              />
              {errors.phone ? (
                <span style={{ color: "#b91c1c", fontSize: 13 }}>{errors.phone}</span>
              ) : (
                <span style={{ color: "#6b7280", fontSize: 13 }}>
                  Leave this blank if email is the best way to reach you.
                </span>
              )}
            </label>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              paddingTop: 12,
            }}
          >
            <span style={{ color: saveState === "error" ? "#b91c1c" : "#6b7280", fontSize: 13 }}>
              {saveStateLabel(saveState)}
            </span>
            <button
              type="button"
              onClick={onContinue}
              disabled={isPending}
              style={{
                border: "none",
                borderRadius: 999,
                background: "#1f2533",
                color: "#fff",
                fontSize: 14,
                fontWeight: 500,
                padding: "12px 18px",
                cursor: isPending ? "wait" : "pointer",
                minWidth: 148,
              }}
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
