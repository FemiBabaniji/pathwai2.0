"use client";

import type { OnboardingStep } from "@/lib/tenant/onboarding";

export type StepReadinessStatus = "done" | "next" | "blocked" | "pending";

type Props = { blockerTitle?: string | null; isPending?: boolean; onMarkDone?: (stepKey: OnboardingStep["key"]) => void; step: OnboardingStep; stepNumber: number; status: StepReadinessStatus; variant: "stacked" | "detail" };

type StatusMeta = { accent: string; background: string; badgeLabel: string; border: string; muted: string; summary: string; text: string };

export function getReadinessStatusMeta(status: StepReadinessStatus, blockerTitle?: string | null): StatusMeta {
  switch (status) {
    case "done":
      return {
        accent: "#166534",
        background: "#f0fdf4",
        badgeLabel: "Done",
        border: "#bbf7d0",
        muted: "#166534",
        summary: "This setup task is already reflected in live workspace data.",
        text: "#14532d",
      };
    case "next":
      return {
        accent: "#111827",
        background: "#f8fafc",
        badgeLabel: "Next",
        border: "#cbd5e1",
        muted: "#334155",
        summary: "This is the next operator setup task to clear.",
        text: "#0f172a",
      };
    case "blocked":
      return {
        accent: "#9a6700",
        background: "#fff8eb",
        badgeLabel: "Blocked",
        border: "#f3d08b",
        muted: "#9a6700",
        summary: blockerTitle
          ? `Blocked until ${blockerTitle} is complete.`
          : "Blocked until an earlier setup task is complete.",
        text: "#7c5a10",
      };
    default:
      return {
        accent: "#1d4ed8",
        background: "#eff6ff",
        badgeLabel: "Pending",
        border: "#bfdbfe",
        muted: "#1d4ed8",
        summary: "Available to review whenever the team wants more detail.",
        text: "#1e3a8a",
      };
  }
}

export default function ReadinessCard({ blockerTitle, isPending = false, onMarkDone, step, stepNumber, status, variant }: Props) {
  const meta = getReadinessStatusMeta(status, blockerTitle);
  const allowManualComplete = step.derivation === "explicit" && !step.done && onMarkDone;
  const isDetail = variant === "detail";

  return (
    <section
      aria-label={step.title}
      style={{
        border: `1px solid ${meta.border}`,
        borderRadius: isDetail ? 28 : 24,
        background: "#ffffff",
        padding: isDetail ? 28 : 22,
        boxShadow: isDetail
          ? "0 20px 40px rgba(15, 23, 42, 0.08)"
          : "0 12px 28px rgba(15, 23, 42, 0.06)",
        display: "grid",
        gap: isDetail ? 18 : 14,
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
        <div style={{ display: "grid", gap: 10 }}>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              flexWrap: "wrap",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                minWidth: 34,
                height: 34,
                borderRadius: 999,
                background: meta.background,
                color: meta.accent,
                border: `1px solid ${meta.border}`,
                fontSize: 13,
                fontWeight: 700,
              }}
            >
              {step.done ? "✓" : stepNumber}
            </span>
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                borderRadius: 999,
                background: meta.background,
                color: meta.accent,
                padding: "6px 12px",
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              {meta.badgeLabel}
            </span>
          </div>
          <div style={{ display: "grid", gap: 6 }}>
            <h3
              style={{
                margin: 0,
                fontSize: isDetail ? 24 : 18,
                fontWeight: 700,
                color: "#111827",
                lineHeight: 1.2,
              }}
            >
              {step.title}
            </h3>
            <p
              style={{
                margin: 0,
                color: meta.text,
                fontSize: isDetail ? 15 : 14,
                lineHeight: 1.6,
                maxWidth: isDetail ? 640 : "none",
              }}
            >
              {meta.summary}
            </p>
          </div>
        </div>
        <div
          style={{
            borderRadius: 16,
            background: meta.background,
            border: `1px solid ${meta.border}`,
            padding: "10px 12px",
            minWidth: 170,
          }}
        >
          <div
            style={{
              color: meta.muted,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            Completion source
          </div>
          <div style={{ marginTop: 6, color: "#1f2937", fontSize: 13, lineHeight: 1.5 }}>
            {step.derivation === "system_state"
              ? "Tracked from saved intake, founder roster, mentor, and assignment data."
              : "Tracked from a manual completion checkpoint."}
          </div>
        </div>
      </div>

      <p
        style={{
          margin: 0,
          color: "#475569",
          fontSize: isDetail ? 15 : 14,
          lineHeight: 1.7,
        }}
      >
        {step.description}
      </p>

      <div
        style={{
          display: "flex",
          gap: 10,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <a
          href={step.cta.href}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: status === "done" ? "#ffffff" : "#111827",
            color: status === "done" ? "#111827" : "#ffffff",
            border: status === "done" ? "1px solid #d6d3d1" : "1px solid #111827",
            textDecoration: "none",
            padding: "10px 16px",
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 700,
          }}
        >
          {step.cta.label}
        </a>
        {allowManualComplete ? (
          <button
            type="button"
            onClick={() => onMarkDone(step.key)}
            disabled={isPending}
            style={{
              background: "transparent",
              border: "1px solid #cbd5e1",
              color: "#475569",
              padding: "10px 16px",
              borderRadius: 10,
              fontSize: 13,
              cursor: isPending ? "wait" : "pointer",
            }}
          >
            Mark done
          </button>
        ) : null}
      </div>
    </section>
  );
}
