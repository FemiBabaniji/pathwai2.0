"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import type { SettingsDrawerView } from "./settings-ui-shared";

export function SettingsStatusStrip({
  actionLabel,
  onAction,
  tone = "warn",
  value,
}: {
  actionLabel?: string;
  onAction?: () => void;
  tone?: "quiet" | "warn";
  value: string;
}) {
  const background = tone === "warn" ? "var(--color-bfn-warn-soft)" : "var(--color-bfn-surface-alt)";
  const borderColor = tone === "warn" ? "rgba(176,115,0,0.18)" : "var(--color-bfn-line)";
  const color = tone === "warn" ? "#6E4900" : "var(--color-bfn-ink-2)";
  const dotColor = tone === "warn" ? "var(--color-bfn-warn)" : "var(--color-bfn-ok)";

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-[8px] border px-3 py-2.5 text-[12.5px]" style={{ background, borderColor, color }}>
      <div className="flex items-center gap-2.5">
        <span className="inline-block h-[5px] w-[5px] rounded-full" style={{ background: dotColor }} />
        <span>{value}</span>
      </div>
      {actionLabel && onAction ? <button type="button" onClick={onAction} className="text-[12.5px] font-medium">{actionLabel}</button> : null}
    </div>
  );
}

export function SettingsInlineMessage({
  children,
  tone,
}: {
  children: ReactNode;
  tone: "error" | "success";
}) {
  return (
    <div className="rounded-[8px] border px-3 py-2.5 text-[12.5px]" style={{ background: tone === "success" ? "var(--color-bfn-ok-soft)" : "var(--color-bfn-warn-soft)", borderColor: tone === "success" ? "rgba(31,122,77,0.18)" : "rgba(176,115,0,0.18)", color: "var(--color-bfn-ink-2)" }}>
      {children}
    </div>
  );
}

export function SettingsSaveBar({
  count,
  onReset,
  onSave,
  saving,
  visible,
}: {
  count: number;
  onReset: () => void;
  onSave: () => void;
  saving: boolean;
  visible: boolean;
}) {
  return (
    <div className="fixed left-1/2 z-40 flex items-center gap-4 rounded-[10px] px-4 py-2 transition" style={{ background: "var(--color-bfn-ink)", bottom: 24, boxShadow: "0 8px 24px rgba(0,0,0,0.18), 0 2px 6px rgba(0,0,0,0.12)", color: "#FFFFFF", opacity: visible ? 1 : 0, pointerEvents: visible ? "auto" : "none", transform: visible ? "translate(-50%, 0)" : "translate(-50%, 100px)" }}>
      <span className="text-[13px]" style={{ color: "rgba(255,255,255,0.78)" }}><b style={{ color: "#FFFFFF", fontWeight: 500 }}>{count}</b> unsaved change{count === 1 ? "" : "s"}</span>
      <div className="flex gap-1">
        <button type="button" onClick={onReset} className="h-7 rounded-[6px] border px-2.5 text-[12.5px]" style={{ borderColor: "rgba(255,255,255,0.18)" }}>Reset</button>
        <button type="button" onClick={onSave} disabled={saving} className="h-7 rounded-[6px] bg-white px-3 text-[12.5px] font-medium" style={{ color: "var(--color-bfn-ink)", opacity: saving ? 0.72 : 1 }}>{saving ? "Saving..." : "Save"}</button>
      </div>
    </div>
  );
}

export function SettingsDetailDrawer({
  onClose,
  view,
}: {
  onClose: () => void;
  view: SettingsDrawerView | null;
}) {
  useEffect(() => {
    if (!view) return undefined;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, view]);

  if (!view) {
    return null;
  }

  return (
    <>
      <button type="button" aria-label="Close details" onClick={onClose} className="fixed inset-0 z-40" style={{ background: "rgba(20, 20, 18, 0.32)", backdropFilter: "blur(2px)" }} />
      <aside className="fixed inset-y-0 right-0 z-50 flex w-[min(820px,88vw)] flex-col border-l" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line-2)", boxShadow: "-16px 0 40px rgba(0,0,0,0.06)" }}>
        <div className="flex items-center justify-between border-b px-5 py-3.5" style={{ borderColor: "var(--color-bfn-line)" }}>
          <div className="flex items-center gap-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            <button type="button" onClick={onClose} className="grid h-[26px] w-[26px] place-items-center rounded-md"><X size={15} /></button>
            <span>{view.section}</span>
            <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
            <span className="font-medium" style={{ color: "var(--color-bfn-ink)" }}>{view.title}</span>
          </div>
          {view.toolsRight ? <div className="flex items-center gap-2">{view.toolsRight}</div> : null}
        </div>
        {view.source ? <div className="border-b px-5 py-2.5 text-[12px]" style={{ background: "var(--color-bfn-surface-alt)", borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-2)" }}>{view.source}</div> : null}
        {view.tools ? <div className="border-b px-5 py-2.5" style={{ borderColor: "var(--color-bfn-line)" }}>{view.tools}</div> : null}
        <div className="min-h-0 flex-1 overflow-auto bg-white">{view.body}</div>
        {view.footer ? <div className="border-t px-5 py-3 text-[12px]" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink-3)" }}>{view.footer}</div> : null}
      </aside>
    </>
  );
}
