"use client";

import { DOCUMENT_SURFACE } from "../surface";

export function DocumentsSectionLabel({
  label,
  count,
}: {
  label: string;
  count: number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h3 className="text-[12px] font-medium uppercase tracking-[0.08em]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
        {label}
      </h3>
      <span className="text-[11px]" style={{ color: DOCUMENT_SURFACE.ink4 }}>
        {count} {count === 1 ? "file" : "files"}
      </span>
    </div>
  );
}
