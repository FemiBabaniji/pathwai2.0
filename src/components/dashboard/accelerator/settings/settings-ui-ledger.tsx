"use client";

import type { ReactNode } from "react";

export function SettingsLedgerHeader({
  children,
  columns,
}: {
  children: ReactNode;
  columns: string;
}) {
  return (
    <div className="sticky top-0 z-10 grid gap-3 border-b px-5 py-2 text-[11px] uppercase tracking-[0.01em]" style={{ background: "white", borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-3)", gridTemplateColumns: columns }}>
      {children}
    </div>
  );
}

export function SettingsLedgerRow({
  children,
  columns,
}: {
  children: ReactNode;
  columns: string;
}) {
  return (
    <div className="grid gap-3 border-b px-5 py-2.5 text-[13px]" style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)", gridTemplateColumns: columns }}>
      {children}
    </div>
  );
}
