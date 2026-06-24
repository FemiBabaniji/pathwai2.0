import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { QuestionnaireDistributionAutomation } from "./QuestionnaireDistributionAutomation";
import { QuestionnaireDistributionSettings } from "./QuestionnaireDistributionSettings";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";

export function QuestionnaireDistributionTab({
  activeTemplateEntry,
  campaignActionLabel,
  campaignsHref,
  copyToClipboard,
  currentCampaignHref,
  onCampaignAction,
  showToast,
  tenantSlug,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  campaignActionLabel?: string;
  campaignsHref: string | null;
  copyToClipboard: (value: string, successMessage: string) => Promise<void>;
  currentCampaignHref: string | null;
  onCampaignAction?: (() => void) | undefined;
  showToast: (message: string) => void;
  tenantSlug: string;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  return (
    <div className="builder-body narrow">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "\"Source Serif 4\", Georgia, serif", fontSize: 24, fontWeight: 500, letterSpacing: "-0.012em", margin: "0 0 6px" }}>Distribution</h1>
        <p style={{ fontSize: 13.5, color: "var(--ink-3)", margin: 0 }}>
          Configure how this questionnaire gets to founders and what happens after they submit.
        </p>
      </div>
      <QuestionnaireDistributionSettings
        activeTemplateEntry={activeTemplateEntry}
        campaignActionLabel={campaignActionLabel}
        copyToClipboard={copyToClipboard}
        currentCampaignHref={currentCampaignHref}
        onCampaignAction={onCampaignAction}
        showToast={showToast}
        tenantSlug={tenantSlug}
        updateActiveTemplate={updateActiveTemplate}
      />
      <QuestionnaireDistributionAutomation
        activeTemplateEntry={activeTemplateEntry}
        campaignsHref={campaignsHref}
        showToast={showToast}
        updateActiveTemplate={updateActiveTemplate}
      />
    </div>
  );
}
