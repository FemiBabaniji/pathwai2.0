"use client";

import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

type SurfaceHeadingProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  className?: string;
  eyebrowClassName?: string;
  titleClassName?: string;
  detailClassName?: string;
};

export function SurfaceHeading({
  eyebrow,
  title,
  detail,
  className,
  eyebrowClassName,
  titleClassName,
  detailClassName,
}: SurfaceHeadingProps) {
  return (
    <div className={className ?? "grid gap-1.5"}>
      {eyebrow ? (
        <div className={eyebrowClassName ?? "text-[11px] uppercase tracking-[0.16em] text-zinc-400"}>
          {eyebrow}
        </div>
      ) : null}
      <div className={titleClassName ?? "text-[22px] font-medium tracking-[-0.03em] text-zinc-950"}>
        {title}
      </div>
      {detail ? (
        <div className={detailClassName ?? "max-w-3xl text-sm leading-6 text-zinc-500"}>
          {detail}
        </div>
      ) : null}
    </div>
  );
}

type SurfacePanelProps = {
  eyebrow?: ReactNode;
  title: ReactNode;
  detail?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  headingClassName?: string;
  headingEyebrowClassName?: string;
  headingTitleClassName?: string;
  headingDetailClassName?: string;
};

export function SurfacePanel({
  eyebrow,
  title,
  detail,
  actions,
  children,
  className,
  contentClassName,
  headingClassName,
  headingEyebrowClassName,
  headingTitleClassName,
  headingDetailClassName,
}: SurfacePanelProps) {
  return (
    <section className={className ?? "rounded-[30px] border border-[#e8e3d8] bg-white p-5 shadow-[0_14px_32px_rgba(15,23,42,0.04)]"}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <SurfaceHeading
          eyebrow={eyebrow}
          title={title}
          detail={detail}
          className={headingClassName}
          eyebrowClassName={headingEyebrowClassName}
          titleClassName={headingTitleClassName}
          detailClassName={headingDetailClassName}
        />
        {actions ? <div className="shrink-0">{actions}</div> : null}
      </div>
      <div className={contentClassName ?? "mt-5"}>{children}</div>
    </section>
  );
}

type SurfaceMetricCardProps = {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
  className?: string;
};

export function SurfaceMetricCard({
  icon: Icon,
  label,
  value,
  detail,
  className,
}: SurfaceMetricCardProps) {
  return (
    <div className={className ?? "rounded-[24px] border border-[#ebe6dc] bg-[#fbfaf7] p-4"}>
      <div className="flex items-start justify-between gap-3">
        <div className="text-[11px] uppercase tracking-[0.16em] text-zinc-400">{label}</div>
        <div className="grid size-9 place-items-center rounded-full border border-[#e7e1d5] bg-white">
          <Icon className="size-4 text-zinc-500" />
        </div>
      </div>
      <div className="mt-4 text-[19px] font-medium tracking-[-0.03em] text-zinc-950">{value}</div>
      <div className="mt-1.5 text-sm leading-6 text-zinc-500">{detail}</div>
    </div>
  );
}

type SurfaceEmptyStateProps = {
  title: string;
  detail: string;
  className?: string;
};

export function SurfaceEmptyState({
  title,
  detail,
  className,
}: SurfaceEmptyStateProps) {
  return (
    <div className={className ?? "rounded-[24px] border border-dashed border-[#dbd5c9] bg-[#faf8f3] px-4 py-10 text-center"}>
      <div className="text-sm font-medium text-zinc-900">{title}</div>
      <div className="mt-1 text-sm text-zinc-500">{detail}</div>
    </div>
  );
}

type SurfacePillTabProps = {
  active: boolean;
  label: ReactNode;
  count?: number;
  onClick: () => void;
  className?: string;
  activeClassName?: string;
  inactiveClassName?: string;
  activeCountClassName?: string;
  inactiveCountClassName?: string;
};

export function SurfacePillTab({
  active,
  label,
  count,
  onClick,
  className,
  activeClassName,
  inactiveClassName,
  activeCountClassName,
  inactiveCountClassName,
}: SurfacePillTabProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        className ?? "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm transition",
        active
          ? (activeClassName ?? "bg-zinc-950 text-white")
          : (inactiveClassName ?? "bg-transparent text-zinc-600 hover:bg-[#f4f1ea] hover:text-zinc-950"),
      ].join(" ")}
    >
      <span>{label}</span>
      {typeof count === "number" && count > 0 ? (
        <span
          className={[
            "rounded-full px-2 py-0.5 text-[11px]",
            active
              ? (activeCountClassName ?? "bg-white/14 text-white")
              : (inactiveCountClassName ?? "bg-[#efe9dd] text-zinc-600"),
          ].join(" ")}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}
