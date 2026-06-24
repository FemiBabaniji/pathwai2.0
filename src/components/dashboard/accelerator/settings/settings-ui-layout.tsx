"use client";

import type { ReactNode } from "react";
import { AcceleratorMobileNavigationTrigger } from "@/components/dashboard/accelerator/sidebar/AcceleratorMobileNavigationTrigger";
import { useAcceleratorWorkspaceNavigation } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceNavigationContext";
import { SettingsUtilityAnchor, SettingsUtilityButton } from "./settings-ui-actions";

export function SettingsUtilityBar({
  directoryHref,
  gatedFieldsHref = null,
  onExport,
  onOpenNavigation,
  showNavigationTrigger: showNavigationTriggerProp,
  teamHref = null,
}: {
  directoryHref: string | null;
  gatedFieldsHref?: string | null;
  onExport: () => void;
  onOpenNavigation?: () => void;
  showNavigationTrigger?: boolean;
  teamHref?: string | null;
}) {
  const navigation = useAcceleratorWorkspaceNavigation();
  const showNavigationTrigger = showNavigationTriggerProp ?? navigation?.showNavigationTrigger ?? false;
  const resolvedOpenNavigation = onOpenNavigation ?? navigation?.onOpenNavigation;

  return (
    <div className="sticky top-0 z-30 flex items-center justify-between border-b px-6 py-3" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)" }}>
      <div className="flex items-center gap-3">
        {showNavigationTrigger && resolvedOpenNavigation ? <AcceleratorMobileNavigationTrigger onClick={resolvedOpenNavigation} /> : null}
        <div className="flex items-center gap-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <span>Workspace</span>
          <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
          <span className="font-medium" style={{ color: "var(--color-bfn-ink)" }}>Settings</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {directoryHref ? <SettingsUtilityAnchor href={directoryHref}>Open directory</SettingsUtilityAnchor> : null}
        {teamHref ? <SettingsUtilityAnchor href={teamHref}>Team access</SettingsUtilityAnchor> : null}
        {gatedFieldsHref ? <SettingsUtilityAnchor href={gatedFieldsHref}>Gated fields</SettingsUtilityAnchor> : null}
        <SettingsUtilityButton onClick={onExport}>Export</SettingsUtilityButton>
      </div>
    </div>
  );
}

export function SettingsTabRail({
  activeTab,
  onTabChange,
  tabs,
}: {
  activeTab: string;
  onTabChange: (tab: string) => void;
  tabs: readonly { badge?: "dot"; key: string; label: string }[];
}) {
  return (
    <div className="sticky top-[53px] z-20 border-b px-6" style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line)" }}>
      <nav className="flex flex-wrap gap-1 pt-2">
        {tabs.map((tab) => {
          const active = tab.key === activeTab;
          return (
            <button key={tab.key} type="button" onClick={() => onTabChange(tab.key)} className="inline-flex items-center gap-2 border-b-[1.5px] px-3 py-2 text-[13px] transition" style={{ borderBottomColor: active ? "var(--color-bfn-ink)" : "transparent", color: active ? "var(--color-bfn-ink)" : "var(--color-bfn-ink-3)", fontWeight: active ? 500 : 450 }}>
              {tab.label}
              {tab.badge === "dot" ? <span className="inline-block h-[5px] w-[5px] rounded-full" style={{ background: "var(--color-bfn-warn)" }} /> : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

export function SettingsPageIntro({
  subtitle,
  title,
}: {
  subtitle: string;
  title: string;
}) {
  return (
    <div className="mb-7">
      <h1 className="text-[18px] font-medium tracking-[-0.015em]" style={{ color: "var(--color-bfn-ink)" }}>{title}</h1>
      <p className="mt-1 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>{subtitle}</p>
    </div>
  );
}

export function SettingsGroup({
  children,
  subtitle,
  title,
}: {
  children: ReactNode;
  subtitle?: string;
  title: string;
}) {
  return (
    <section className="mb-8">
      <div className="mb-3">
        <div className="text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>{title}</div>
        {subtitle ? <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{subtitle}</div> : null}
      </div>
      <div>{children}</div>
    </section>
  );
}

export function SettingsRow({
  control,
  description,
  label,
}: {
  control: ReactNode;
  description?: string;
  label: string;
}) {
  return (
    <div className="flex min-h-[44px] flex-col justify-between gap-3 border-b py-3 last:border-b-0 md:flex-row md:items-center md:gap-4" style={{ borderColor: "var(--color-bfn-line)" }}>
      <div className="min-w-0">
        <div className="text-[13px]" style={{ color: "var(--color-bfn-ink)" }}>{label}</div>
        {description ? <div className="mt-0.5 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>{description}</div> : null}
      </div>
      <div className="shrink-0 md:max-w-[360px] md:justify-self-end">{control}</div>
    </div>
  );
}
