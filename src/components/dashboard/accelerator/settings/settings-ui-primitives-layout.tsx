"use client";

import type { ReactNode } from "react";

export function SettingsPanel({
  action,
  bodyClassName = "",
  children,
  className = "",
  density = "default",
  description,
  headerClassName = "",
  id,
  title,
}: {
  action?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
  className?: string;
  density?: "compact" | "default";
  description?: string;
  headerClassName?: string;
  id?: string;
  title?: string;
}) {
  const hasHeader = Boolean(title || description || action);
  const headerPadding = density === "compact" ? "px-5 py-4" : "px-5 py-4 sm:px-6";
  const bodyPadding = density === "compact" ? "px-5 py-4" : "px-5 py-4 sm:px-6";

  return (
    <section
      id={id}
      className={`overflow-hidden rounded-[24px] border bg-white/92 shadow-[0_14px_34px_rgba(17,18,21,0.04)] ${className}`.trim()}
      style={{ borderColor: "var(--color-chalk)" }}
    >
      {hasHeader ? (
        <div className={`flex flex-col gap-3 ${headerPadding} ${headerClassName}`.trim()}>
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="max-w-[54ch]">
              {title ? (
                <div className="text-[17px] font-semibold tracking-[-0.03em] text-[var(--color-ink)]">{title}</div>
              ) : null}
              {description ? (
                <div className="mt-1 text-[12px] leading-5 text-[var(--color-gravel)]">
                  {description}
                </div>
              ) : null}
            </div>
            {action}
          </div>
        </div>
      ) : null}

      <div
        className={`${hasHeader ? "border-t " : ""}${bodyPadding} ${bodyClassName}`.trim()}
        style={hasHeader ? { borderColor: "var(--color-chalk)" } : undefined}
      >
        {children}
      </div>
    </section>
  );
}

export function SettingsRow({
  control,
  description,
  label,
}: {
  control: ReactNode;
  description: string;
  label: string;
}) {
  return (
    <div
      className="grid gap-3 border-t py-3.5 first:border-t-0 md:grid-cols-[minmax(0,1fr)_minmax(196px,236px)] md:items-center md:gap-4"
      style={{ borderColor: "var(--color-chalk)" }}
    >
      <div>
        <div className="text-[14px] font-medium text-[var(--color-ink)]">{label}</div>
        <div className="mt-1 text-[12px] leading-5 text-[var(--color-gravel)]">{description}</div>
      </div>
      <div className="md:justify-self-end">{control}</div>
    </div>
  );
}

export function SettingsFieldBlock({
  control,
  description,
  label,
}: {
  control: ReactNode;
  description: string;
  label: string;
}) {
  return (
    <div
      className="grid gap-3 border-t py-3.5 first:border-t-0"
      style={{ borderColor: "var(--color-chalk)" }}
    >
      <div>
        <div className="text-[14px] font-medium text-[var(--color-ink)]">{label}</div>
        <div className="mt-1 text-[12px] leading-5 text-[var(--color-gravel)]">{description}</div>
      </div>
      <div>{control}</div>
    </div>
  );
}
