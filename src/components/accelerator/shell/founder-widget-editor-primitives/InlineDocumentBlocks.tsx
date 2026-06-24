import type { ReactNode } from "react";

export function InlineDocumentSurface({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid gap-4 ${className}`}>
      {children}
    </div>
  );
}

export function InlineDocumentHint({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[rgba(27,27,24,0.08)] bg-[rgba(255,255,255,0.78)] px-3 py-1.5 text-[11px] font-medium text-[var(--color-bfn-ink-3)]">
      {children}
    </div>
  );
}

export function InlineDocumentBlock({
  label,
  description,
  children,
  tone = "default",
  className = "",
}: {
  label: string;
  description?: string | null;
  children: ReactNode;
  tone?: "default" | "muted" | "callout";
  className?: string;
}) {
  const toneClassName = tone === "callout"
    ? "border border-[#E6DECF] bg-[#FBF8F1]"
    : tone === "muted"
      ? "border border-[rgba(27,27,24,0.06)] bg-[rgba(255,255,255,0.68)]"
      : "";

  return (
    <section className={`grid gap-3 rounded-[22px] px-4 py-4 ${toneClassName} ${className}`}>
      <div className="grid gap-1">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-bfn-ink-3)]">
          {label}
        </div>
        {description ? (
          <p className="text-[12.5px] leading-5 text-[var(--color-bfn-ink-3)]">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function InlineDocumentPropertyRow({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`grid gap-1.5 rounded-[14px] px-2 py-1.5 sm:grid-cols-[108px_minmax(0,1fr)] sm:items-start ${className}`}>
      <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--color-bfn-ink-4)]">
        {label}
      </div>
      <div className="min-w-0">
        {children}
      </div>
    </div>
  );
}
