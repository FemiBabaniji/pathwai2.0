"use client";

import type { CSSProperties, ReactNode } from "react";

export const PORTAL_WORKSPACE_TOKENS = {
  "--color-bfn-bg": "#FBFBFA",
  "--color-bfn-surface": "#FFFFFF",
  "--color-bfn-surface-alt": "#F6F5F2",
  "--color-bfn-surface-hover": "#F1F0EC",
  "--color-bfn-ink": "#1B1B18",
  "--color-bfn-ink-2": "#46443E",
  "--color-bfn-ink-3": "#87857C",
  "--color-bfn-ink-4": "#B6B3A8",
  "--color-bfn-line": "rgba(27, 27, 24, 0.08)",
  "--color-bfn-line-2": "rgba(27, 27, 24, 0.14)",
  "--color-bfn-line-3": "rgba(27, 27, 24, 0.22)",
  "--color-bfn-accent": "#2F5DD7",
  "--color-bfn-accent-soft": "#ECF0FB",
  "--color-bfn-ok": "#1F7A4D",
  "--color-bfn-ok-soft": "#EAF5EE",
  "--color-bfn-magic": "#5B3FCC",
  "--color-bfn-magic-soft": "#F2EEFC",
  "--color-bfn-warn": "#B07300",
  "--color-bfn-warn-soft": "#FBF3DF",
  "--color-bfn-pop-shadow": "0 1px 2px rgba(10,10,8,0.04), 0 10px 24px rgba(10,10,8,0.08)",
  "--font-bfn-sans": 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
} as CSSProperties;

export function WorkspaceSegmentedControl({
  onChange,
  options,
  value,
}: {
  onChange: (value: string) => void;
  options: readonly {
    label: string;
    value: string;
  }[];
  value: string;
}) {
  return (
    <div
      className="inline-flex rounded-md p-0.5"
      style={{ background: "var(--color-bfn-surface-alt)" }}
    >
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            className="rounded-[4px] px-2.5 py-1 text-[12.5px] transition"
            style={{
              background: active ? "var(--color-bfn-surface)" : "transparent",
              boxShadow: active ? "0 0 0 0.5px var(--color-bfn-line-2), 0 1px 2px rgba(27,27,24,0.04)" : "none",
              color: active ? "var(--color-bfn-ink)" : "var(--color-bfn-ink-2)",
              fontWeight: active ? 500 : 450,
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function WorkspaceBadge({
  tone = "neutral",
  value,
}: {
  tone?: "neutral" | "success" | "warning";
  value: string;
}) {
  const background = tone === "success"
    ? "var(--color-bfn-ok-soft)"
    : tone === "warning"
      ? "var(--color-bfn-warn-soft)"
      : "var(--color-bfn-surface-alt)";
  const color = tone === "success"
    ? "var(--color-bfn-ok)"
    : tone === "warning"
      ? "var(--color-bfn-warn)"
      : "var(--color-bfn-ink-3)";

  return (
    <span
      className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium"
      style={{ background, color }}
    >
      {value}
    </span>
  );
}

export function WorkspaceUtilityButton({
  children,
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-7 items-center gap-2 rounded-md border px-3 text-[13px]"
      style={{
        background: "var(--color-bfn-surface)",
        borderColor: "var(--color-bfn-line-2)",
        color: "var(--color-bfn-ink-2)",
        opacity: disabled ? 0.6 : 1,
      }}
    >
      {children}
    </button>
  );
}
