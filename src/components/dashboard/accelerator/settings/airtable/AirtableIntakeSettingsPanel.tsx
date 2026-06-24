"use client";

import type { AcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import {
  type SettingsDrawerView,
  SettingsBadge,
  SettingsGroup,
  SettingsPageIntro,
  SettingsRow,
  SettingsSegmentedControl,
  SettingsStatusStrip,
  SettingsToggle,
  SettingsUtilityLink,
} from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { AcceleratorAdminFounderRow } from "../settings-page-types";
import {
  openAirtableFieldMappingDrawer,
  openAirtableReviewDrawer,
  openAirtableSyncDrawer,
} from "./airtable-settings-drawers";

type Props = {
  founders: readonly AcceleratorAdminFounderRow[];
  intakeReviewBusyPortalId: string | null;
  intakeReviews: readonly AcceleratorPortalIntakeReviewRecord[];
  onOpenDrawer?: (view: SettingsDrawerView) => void;
  onUpdateIntakeReview: (args: {
    action: "approved" | "needs_changes" | "rejected" | "reopen";
    note?: string | null;
    portalId: string;
  }) => Promise<void>;
  onUpdateSettings: (updater: (current: AcceleratorAdminSettings) => AcceleratorAdminSettings) => void;
  operatorCanControlReviewDecisions?: boolean;
  rolloutHref?: string | null;
  settings: AcceleratorAdminSettings;
  summary: AcceleratorAirtableSettingsSummary | null;
};

export default function AirtableIntakeSettingsPanel({
  founders,
  intakeReviewBusyPortalId,
  intakeReviews,
  onOpenDrawer,
  onUpdateIntakeReview,
  onUpdateSettings,
  operatorCanControlReviewDecisions = false,
  rolloutHref = null,
  settings,
  summary,
}: Props) {
  const recordsNeedingAttention = summary?.operations.recordsNeedingAttention ?? 0;
  const founderByPortalId = new Map(founders.map((founder) => [founder.portalId, founder] as const));
  const brandName = summary?.brandName ?? "this workspace";

  return (
    <>
      <SettingsPageIntro
        title="Airtable intake"
        subtitle={`How accepted records flow from Airtable into ${brandName}.`}
      />

      <SettingsGroup title="Intake policy">
        <SettingsRow
          label="Acceptance source"
          description="Admissions decisions stay in Airtable. CoArray does not ask the admin to accept the same founder twice."
          control={<SettingsBadge tone="success" value="Airtable" />}
        />
        <SettingsRow
          label="Publish policy"
          description="Choose whether accepted records wait for review before they become directory-ready."
          control={(
            <SettingsSegmentedControl
              value={settings.reviewBeforePublish ? "review" : "auto"}
              options={[
                { label: "Manual review", value: "review" },
                { label: "Auto-publish", value: "auto" },
              ]}
              onChange={(value) => onUpdateSettings((current) => ({
                ...current,
                reviewBeforePublish: value === "review",
              }))}
            />
          )}
        />
        <SettingsRow
          label="Allow public founder profiles"
          description="Let founders expose a public-facing profile once they clear the publish policy."
          control={(
            <SettingsToggle
              checked={settings.allowPublicProfiles}
              onChange={(checked) => onUpdateSettings((current) => ({
                ...current,
                allowPublicProfiles: checked,
              }))}
            />
          )}
        />
        <SettingsRow
          label="Directory visible to operators"
          description="Keep synced cohort records visible in operator-facing discovery surfaces."
          control={(
            <SettingsToggle
              checked={settings.directoryVisibility}
              onChange={(checked) => onUpdateSettings((current) => ({
                ...current,
                directoryVisibility: checked,
              }))}
            />
          )}
        />
      </SettingsGroup>

      {recordsNeedingAttention > 0 ? (
        <SettingsStatusStrip
          value={`${recordsNeedingAttention} record${recordsNeedingAttention === 1 ? "" : "s"} need attention`}
          actionLabel="Review"
          onAction={() => openAirtableReviewDrawer({
            founderByPortalId,
            intakeReviewBusyPortalId,
            intakeReviews,
            onOpenDrawer,
            onUpdateIntakeReview,
            operatorCanControlReviewDecisions,
            summary,
          })}
        />
      ) : null}

      <div className="flex flex-wrap gap-5 pt-1">
        <SettingsUtilityLink onClick={() => openAirtableFieldMappingDrawer({ onOpenDrawer, summary, title: "Field mappings" })}>
          View mapping details
        </SettingsUtilityLink>
        <SettingsUtilityLink onClick={() => openAirtableSyncDrawer({ onOpenDrawer, summary })}>
          View sync details
        </SettingsUtilityLink>
        <SettingsUtilityLink
          onClick={() => openAirtableReviewDrawer({
            founderByPortalId,
            intakeReviewBusyPortalId,
            intakeReviews,
            onOpenDrawer,
            onUpdateIntakeReview,
            operatorCanControlReviewDecisions,
            summary,
          })}
        >
          Review publish queue
        </SettingsUtilityLink>
        {rolloutHref ? (
          <a href={rolloutHref}>
            <SettingsUtilityLink>Open rollout log</SettingsUtilityLink>
          </a>
        ) : null}
      </div>
    </>
  );
}
