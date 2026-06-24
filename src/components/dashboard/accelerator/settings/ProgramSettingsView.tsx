"use client";

import {
  ACCELERATOR_ADMIN_COHORT_OPTIONS,
  type AcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings-shared";
import { DEFAULT_ACCELERATOR_AI_HIGHLIGHT } from "@/lib/accelerator/ai-highlight";
import {
  SettingsGroup,
  SettingsPageIntro,
  SettingsRow,
  SettingsSegmentedControl,
  SettingsSelect,
  SettingsSlider,
  SettingsTextInput,
  SettingsToggle,
  SettingsUtilityButton,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { RequirementKey } from "./settings-page-types";

const REQUIREMENT_OPTIONS = [
  { label: "Optional", value: "optional" },
  { label: "Required", value: "required" },
] as const;

export default function ProgramSettingsView({
  defaultAiHighlightColor = null,
  settings,
  updateSettings,
}: {
  defaultAiHighlightColor?: string | null;
  settings: AcceleratorAdminSettings;
  updateSettings: (updater: (current: AcceleratorAdminSettings) => AcceleratorAdminSettings) => void;
}) {
  return (
    <>
      <SettingsPageIntro title="Program" subtitle="Set what founders need to be matchable." />
      <SettingsGroup title="Requirements" subtitle="What founders must complete before they become matchable.">
        {([
          ["founderIdentity", "Founder identity"],
          ["founderSnapshot", "Founder snapshot"],
          ["ventureSummary", "Venture summary"],
          ["documents", "Documents"],
          ["links", "Links"],
          ["tractionMetrics", "Traction metrics"],
        ] as const).map(([key, label]) => (
          <SettingsRow
            key={key}
            label={label}
            control={(
              <SettingsSegmentedControl
                value={settings.profileRequirements[key]}
                options={REQUIREMENT_OPTIONS}
                onChange={(value) => updateSettings((current) => ({
                  ...current,
                  profileRequirements: { ...current.profileRequirements, [key]: value as AcceleratorAdminSettings["profileRequirements"][RequirementKey] },
                }))}
              />
            )}
          />
        ))}
      </SettingsGroup>

      <SettingsGroup title="Readiness">
        <SettingsRow label="Minimum readiness score" description="Founders below this threshold stay unmatched." control={<SettingsSlider min={50} max={100} value={settings.completionThreshold} onChange={(value) => updateSettings((current) => ({ ...current, completionThreshold: value }))} />} />
        <SettingsRow label="Prompt sparse profiles" description="Nudge founders when required profile areas are still low signal." control={<SettingsToggle checked={settings.promptSparseProfiles} onChange={(checked) => updateSettings((current) => ({ ...current, promptSparseProfiles: checked }))} />} />
      </SettingsGroup>

      <SettingsGroup title="Defaults">
        <SettingsRow label="Program name" description="Used across the portal and operator surfaces." control={<SettingsTextInput value={settings.programName} onChange={(value) => updateSettings((current) => ({ ...current, programName: value }))} placeholder="Program name" />} />
        <SettingsRow
          label="Cohort term"
          description="The active term used for founder-facing language and exports."
          control={(
            <SettingsSelect value={settings.cohortLabel} onChange={(value) => updateSettings((current) => ({ ...current, cohortLabel: value }))}>
              {ACCELERATOR_ADMIN_COHORT_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </SettingsSelect>
          )}
        />
      </SettingsGroup>

      <SettingsGroup title="Matching">
        <SettingsRow label="Matching signals" description="Allow mentor suggestions to be generated from profile data." control={<SettingsToggle checked={settings.matchingEnabled} onChange={(checked) => updateSettings((current) => ({ ...current, matchingEnabled: checked }))} />} />
        <SettingsRow
          label="AI highlight colour"
          description="Used on AI search, assistant, and drafting highlights. Clear the picker to fall back to the tenant default."
          control={(
            <div className="flex items-center gap-2">
              <input type="color" value={settings.branding.aiHighlightColor ?? defaultAiHighlightColor ?? DEFAULT_ACCELERATOR_AI_HIGHLIGHT} onChange={(event) => updateSettings((current) => ({ ...current, branding: { ...current.branding, aiHighlightColor: event.target.value } }))} className="h-8 w-10 cursor-pointer rounded-md border bg-white p-0.5" aria-label="Pick AI highlight colour" style={{ borderColor: "var(--color-bfn-line-2)" }} />
              <SettingsUtilityButton onClick={() => updateSettings((current) => ({ ...current, branding: { ...current.branding, aiHighlightColor: null } }))}>Clear override</SettingsUtilityButton>
            </div>
          )}
        />
      </SettingsGroup>
    </>
  );
}
