import { Copy, Zap } from "lucide-react";
import type {
  AcceleratorQuestionnaireDeliveryMode,
  AcceleratorQuestionnaireDistributionConfig,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import { BLANK_TEMPLATE_KIND } from "./workspace-shared";

export function QuestionnaireDistributionSettings({
  activeTemplateEntry,
  campaignActionLabel = "Open in Campaigns",
  copyToClipboard,
  currentCampaignHref,
  onCampaignAction,
  showToast,
  tenantSlug,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  campaignActionLabel?: string;
  copyToClipboard: (value: string, successMessage: string) => Promise<void>;
  currentCampaignHref: string | null;
  onCampaignAction?: (() => void) | undefined;
  showToast: (message: string) => void;
  tenantSlug: string;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const distribution = activeTemplateEntry.template.distribution as AcceleratorQuestionnaireDistributionConfig;
  const canAutomateViaCampaigns = activeTemplateEntry.template.deliveryMode === "portal_request";

  return (
    <div className="integ-card">
      <div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">{canAutomateViaCampaigns ? "Portal delivery" : "Public link"}</div>
            <div className="integ-row-sub">
              {canAutomateViaCampaigns
                ? "This questionnaire is delivered through founder portal requests and Campaigns automations."
                : "Anyone with this URL can apply"}
            </div>
          </div>
          <div className="integ-row-r">
            {canAutomateViaCampaigns ? (
              <>
                <span className="field-pill" onClick={() => {
                  const nextMode = window.prompt("Delivery mode: portal_request or public_link", activeTemplateEntry.template.deliveryMode)?.trim().toLowerCase();
                  if (!nextMode) return;
                  if (nextMode !== "portal_request" && nextMode !== "public_link") {
                    showToast("Use portal_request or public_link");
                    return;
                  }
                  updateActiveTemplate((entry) => ({
                    ...entry,
                    template: {
                      ...entry.template,
                      deliveryMode: nextMode as AcceleratorQuestionnaireDeliveryMode,
                      kind: nextMode === "public_link" ? "public_intake" : BLANK_TEMPLATE_KIND,
                    },
                  }));
                }} style={{ cursor: "pointer" }} title="Click to change the questionnaire delivery mode.">
                  Founder portal request
                </span>
                {currentCampaignHref ? (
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
              </>
            ) : (
              <>
                <span className="field-pill" onClick={() => {
                  const nextMode = window.prompt("Delivery mode: public_link or portal_request", activeTemplateEntry.template.deliveryMode)?.trim().toLowerCase();
                  if (!nextMode) return;
                  if (nextMode !== "portal_request" && nextMode !== "public_link") {
                    showToast("Use portal_request or public_link");
                    return;
                  }
                  updateActiveTemplate((entry) => ({
                    ...entry,
                    template: {
                      ...entry.template,
                      deliveryMode: nextMode as AcceleratorQuestionnaireDeliveryMode,
                      kind: nextMode === "public_link" ? "public_intake" : BLANK_TEMPLATE_KIND,
                    },
                  }));
                }} style={{ cursor: "pointer" }} title="Click to change the questionnaire delivery mode.">
                  {distribution.publicLink ?? `/${tenantSlug}/founder-intake`}
                </span>
                <button className="btn" type="button" onClick={() => void copyToClipboard(distribution.publicLink ?? `/${tenantSlug}/founder-intake`, "Link copied")}>
                  <Copy size={14} />
                  Copy
                </button>
              </>
            )}
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Reminder cadence</div>
            <div className="integ-row-sub">Email reminders for incomplete questionnaires</div>
          </div>
          <div className="integ-row-r">
            <select className="sel" value={distribution.reminderCadence ?? ""} onChange={(event) => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, distribution: { ...entry.template.distribution, reminderCadence: event.target.value } },
            }))}>
              <option value="3, 7, and 14 days">3, 7, and 14 days</option>
              <option value="Weekly">Weekly</option>
              <option value="None">None</option>
            </select>
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Submission deadline</div>
            <div className="integ-row-sub">After this date, the form is closed</div>
          </div>
          <div className="integ-row-r">
            <select className="sel" value={distribution.submissionDeadline ?? ""} onChange={(event) => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, distribution: { ...entry.template.distribution, submissionDeadline: event.target.value } },
            }))}>
              <option value="June 15, 2026">June 15, 2026</option>
              <option value="July 1, 2026">July 1, 2026</option>
              <option value="None">None</option>
            </select>
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Auto-create profile</div>
            <div className="integ-row-sub">On submit, draft a founder profile from answers</div>
          </div>
          <div className="integ-row-r">
            <button className={`toggle ${distribution.autoCreateProfile ? "on" : ""}`} type="button" onClick={() => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, distribution: { ...entry.template.distribution, autoCreateProfile: !entry.template.distribution.autoCreateProfile } },
            }))} />
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Notify operators</div>
            <div className="integ-row-sub">Slack #intake on every submission</div>
          </div>
          <div className="integ-row-r">
            <button className={`toggle ${distribution.notifyOperators ? "on" : ""}`} type="button" onClick={() => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, distribution: { ...entry.template.distribution, notifyOperators: !entry.template.distribution.notifyOperators } },
            }))} />
          </div>
        </div>
      </div>
    </div>
  );
}
