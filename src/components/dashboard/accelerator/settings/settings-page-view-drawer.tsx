"use client";

import type { ReactNode } from "react";

const MENTOR_AVATAR_TONES = ["navy", "plum", "green", "rose", "amber"] as const;

export function DrawerMeta({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

export function DrawerStat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <span className="text-[12px]">
      <span style={{ color: "var(--color-bfn-ink-3)" }}>{label}</span>{" "}
      <span style={{ color: "var(--color-bfn-ink-2)" }}>{value}</span>
    </span>
  );
}

export function toneForIndex(index: number) {
  return MENTOR_AVATAR_TONES[index % MENTOR_AVATAR_TONES.length];
}
