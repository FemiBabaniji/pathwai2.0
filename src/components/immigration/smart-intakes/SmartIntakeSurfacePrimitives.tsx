"use client";

import type { CSSProperties, ReactNode } from "react";
import { WorkspaceBadge, WorkspaceUtilityButton } from "@/components/portal-system/WorkspaceSurfacePrimitives";

type SmartIntakeTone = "neutral" | "success" | "warning" | "accent";

function toneStyles(tone: SmartIntakeTone) {
  switch (tone) {
    case "success":
      return {
        background: "var(--color-bfn-ok-soft)",
        borderColor: "rgba(31,122,77,0.14)",
        color: "var(--color-bfn-ok)",
      } satisfies CSSProperties;
    case "warning":
      return {
        background: "var(--color-bfn-warn-soft)",
        borderColor: "rgba(176,115,0,0.16)",
        color: "var(--color-bfn-warn)",
      } satisfies CSSProperties;
    case "accent":
      return {
        background: "rgba(91,63,204,0.08)",
        borderColor: "rgba(91,63,204,0.18)",
        color: "#5B3FCC",
      } satisfies CSSProperties;
    default:
      return {
        background: "var(--color-bfn-surface-alt)",
        borderColor: "var(--color-bfn-line)",
        color: "var(--color-bfn-ink-3)",
      } satisfies CSSProperties;
  }
}

export function SmartIntakeMappingTag({
  active = false,
  children,
  tone = "accent",
}: {
  active?: boolean;
  children: ReactNode;
  tone?: "accent" | "warning";
}) {
  const warning = tone === "warning";
  return (
    <span
      className="inline-flex items-center rounded-[8px] border px-2.5 py-1 font-mono text-[10.5px]"
      style={{
        background: warning
          ? "var(--color-bfn-warn-soft)"
          : active ? "rgba(91,63,204,0.12)" : "rgba(91,63,204,0.06)",
        borderColor: warning
          ? "rgba(176,115,0,0.18)"
          : active ? "rgba(91,63,204,0.28)" : "rgba(91,63,204,0.18)",
        color: warning ? "var(--color-bfn-warn)" : "#5B3FCC",
      }}
    >
      {children}
    </span>
  );
}

export function SmartIntakeSourceTag({ label }: { label: string }) {
  const isIrcc = label === "IRCC";
  return (
    <span
      className="inline-flex rounded-[5px] border px-1.5 py-0.5 text-[10px] font-medium tracking-[0.04em]"
      style={{
        background: isIrcc ? "rgba(91,63,204,0.06)" : "var(--color-bfn-surface-alt)",
        borderColor: isIrcc ? "rgba(91,63,204,0.18)" : "var(--color-bfn-line)",
        color: isIrcc ? "#5B3FCC" : "var(--color-bfn-ink-3)",
      }}
    >
      {label}
    </span>
  );
}

export function SmartIntakeStatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: SmartIntakeTone;
}) {
  return (
    <span
      className="inline-flex rounded-full border px-2.5 py-1 text-[11px] font-medium"
      style={toneStyles(tone)}
    >
      {label}
    </span>
  );
}

export function SmartIntakeMetricBadge({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: SmartIntakeTone;
}) {
  const toneStyle = toneStyles(tone);

  return (
    <div
      className="rounded-[12px] border px-3 py-2"
      style={{
        background: toneStyle.background,
        borderColor: toneStyle.borderColor,
      }}
    >
      <div className="text-[10px] font-medium uppercase tracking-[0.06em]" style={{ color: "var(--color-bfn-ink-3)" }}>
        {label}
      </div>
      <div className="mt-1 text-[16px] font-semibold tracking-[-0.02em]" style={{ color: toneStyle.color }}>
        {value}
      </div>
    </div>
  );
}

export function SmartIntakeActionButton({
  children,
  tone = "neutral",
  disabled = false,
  onClick,
  type = "button",
}: {
  children: ReactNode;
  tone?: "neutral" | "primary" | "accent";
  disabled?: boolean;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  if (tone === "neutral") {
    return (
      <WorkspaceUtilityButton disabled={disabled} onClick={onClick}>
        {children}
      </WorkspaceUtilityButton>
    );
  }

  const accent = tone === "accent";
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-8 items-center gap-2 rounded-md border px-3 text-[13px] font-medium"
      style={{
        background: accent ? "#5B3FCC" : "var(--color-bfn-ink)",
        borderColor: accent ? "#5B3FCC" : "var(--color-bfn-ink)",
        color: "#fff",
        opacity: disabled ? 0.6 : 1,
        boxShadow: accent
          ? "0 1px 0 rgba(255,255,255,0.08) inset, 0 1px 2px rgba(91,63,204,0.18)"
          : "0 1px 0 rgba(255,255,255,0.06) inset, 0 1px 2px rgba(27,27,24,0.12)",
      }}
    >
      {children}
    </button>
  );
}

export function SmartIntakeReadinessBadge({
  ready,
  value,
}: {
  ready: boolean;
  value: string;
}) {
  return <WorkspaceBadge tone={ready ? "success" : "warning"} value={value} />;
}
