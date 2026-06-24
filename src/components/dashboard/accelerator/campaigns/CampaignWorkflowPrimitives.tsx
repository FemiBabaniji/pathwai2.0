"use client";

import type { LucideIcon } from "lucide-react";
import {
  SettingsBadge,
  SettingsUtilityAnchor,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import { buildCompanyMark } from "./campaign-workflow-definitions";
import type { PortalListItem } from "./campaign-workflow-types";

export function WorkflowNodeIcon({
  icon: Icon,
  tone = "default",
}: {
  icon: LucideIcon;
  tone?: "default" | "magic";
}) {
  return (
    <span
      className="grid h-6 w-6 place-items-center rounded-[6px]"
      style={{
        background: tone === "magic" ? "rgba(91,63,204,0.10)" : "var(--color-bfn-surface-alt)",
        color: tone === "magic" ? "#5B3FCC" : "var(--color-bfn-ink-2)",
      }}
    >
      <Icon size={13} strokeWidth={1.7} />
    </span>
  );
}

export function SmallWorkflowNode({
  icon: Icon,
  label,
  tone = "default",
  value,
}: {
  icon: LucideIcon;
  label: string;
  tone?: "default" | "magic";
  value: string;
}) {
  return (
    <div
      className="relative w-full max-w-[180px] rounded-[8px] border px-2.5 py-2 pl-7 text-left"
      style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line-2)" }}
    >
      <span
        className="absolute left-2 top-1/2 grid h-4 w-4 -translate-y-1/2 place-items-center rounded-[5px]"
        style={{
          background: tone === "magic" ? "rgba(91,63,204,0.10)" : "var(--color-bfn-surface-alt)",
          color: tone === "magic" ? "#5B3FCC" : "var(--color-bfn-ink-2)",
        }}
      >
        <Icon size={9} strokeWidth={1.7} />
      </span>
      <div className="text-[10.5px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
        {label}
      </div>
      <div className="truncate text-[11.5px] font-[450]" style={{ color: "var(--color-bfn-ink)" }}>
        {value}
      </div>
    </div>
  );
}

export function FounderList({
  directoryHref,
  interactive = false,
  items,
  onToggle,
  selectedPortalSet,
}: {
  directoryHref: string | null;
  interactive?: boolean;
  items: readonly PortalListItem[];
  onToggle?: (portalId: string) => void;
  selectedPortalSet?: ReadonlySet<string>;
}) {
  return (
    <div className="grid gap-3">
      {directoryHref ? (
        <div className="flex justify-start">
          <SettingsUtilityAnchor href={directoryHref}>Open directory</SettingsUtilityAnchor>
        </div>
      ) : null}
      <div className="overflow-hidden rounded-[10px] border" style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}>
        {items.length === 0 ? (
          <div className="px-4 py-4 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            No founders match the current search.
          </div>
        ) : items.map((item) => {
          const checked = selectedPortalSet?.has(item.portalId) ?? false;
          const rowBody = (
            <>
              <div className="flex items-start gap-3">
                <span
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
                  style={{ background: "var(--color-bfn-ink)" }}
                >
                  {buildCompanyMark(item.startupName)}
                </span>
                <span className="grid min-w-0 gap-1">
                  <span className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{item.startupName}</span>
                  <span className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{item.founderName ?? item.portalSlug}</span>
                  <span className="truncate text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{item.founderEmail ?? item.portalSlug}</span>
                </span>
              </div>
              <div className="md:justify-self-end">
                <SettingsBadge tone={interactive ? (checked ? "success" : "neutral") : "neutral"} value={interactive ? (checked ? "Selected" : "Select") : "Preview"} />
              </div>
            </>
          );

          if (!interactive || !onToggle) {
            return (
              <div
                key={item.portalId}
                className="grid gap-3 border-t px-4 py-3 first:border-t-0 md:grid-cols-[minmax(0,1fr)_88px] md:items-center"
                style={{ borderColor: "var(--color-bfn-line)" }}
              >
                {rowBody}
              </div>
            );
          }

          return (
            <button
              key={item.portalId}
              type="button"
              onClick={() => onToggle(item.portalId)}
              className="grid w-full gap-3 border-t px-4 py-3 text-left first:border-t-0 md:grid-cols-[minmax(0,1fr)_88px] md:items-center"
              style={{ borderColor: "var(--color-bfn-line)" }}
            >
              {rowBody}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CanvasNode({
  icon: Icon,
  label,
  onClick,
  selected,
  statLeft,
  statRight,
  tone = "default",
  value,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  selected: boolean;
  statLeft: { label: string; value: string };
  statRight?: { label: string; value: string };
  tone?: "default" | "magic";
  value: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative w-full max-w-[320px] rounded-[8px] border px-4 py-3.5 pl-12 text-left transition"
      style={{
        background: "var(--color-bfn-surface)",
        borderColor: selected ? "var(--color-bfn-ink)" : "var(--color-bfn-line-2)",
        boxShadow: selected ? "0 0 0 3px rgba(27,27,24,0.06), 0 1px 2px rgba(27,27,24,0.04)" : "0 1px 2px rgba(27,27,24,0.04)",
      }}
    >
      <span className="absolute left-3 top-3 inline-block h-2 w-2 rounded-full" style={{ background: "var(--color-bfn-ok)" }} />
      <span className="absolute left-3 top-[14px]">
        <WorkflowNodeIcon icon={Icon} tone={tone} />
      </span>
      <div className="text-[10.5px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>{label}</div>
      <div className="text-[13.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{value}</div>
      <div className="mt-3 grid border-t pt-2.5" style={{ borderColor: "var(--color-bfn-line)", gridTemplateColumns: statRight ? "1fr 1fr" : "1fr" }}>
        <NodeStat {...statLeft} />
        {statRight ? <NodeStat {...statRight} /> : null}
      </div>
    </button>
  );
}

function NodeStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10.5px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>{label}</div>
      <div className="mt-0.5 text-[13px]" style={{ color: "var(--color-bfn-ink)", fontVariantNumeric: "tabular-nums" }}>{value}</div>
    </div>
  );
}
