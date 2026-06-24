"use client";

import type { ReactNode } from "react";
import { ChevronLeft, Sparkles } from "lucide-react";
import type { PortalHeaderActionKey } from "@/lib/portal-system/types";

type PortalWorkspaceHeaderProps = {
  tenantLabel: string;
  tenantContextLabel: string;
  subjectLabel: string;
  actions: readonly PortalHeaderActionKey[];
  requestCount?: number | null;
  onAction?: (action: PortalHeaderActionKey) => void;
  leadingSupplement?: ReactNode;
  trailingSupplement?: ReactNode;
  onBack?: (() => void) | null;
  backLabel?: string;
};

function renderActionLabel(action: PortalHeaderActionKey, requestCount?: number | null) {
  switch (action) {
    case "assistant":
      return (
        <>
          <Sparkles className="h-[14px] w-[14px]" strokeWidth={1.6} />
          Ask AI
        </>
      );
    case "share":
      return "Share";
    case "messages":
      return "Messages";
    case "requests":
      return (
        <>
          Action items
          <span
            className="ml-1 inline-flex h-[14px] items-center rounded-full px-[5px] text-[10.5px] font-medium"
            style={{ background: "var(--color-bfn-ink)", color: "#fff" }}
          >
            {requestCount ?? 0}
          </span>
        </>
      );
    default:
      return action;
  }
}

export function PortalWorkspaceHeader(props: PortalWorkspaceHeaderProps) {
  return (
    <div
      className="sticky top-0 z-20 border-b px-4 py-3 md:px-7"
      style={{
        borderColor: "var(--color-bfn-line)",
        background: "rgba(251,251,250,0.96)",
        backdropFilter: "blur(12px)",
      }}
    >
      <div className="mx-auto flex max-w-[1480px] flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-2 md:flex-row md:items-center md:gap-4">
          {props.onBack ? (
            <button
              type="button"
              onClick={props.onBack}
              className="inline-flex w-fit items-center gap-1 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition hover:bg-[var(--color-bfn-surface-alt)]"
              style={{
                borderColor: "var(--color-bfn-line)",
                background: "var(--color-bfn-surface)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              <ChevronLeft className="h-[14px] w-[14px]" strokeWidth={1.8} />
              {props.backLabel ?? "Back"}
            </button>
          ) : null}
          <div
            className="inline-flex w-fit items-center gap-2 rounded-[8px] border px-3 py-1.5"
            style={{
              borderColor: "var(--color-bfn-line)",
              background: "var(--color-bfn-surface)",
              color: "var(--color-bfn-ink-2)",
              fontSize: 12,
              lineHeight: 1.45,
            }}
          >
            <span style={{ color: "var(--color-bfn-ink)", fontWeight: 550 }}>{props.tenantLabel}</span>
            <span style={{ width: 1, height: 12, background: "var(--color-bfn-line-2)" }} />
            <span>{props.tenantContextLabel}</span>
          </div>
          <div className="flex min-w-0 items-center gap-2" style={{ color: "var(--color-bfn-ink-3)", fontSize: 13 }}>
            <span>{props.leadingSupplement ?? "Clients"}</span>
            <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
            <span style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>{props.subjectLabel}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {props.trailingSupplement}
          {props.actions.map((action) => (
            <button
              key={action}
              type="button"
              onClick={() => props.onAction?.(action)}
              className="inline-flex min-h-[30px] items-center gap-[6px] rounded-[6px] border px-3 text-[13px] font-[450]"
              style={{
                borderColor: action === "assistant" ? "rgba(91,63,204,0.18)" : action === "messages" ? "transparent" : "var(--color-bfn-line-2)",
                background: action === "assistant" ? "var(--color-bfn-accent-soft)" : action === "messages" ? "transparent" : "var(--color-bfn-surface)",
                color: action === "assistant" ? "var(--color-bfn-accent)" : "var(--color-bfn-ink-2)",
                boxShadow: action === "messages" ? "none" : "0 1px 0 rgba(27,27,24,0.02)",
              }}
            >
              {renderActionLabel(action, props.requestCount)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
