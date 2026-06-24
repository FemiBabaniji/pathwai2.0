"use client";

import { Suspense } from "react";
import { BFN_SETTINGS_TOKENS } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import SimplifiedCampaignAdminPageContent from "./SimplifiedCampaignAdminPageContent";
import {
  CampaignViewLoading,
  type SimplifiedCampaignAdminPageProps,
} from "./simplified-campaign-admin-page-shared";

export function SimplifiedCampaignAdminPage(props: SimplifiedCampaignAdminPageProps) {
  return (
    <div className="h-full min-h-0" style={BFN_SETTINGS_TOKENS}>
      <main
        className="flex h-full min-h-0 flex-col overflow-hidden"
        style={{
          background: "var(--color-bfn-bg)",
          color: "var(--color-bfn-ink)",
          fontFamily: "var(--font-bfn-sans)",
        }}
      >
        <Suspense fallback={<CampaignViewLoading label="Loading campaigns…" />}>
          <SimplifiedCampaignAdminPageContent {...props} />
        </Suspense>
      </main>
    </div>
  );
}
