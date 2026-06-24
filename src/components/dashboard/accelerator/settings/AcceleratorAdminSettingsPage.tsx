"use client";

import { Suspense, useState } from "react";
import {
  BFN_SETTINGS_TOKENS,
  SettingsTabRail,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import AcceleratorAdminSettingsPageContent from "./AcceleratorAdminSettingsPageContent";
import { SettingsPageShellLoading } from "./settings-page-loading";
import type { SettingsPageProps, SettingsTab } from "./settings-page-types";

const SETTINGS_TABS = [
  { key: "program", label: "Program" },
  { key: "automation", label: "Automation" },
  { key: "intake", label: "Airtable intake" },
  { key: "discord", label: "Discord", badge: "dot" as const },
  { key: "mentors", label: "Mentors" },
] as const;

export type { AcceleratorAdminFounderRow } from "./settings-page-types";

export function AcceleratorAdminSettingsPage(props: SettingsPageProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>("program");

  return (
    <div style={BFN_SETTINGS_TOKENS}>
      <main
        className="min-h-screen"
        style={{
          background: "var(--color-bfn-bg)",
          color: "var(--color-bfn-ink)",
          fontFamily: "var(--font-bfn-sans)",
        }}
      >
        <SettingsTabRail
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as SettingsTab)}
          tabs={SETTINGS_TABS}
        />
        <Suspense fallback={<SettingsPageShellLoading activeTab={activeTab} />}>
          <AcceleratorAdminSettingsPageContent activeTab={activeTab} {...props} />
        </Suspense>
      </main>
    </div>
  );
}
