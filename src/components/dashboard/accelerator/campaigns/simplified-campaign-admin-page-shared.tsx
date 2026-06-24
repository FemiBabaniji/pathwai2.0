"use client";

import type { CSSProperties } from "react";
import type { FounderCampaignConsoleData } from "@/lib/accelerator/notifications/build-founder-campaign-console-data";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import type { CampaignStudioTransport } from "./campaigns-client";
import type { CampaignWorkspaceUiConfig } from "./campaigns-ui";
import type { CampaignStudioInitialDraft } from "./useCampaignStudioState";

export type SimplifiedCampaignAdminPageProps = {
  campaignsHref?: string | null;
  directoryHref?: string | null;
  initialDraft?: CampaignStudioInitialDraft | null;
  initialStatePromise?: Promise<{
    initialDraft: CampaignStudioInitialDraft | null;
    seed: FounderCampaignConsoleData;
  }>;
  questionnaireAiHighlightColor?: string | null;
  questionnaireTemplates?: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  questionnaireTemplatesPromise?: Promise<readonly AcceleratorQuestionnaireWorkspaceTemplate[]>;
  questionnaireWorkspaceUiConfig?: AcceleratorTenantWorkspaceUiConfig;
  questionnairesHref?: string | null;
  requestsHref?: string | null;
  seed?: FounderCampaignConsoleData;
  tenantSlug?: string;
  transport?: CampaignStudioTransport;
  uiConfig?: CampaignWorkspaceUiConfig;
};

const loadingCardStyle: CSSProperties = {
  background: "var(--color-bfn-surface)",
  borderColor: "var(--color-bfn-line)",
  color: "var(--color-bfn-ink-3)",
};

export function CampaignViewLoading({ label }: { label: string }) {
  return (
    <div className="px-7 py-8">
      <div
        className="mx-auto max-w-[980px] rounded-[12px] border px-4 py-4 text-[13px]"
        style={loadingCardStyle}
      >
        {label}
      </div>
    </div>
  );
}
