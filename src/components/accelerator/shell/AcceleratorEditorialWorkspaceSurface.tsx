"use client";

import type { ReactNode } from "react";

export const WORKSPACE_ACTION_CLASS = "inline-flex min-h-[36px] items-center justify-center gap-2 rounded-[10px] border border-[var(--divider)] bg-[var(--bg-card)] px-3.5 text-[13px] font-medium text-[var(--ink-900)] transition hover:bg-[var(--bg-soft)]";
export const WORKSPACE_SECTION_CLASS = "rounded-[14px] border border-[var(--divider)] bg-[var(--bg-card)] px-4 py-4 shadow-[var(--shadow-subtle)] sm:px-5 sm:py-5";
export const WORKSPACE_SUBBLOCK_CLASS = "rounded-[10px] border border-[var(--divider)] bg-[var(--bg-soft)] px-3.5 py-3.5";
export const WORKSPACE_LABEL_CLASS = "text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--ink-400)]";
export const WORKSPACE_BODY_CLASS = "text-[14px] leading-6 text-[var(--ink-700)]";
export const WORKSPACE_MUTED_CLASS = "text-[12px] leading-5 text-[var(--ink-500)]";
export const WORKSPACE_TAG_CLASS = "rounded-[10px] border border-[var(--divider)] bg-[var(--bg-pill)] px-2.5 py-1.5 text-[12px] text-[var(--ink-700)]";

export function WorkspaceSection({
  eyebrow,
  title,
  actions,
  children,
  className = "",
}: {
  eyebrow?: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`${WORKSPACE_SECTION_CLASS} self-start ${className}`.trim()}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow ? (
            <div className={WORKSPACE_LABEL_CLASS}>{eyebrow}</div>
          ) : null}
          <h2 className={`text-[22px] font-semibold tracking-[0] text-[var(--ink-900)] ${eyebrow ? "mt-1.5" : ""}`}>
            {title}
          </h2>
        </div>
        {actions}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function WorkspaceSubBlock({
  eyebrow,
  icon,
  children,
  className = "",
}: {
  eyebrow: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${WORKSPACE_SUBBLOCK_CLASS} self-start ${className}`.trim()}>
      <div className={`inline-flex items-center gap-1.5 ${WORKSPACE_LABEL_CLASS}`}>
        {icon}
        <span>{eyebrow}</span>
      </div>
      <div className="mt-2.5">{children}</div>
    </div>
  );
}

export function WorkspaceEmpty({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className={`${WORKSPACE_SUBBLOCK_CLASS} ${WORKSPACE_BODY_CLASS}`}>
      {children}
    </div>
  );
}

export function WorkspaceFactList({
  items,
}: {
  items: Array<{ label: string; value: ReactNode }>;
}) {
  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <div key={item.label} className="border-b border-[var(--divider)] pb-3 last:border-b-0 last:pb-0">
          <div className={WORKSPACE_LABEL_CLASS}>{item.label}</div>
          <div className="mt-1.5 text-[14px] leading-5 text-[var(--ink-900)]">{item.value}</div>
        </div>
      ))}
    </div>
  );
}
