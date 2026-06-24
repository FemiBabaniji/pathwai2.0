"use client";

import Link from "next/link";
import { Check, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { isInternalHref } from "@/lib/navigation/internal-href";

export function SettingsBadge({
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
    <span className="inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium" style={{ background, color }}>
      {value}
    </span>
  );
}

export function SettingsUtilityButton({
  children,
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="inline-flex h-7 items-center gap-2 rounded-md border px-3 text-[13px]" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink-2)", opacity: disabled ? 0.6 : 1 }}>
      {children}
    </button>
  );
}

export function SettingsUtilityAnchor({
  children,
  href,
}: {
  children: ReactNode;
  href: string;
}) {
  if (isInternalHref(href)) {
    return (
      <Link href={href} className="inline-flex h-7 items-center gap-2 rounded-md border px-3 text-[13px]" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink-2)", textDecoration: "none" }}>
        {children}
      </Link>
    );
  }

  return (
    <a href={href} className="inline-flex h-7 items-center gap-2 rounded-md border px-3 text-[13px]" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink-2)", textDecoration: "none" }}>
      {children}
    </a>
  );
}

export function SettingsUtilityLink({
  children,
  onClick,
}: {
  children: ReactNode;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span>{children}</span>
      <ChevronRight size={13} style={{ color: "var(--color-bfn-ink-3)" }} />
    </>
  );

  if (!onClick) {
    return <span className="inline-flex items-center gap-1 text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>{content}</span>;
  }

  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 text-[13px]" style={{ color: "var(--color-bfn-ink-2)" }}>
      {content}
    </button>
  );
}

export function SettingsDrawerFilterGroup({ children }: { children: ReactNode }) {
  return <div className="inline-flex rounded-md p-0.5" style={{ background: "var(--color-bfn-surface-alt)" }}>{children}</div>;
}

export function SettingsDrawerFilter({
  active,
  count,
  label,
  onClick,
}: {
  active?: boolean;
  count?: string;
  label: string;
  onClick?: () => void;
}) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-[4px] px-2 py-1 text-[11.5px]" style={{ background: active ? "var(--color-bfn-surface)" : "transparent", boxShadow: active ? "0 0 0 0.5px var(--color-bfn-line-2)" : "none", color: active ? "var(--color-bfn-ink)" : "var(--color-bfn-ink-2)", fontWeight: active ? 500 : 450 }}>
      <span>{label}</span>
      {count ? <span style={{ color: active ? "var(--color-bfn-ink-2)" : "var(--color-bfn-ink-4)" }}>{count}</span> : null}
    </button>
  );
}

export function SettingsAvatar({
  label,
  tone = "navy",
}: {
  label: string;
  tone?: "amber" | "green" | "navy" | "plum" | "rose";
}) {
  const styles = {
    amber: { background: "#EFE6D9", color: "#6B4F20" },
    green: { background: "#DEEAE2", color: "#1F4F38" },
    navy: { background: "#DEE6F0", color: "#294166" },
    plum: { background: "#E5E1EE", color: "#443873" },
    rose: { background: "#F0DFE5", color: "#6B2E45" },
  }[tone];

  return <span className="inline-grid h-6 w-6 place-items-center rounded-full text-[10.5px] font-semibold" style={styles}>{label}</span>;
}

export function SettingsCheckIcon() {
  return <Check size={12} />;
}
