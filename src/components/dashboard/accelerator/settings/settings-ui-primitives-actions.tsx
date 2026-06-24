"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CircleDashed, Check, X } from "lucide-react";
import { isInternalHref } from "@/lib/navigation/internal-href";

export type SettingsStatusTone = "active" | "pending" | "paused";

export function SettingsHeaderAction({
  children,
  dark = false,
  download,
  href,
  onClick,
}: {
  children: ReactNode;
  dark?: boolean;
  download?: string;
  href?: string;
  onClick?: () => void;
}) {
  const className = "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-medium transition";
  const style = dark
    ? {
        background: "var(--color-obsidian)",
        color: "#FFFFFF",
        boxShadow: "0 10px 24px rgba(17,18,21,0.12)",
      }
    : {
        background: "rgba(255,255,255,0.92)",
        border: "1px solid var(--color-chalk)",
        color: "var(--color-ink)",
        boxShadow: "0 1px 0 rgba(255,255,255,0.65), 0 6px 18px rgba(17,18,21,0.04)",
      };

  if (href) {
    if (!download && isInternalHref(href)) {
      return <Link href={href} className={className} style={style}>{children}</Link>;
    }

    return <a href={href} download={download} className={className} style={style}>{children}</a>;
  }

  return <button type="button" onClick={onClick} className={className} style={style}>{children}</button>;
}

export function SettingsStatusMessage({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "error" | "success";
}) {
  return (
    <div
      className="rounded-[18px] border px-4 py-3 text-[14px]"
      style={{
        background: tone === "success" ? "var(--color-sage-soft)" : "var(--color-amber-soft)",
        borderColor: tone === "success" ? "rgba(45,122,84,0.14)" : "rgba(182,140,46,0.16)",
        color: "var(--color-ink)",
      }}
    >
      {children}
    </div>
  );
}

export function SettingsStatusPill({
  label,
  tone,
}: {
  label: string;
  tone: SettingsStatusTone;
}) {
  const background = tone === "active"
    ? "var(--color-sage-soft)"
    : tone === "pending"
      ? "var(--color-amber-soft)"
      : "var(--color-powder)";
  const color = tone === "active"
    ? "var(--color-sage)"
    : tone === "pending"
      ? "var(--color-amber)"
      : "var(--color-gravel)";

  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[12px]"
      style={{ background, color, borderColor: "rgba(17,18,21,0.06)" }}
    >
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ background: color }}
      />
      {label}
    </span>
  );
}

export function SettingsAssignmentPill({
  label,
  onRemove,
}: {
  label: string;
  onRemove?: () => void;
}) {
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full border bg-white px-2.5 py-1 text-[12px]"
      style={{ color: "var(--color-ink)", borderColor: "var(--color-chalk)" }}
    >
      {label}
      {onRemove ? (
        <button type="button" onClick={onRemove} className="text-[var(--color-gravel)]">
          <X size={12} />
        </button>
      ) : null}
    </span>
  );
}

export function SettingsTabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex min-h-[34px] items-center justify-center rounded-full px-3 text-[12px] font-medium transition"
      style={{
        background: active ? "#ffffff" : "transparent",
        color: active ? "var(--color-ink)" : "var(--color-gravel)",
        boxShadow: active ? "0 1px 0 rgba(255,255,255,0.7), 0 6px 16px rgba(17,18,21,0.06)" : "none",
      }}
    >
      {label}
    </button>
  );
}

export function SettingsRequirementLine({
  label,
  onToggle,
  required,
}: {
  label: string;
  onToggle: () => void;
  required: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="grid w-full gap-3 border-t py-3.5 text-left transition first:border-t-0 md:grid-cols-[minmax(0,1fr)_120px] md:items-center md:gap-4"
      style={{ borderColor: "var(--color-chalk)" }}
    >
      <div className="flex items-center gap-3">
        <span
          className="inline-flex h-5 w-5 items-center justify-center rounded-full"
          style={{
            background: required ? "var(--color-sage-soft)" : "#ffffff",
            border: required ? "1px solid transparent" : "1px solid var(--color-chalk)",
            color: required ? "var(--color-sage)" : "var(--color-slate)",
          }}
        >
          {required ? <Check size={12} /> : <CircleDashed size={12} />}
        </span>
        <span className="text-[14px] text-[var(--color-ink)]">{label}</span>
      </div>
      <div className="md:justify-self-end">
        <span
          className="inline-flex rounded-full border px-3 py-1 text-[11px] font-medium"
          style={{
            background: required ? "var(--color-sage-soft)" : "var(--color-powder)",
            color: required ? "var(--color-sage)" : "var(--color-gravel)",
            borderColor: "rgba(17,18,21,0.06)",
          }}
        >
          {required ? "Required" : "Optional"}
        </span>
      </div>
    </button>
  );
}
