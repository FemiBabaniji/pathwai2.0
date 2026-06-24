"use client";

import type { ReactNode } from "react";
import { X, type LucideIcon } from "lucide-react";
import { WorkflowNodeIcon } from "./CampaignWorkflowPrimitives";

export function DrawerStatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[8px] border px-3 py-2.5" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}>
      <div className="text-[10.5px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>{label}</div>
      <div className="mt-1 text-[18px] font-medium" style={{ color: "var(--color-bfn-ink)", fontVariantNumeric: "tabular-nums" }}>{value}</div>
    </div>
  );
}

export function DrawerField({
  children,
  hint,
  label,
}: {
  children: ReactNode;
  hint?: string;
  label: string;
}) {
  return (
    <div className="mb-[18px]">
      <label className="mb-[5px] block text-[12px] font-medium" style={{ color: "var(--color-bfn-ink-2)" }}>{label}</label>
      {children}
      {hint ? <div className="mt-1 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>{hint}</div> : null}
    </div>
  );
}

export function DrawerTextarea({
  onChange,
  placeholder,
  value,
}: {
  onChange: (value: string) => void;
  placeholder: string;
  value: string;
}) {
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="min-h-[120px] w-full rounded-[6px] border px-2.5 py-2 text-[13px] leading-6 outline-none"
      style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink)", resize: "vertical" }}
    />
  );
}

export function DrawerInlineInput({
  onChange,
  type,
  value,
}: {
  onChange: (value: string) => void;
  type: "date" | "time";
  value: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-8 w-full rounded-[6px] border bg-white px-2.5 text-[13px] outline-none"
      style={{ borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink)" }}
    />
  );
}

export function DrawerHeader({
  icon: Icon,
  label,
  onClose,
  tone = "default",
  title,
}: {
  icon: LucideIcon;
  label: string;
  onClose: () => void;
  tone?: "default" | "magic";
  title: string;
}) {
  return (
    <div className="flex items-center justify-between border-b px-[18px] py-3" style={{ borderColor: "var(--color-bfn-line)" }}>
      <div className="flex min-w-0 items-center gap-[10px]">
        <button type="button" onClick={onClose} className="grid h-6 w-6 place-items-center rounded-[6px]" style={{ color: "var(--color-bfn-ink-3)" }} aria-label="Close drawer">
          <X size={15} />
        </button>
        <WorkflowNodeIcon icon={Icon} tone={tone} />
        <div className="min-w-0">
          <div className="text-[10.5px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>{label}</div>
          <div className="truncate text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{title}</div>
        </div>
      </div>
      <button type="button" className="grid h-[22px] w-[22px] place-items-center rounded-[6px]" style={{ color: "var(--color-bfn-ink-3)" }} aria-label="Drawer tools">
        <svg style={{ width: 14, height: 14 }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <circle cx="6" cy="12" r="1" />
          <circle cx="12" cy="12" r="1" />
          <circle cx="18" cy="12" r="1" />
        </svg>
      </button>
    </div>
  );
}
