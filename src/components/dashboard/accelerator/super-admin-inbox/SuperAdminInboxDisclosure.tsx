"use client";

import type { ReactNode } from "react";
import { inboxClassNames } from "./SuperAdminInboxTokens";

export function DrilldownSection({
  children,
  meta,
  onToggle,
  open,
  title,
}: {
  children: ReactNode;
  meta: string;
  onToggle: () => void;
  open: boolean;
  title: string;
}) {
  return (
    <section className={inboxClassNames.panel}>
      <button
        className="grid w-full gap-2 px-4 py-4 text-left transition coarray-ws-hover-nav sm:grid-cols-[1fr_auto] sm:items-center"
        onClick={onToggle}
        type="button"
      >
        <span className={inboxClassNames.titleSmall}>{title}</span>
        <span className={inboxClassNames.mono}>{meta}</span>
      </button>
      <SlowExpand open={open}>
        <div className="border-t coarray-ws-border px-4 py-4">{children}</div>
      </SlowExpand>
    </section>
  );
}

export function SlowExpand({ children, open }: { children: ReactNode; open: boolean }) {
  return (
    <div className={open ? expandOpenClassName : expandClosedClassName}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

const expandOpenClassName = "grid grid-rows-[1fr] transition-[grid-template-rows] duration-300 ease-out";
const expandClosedClassName = "grid grid-rows-[0fr] transition-[grid-template-rows] duration-300 ease-out";
