"use client";

import type { SettingsTab } from "./settings-page-types";

const SETTINGS_TABS = [
  { key: "program", label: "Program" },
  { key: "automation", label: "Automation" },
  { key: "intake", label: "Airtable intake" },
  { key: "discord", label: "Discord" },
  { key: "mentors", label: "Mentors" },
] as const satisfies readonly { key: SettingsTab; label: string }[];

export function SettingsPageShellLoading({ activeTab }: { activeTab: SettingsTab }) {
  return (
    <div className="px-6 pb-20 pt-7">
      <div className="mx-auto max-w-[760px]">
        <SettingsTabLoading
          label={`Loading ${SETTINGS_TABS.find((tab) => tab.key === activeTab)?.label.toLowerCase() ?? "settings"}…`}
        />
      </div>
    </div>
  );
}

export function SettingsTabLoading({ label }: { label: string }) {
  return (
    <div
      className="rounded-[10px] border px-4 py-3 text-[13px]"
      style={{
        background: "var(--color-bfn-surface)",
        borderColor: "var(--color-bfn-line)",
        color: "var(--color-bfn-ink-3)",
      }}
    >
      {label}
    </div>
  );
}
