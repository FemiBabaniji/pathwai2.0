"use client";

import { motion } from "framer-motion";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export const PORTAL_SIDEBAR_TRANSITION = {
  duration: 0.2,
  ease: "easeOut",
} as const;

export function PortalSidebarLayer(props: {
  children: ReactNode;
  maxWidth?: string;
  onDismiss: () => void;
  open: boolean;
  overlayClassName?: string;
  panelClassName?: string;
  surfaceClassName?: string;
  zIndex?: number;
}) {
  if (!props.open) {
    return null;
  }

  return (
    <motion.div
      className={cn(
        "fixed inset-0 bg-[rgba(12,11,10,0.22)] backdrop-blur-[2px]",
        props.overlayClassName,
      )}
      style={{ zIndex: props.zIndex ?? 60 }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={PORTAL_SIDEBAR_TRANSITION}
      onClick={props.onDismiss}
    >
      <motion.aside
        className={cn(
          "ml-auto flex h-full w-full flex-col overflow-hidden border-l border-[#E7E7E8] bg-[#FBFBFA] shadow-[0_18px_48px_rgba(17,18,21,0.12)]",
          props.panelClassName,
        )}
        style={{ maxWidth: props.maxWidth ?? "400px" }}
        initial={{ x: 28 }}
        animate={{ x: 0 }}
        exit={{ x: 28 }}
        transition={PORTAL_SIDEBAR_TRANSITION}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={cn("min-h-0 flex-1 overflow-hidden", props.surfaceClassName)}>
          {props.children}
        </div>
      </motion.aside>
    </motion.div>
  );
}

export function PortalSidebarHeader(props: {
  actions?: ReactNode;
  className?: string;
  description?: ReactNode;
  eyebrow?: ReactNode;
  leading?: ReactNode;
  title: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-3 border-b border-[var(--color-bfn-line)] bg-[var(--color-bfn-bg)] px-[18px] pb-3 pt-[14px]",
        props.className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2">
        {props.leading ? (
          <div className="mt-1 shrink-0">
            {props.leading}
          </div>
        ) : null}
        <div className="min-w-0">
          {props.eyebrow ? (
            <div className="mb-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[var(--color-bfn-ink-3)]">
              {props.eyebrow}
            </div>
          ) : null}
          <h2 className="m-0 text-[18px] font-medium tracking-[-0.014em] text-[var(--color-bfn-ink)]">
            {props.title}
          </h2>
          {props.description ? (
            <p className="m-0 mt-1 text-[12.5px] leading-[1.55] text-[var(--color-bfn-ink-3)]">
              {props.description}
            </p>
          ) : null}
        </div>
      </div>

      {props.actions ? (
        <div className="flex shrink-0 items-center gap-1">
          {props.actions}
        </div>
      ) : null}
    </div>
  );
}

export function PortalSidebarStatusBar(props: {
  children: ReactNode;
  className?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 border-b border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface-alt)] px-[18px] py-[10px] text-[12px] text-[var(--color-bfn-ink-2)]",
        props.className,
      )}
    >
      {props.leading ? props.leading : null}
      <div className="min-w-0 flex-1">
        {props.children}
      </div>
      {props.trailing ? (
        <div className="shrink-0">
          {props.trailing}
        </div>
      ) : null}
    </div>
  );
}

export function PortalSidebarBody(props: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-h-0 flex-1 overflow-y-auto px-[18px] pb-4 pt-[18px]", props.className)}>
      {props.children}
    </div>
  );
}

export function PortalSidebarFooter(props: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "shrink-0 border-t border-[var(--color-bfn-line)] bg-[var(--color-bfn-bg)] px-[18px] py-4",
        props.className,
      )}
    >
      {props.children}
    </div>
  );
}

export function PortalSidebarIconButton({
  className,
  children,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "grid h-7 w-7 place-items-center rounded-full border border-[var(--color-bfn-line-2)] text-[var(--color-bfn-ink-3)] transition hover:bg-[var(--color-bfn-surface-hover)] hover:text-[var(--color-bfn-ink)]",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
