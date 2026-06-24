import type { ReactNode } from "react";
import {
  AcceleratorWorkspaceBadge,
  AcceleratorWorkspaceStatusPill,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import {
  readSolutionBuilderStatusLabel,
  readSolutionBuilderStatusTone,
} from "@/lib/accelerator/solutions-builder";
import type {
  SolutionBuilderMetricContract,
  SolutionBuilderReleaseCheck,
  SolutionBuilderRuntimeWidget,
  SolutionBuilderStatus,
  SolutionBuilderUiTone,
} from "@/lib/accelerator/solutions-builder";

export function SolutionBuilderSurface({
  actions = null,
  children,
  description,
  eyebrow,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className="mx-auto w-full max-w-[1180px] px-4 py-5 md:px-6">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="mb-1 text-[11px] font-medium uppercase" style={{ color: "var(--color-bfn-ink-4)" }}>
            {eyebrow}
          </div>
          <h1 className="text-[18px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
            {title}
          </h1>
          <p className="mt-1 max-w-[680px] text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {description}
          </p>
        </div>
        {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {children}
    </section>
  );
}

export function SolutionBuilderPanel({
  children,
  className = "",
  subtitle,
  title,
}: {
  children: ReactNode;
  className?: string;
  subtitle?: string;
  title: string;
}) {
  return (
    <section
      className={`rounded-[8px] border bg-white ${className}`}
      style={{ borderColor: "var(--color-bfn-line)" }}
    >
      <div className="border-b px-4 py-3" style={{ borderColor: "var(--color-bfn-line)" }}>
        <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
          {title}
        </div>
        {subtitle ? (
          <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {subtitle}
          </div>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SolutionBuilderStatus({
  size = "compact",
  status,
}: {
  size?: "compact" | "table";
  status: SolutionBuilderStatus;
}) {
  return (
    <AcceleratorWorkspaceStatusPill size={size} tone={readSolutionBuilderStatusTone(status)}>
      {readSolutionBuilderStatusLabel(status)}
    </AcceleratorWorkspaceStatusPill>
  );
}

export function SolutionBuilderBadge({
  children,
  tone = "default",
}: {
  children: ReactNode;
  tone?: SolutionBuilderUiTone;
}) {
  return <AcceleratorWorkspaceBadge tone={tone}>{children}</AcceleratorWorkspaceBadge>;
}

export function SolutionBuilderKeyValueList({
  rows,
}: {
  rows: readonly {
    label: string;
    meta?: string;
    status?: SolutionBuilderStatus;
    value: string;
  }[];
}) {
  return (
    <div className="divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
      {rows.map((row) => (
        <div key={row.label} className="grid gap-2 px-4 py-3 md:grid-cols-[150px_1fr_auto] md:items-center">
          <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {row.label}
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px]" style={{ color: "var(--color-bfn-ink)" }}>
              {row.value}
            </div>
            {row.meta ? (
              <div className="mt-0.5 truncate text-[11.5px]" style={{ color: "var(--color-bfn-ink-4)" }}>
                {row.meta}
              </div>
            ) : null}
          </div>
          {row.status ? <SolutionBuilderStatus status={row.status} /> : null}
        </div>
      ))}
    </div>
  );
}

export function SolutionBuilderEvidenceList({
  items,
}: {
  items: readonly {
    detail: string;
    id: string;
    label: string;
    status: SolutionBuilderStatus;
  }[];
}) {
  return (
    <div className="divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
      {items.map((item) => (
        <div key={item.id} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_auto] md:items-start">
          <div className="min-w-0">
            <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              {item.label}
            </div>
            <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {item.detail}
            </div>
          </div>
          <SolutionBuilderStatus status={item.status} />
        </div>
      ))}
    </div>
  );
}

export function SolutionBuilderReadinessList({
  items,
}: {
  items: readonly SolutionBuilderReleaseCheck[];
}) {
  return (
    <div className="divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
      {items.map((item) => (
        <div key={item.id} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_auto] md:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                {item.label}
              </span>
              <SolutionBuilderBadge tone={item.required ? "accent" : "default"}>
                {item.required ? "Required" : "Optional"}
              </SolutionBuilderBadge>
            </div>
            <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              {item.detail}
            </div>
          </div>
          <SolutionBuilderStatus status={item.status} />
        </div>
      ))}
    </div>
  );
}

export function SolutionBuilderMetricStrip({
  items,
}: {
  items: readonly (SolutionBuilderMetricContract | SolutionBuilderRuntimeWidget)[];
}) {
  return (
    <div className="divide-y" style={{ borderColor: "var(--color-bfn-line)" }}>
      {items.map((item) => (
        <div key={item.id} className="grid gap-3 px-4 py-3 md:grid-cols-[1fr_auto_auto] md:items-center">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              {"title" in item ? item.title : item.label}
            </div>
            <div className="mt-0.5 truncate">
              <SolutionBuilderMono>{item.source}</SolutionBuilderMono>
            </div>
          </div>
          <div className="text-right font-mono text-[13px] tabular-nums" style={{ color: "var(--color-bfn-ink)" }}>
            {"threshold" in item ? `${item.comparator} ${item.threshold}` : item.value}
          </div>
          <SolutionBuilderStatus status={item.status} />
        </div>
      ))}
    </div>
  );
}

export function SolutionBuilderMono({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
      {children}
    </span>
  );
}

export function SolutionBuilderInitials({ value }: { value: string }) {
  return (
    <span
      className="inline-grid h-6 w-6 shrink-0 place-items-center rounded-[6px] text-[10.5px] font-semibold"
      style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
    >
      {value}
    </span>
  );
}
