import { ArrowLeft, Eye, Share, Zap } from "lucide-react";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { AcceleratorTenantWorkspaceUiConfig } from "@/lib/accelerator/workspace-ui";
import { StatusPill } from "./workspace-shared";

export function QuestionnaireBuilderHeader({
  activeTemplateEntry,
  backLabel = "Questionnaires",
  campaignActionLabel = "Set up automation",
  currentCampaignHref,
  cycleQuestionnaireStatus,
  copyToClipboard,
  isSaving,
  onBack,
  onCampaignAction,
  onPreview,
  onSave,
  showToast,
  tenantSlug,
  uiConfig,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  backLabel?: string;
  campaignActionLabel?: string;
  currentCampaignHref: string | null;
  cycleQuestionnaireStatus: () => void;
  copyToClipboard: (value: string, successMessage: string) => Promise<void>;
  isSaving: boolean;
  onBack: () => void;
  onCampaignAction?: (() => void) | undefined;
  onPreview: () => void;
  onSave: () => void;
  showToast: (message: string) => void;
  tenantSlug: string;
  uiConfig: AcceleratorTenantWorkspaceUiConfig;
}) {
  return (
    <div className="top">
      <div className="top-l">
        <div className="partner">
          <span className="uoft">{uiConfig.workspaceLabel}</span>
          {uiConfig.workspaceSublabel ? (
            <>
              <span className="div" />
              <span>{uiConfig.workspaceSublabel}</span>
            </>
          ) : null}
        </div>
        <div className="crumbs">
          <button className="back" onClick={onBack} type="button">
            <ArrowLeft size={11} />
            {backLabel}
          </button>
          <span className="sep">/</span>
          <span className="here">{activeTemplateEntry.template.title}</span>
          <StatusPill status={activeTemplateEntry.template.status} onClick={cycleQuestionnaireStatus} />
        </div>
      </div>
      <div className="top-actions">
        <button
          className="btn btn-ghost"
          type="button"
          onClick={onPreview}
        >
          <Eye size={14} />
          Preview
        </button>
        {activeTemplateEntry.template.deliveryMode === "portal_request" && currentCampaignHref ? (
          onCampaignAction ? (
            <button className="btn" type="button" onClick={onCampaignAction}>
              <Zap size={14} />
              {campaignActionLabel}
            </button>
          ) : (
            <a className="btn" href={currentCampaignHref}>
              <Zap size={14} />
              {campaignActionLabel}
            </a>
          )
        ) : null}
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => {
            const shareTarget = activeTemplateEntry.template.deliveryMode === "public_link"
              ? activeTemplateEntry.template.distribution.publicLink ?? `/${tenantSlug}/founder-intake`
              : currentCampaignHref;
            if (!shareTarget) {
              showToast("Set up automation first");
              return;
            }
            void copyToClipboard(shareTarget, "Share link copied");
          }}
        >
          <Share size={14} />
          Share
        </button>
        <button className="btn btn-primary" type="button" onClick={onSave} disabled={isSaving}>
          {isSaving ? "Saving..." : "Save changes"}
        </button>
      </div>
    </div>
  );
}
