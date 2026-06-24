import type { AcceleratorPortalIntakeReviewRecord } from "@/lib/accelerator/intake-review";
import type { AcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import type { SettingsDrawerView } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import type { AcceleratorAdminFounderRow } from "../settings-page-types";

export type OpenAirtableDrawer = (view: SettingsDrawerView) => void;

export type AirtableDrawerArgs = {
  founderByPortalId: Map<string, AcceleratorAdminFounderRow>;
  intakeReviewBusyPortalId: string | null;
  intakeReviews: readonly AcceleratorPortalIntakeReviewRecord[];
  onOpenDrawer?: OpenAirtableDrawer;
  onUpdateIntakeReview: (args: {
    action: "approved" | "needs_changes" | "rejected" | "reopen";
    note?: string | null;
    portalId: string;
  }) => Promise<void>;
  operatorCanControlReviewDecisions: boolean;
  summary: AcceleratorAirtableSettingsSummary | null;
};

export function formatLastSeen(value: string | null) {
  if (!value) {
    return "No successful sync recorded yet";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString("en-CA", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function readMetadataStartupName(metadata: Record<string, unknown>) {
  return typeof metadata.startupName === "string" && metadata.startupName.trim().length > 0
    ? metadata.startupName
    : null;
}
