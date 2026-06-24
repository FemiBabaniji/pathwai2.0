import { ArrowUpRight } from "lucide-react";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import {
  applyAutomationPresetToDistribution,
  buildQuestionnaireAutomationCards,
} from "./workspace-shared";

export function QuestionnaireDistributionAutomation({
  activeTemplateEntry,
  campaignsHref,
  showToast,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  campaignsHref: string | null;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const automationCards = buildQuestionnaireAutomationCards({
    campaignsHref,
    template: activeTemplateEntry.template,
  });
  const canAutomateViaCampaigns = activeTemplateEntry.template.deliveryMode === "portal_request";

  return (
    <>
      <div className="sec-head" style={{ marginTop: 32 }}>
        <h2>Automation playbooks</h2>
        <span className="meta">Open this questionnaire in Campaigns with the automation mode preselected.</span>
      </div>

      {!canAutomateViaCampaigns ? (
        <div className="automation-note">
          Public intake questionnaires stay on their share link. Campaign automations are available on internal portal-request questionnaires like recurring check-ins, pulse surveys, and triggered follow-ups.
        </div>
      ) : null}

      <div className="automation-grid">
        {automationCards.map((card) => (
          <div key={card.id} className={`automation-card ${card.active ? "active" : ""}`}>
            <div className="automation-card-top">
              <div>
                <div className="automation-card-eyebrow">{card.eyebrow}</div>
                <div className="automation-card-name">{card.title}</div>
              </div>
              {card.active ? <span className="automation-badge">Current</span> : null}
            </div>
            <p className="automation-card-desc">{card.description}</p>
            <div className="automation-card-meta">{card.meta}</div>
            <div className="automation-actions">
              <button
                className="btn"
                type="button"
                onClick={() => {
                  updateActiveTemplate((entry) => ({
                    ...entry,
                    template: {
                      ...entry.template,
                      kind: card.id === "goal_completion"
                        ? "goal_completion"
                        : card.id === "readiness_threshold"
                          ? "triggered_survey"
                          : "recurring_check_in",
                      distribution: applyAutomationPresetToDistribution({
                        distribution: entry.template.distribution,
                        preset: card.id,
                      }),
                    },
                  }));
                  showToast(`${card.title} selected`);
                }}
              >
                {card.active ? "Using this" : "Use this"}
              </button>
              {card.href ? (
                <a className="btn btn-primary" href={card.href}>
                  <ArrowUpRight size={14} />
                  Open in Campaigns
                </a>
              ) : (
                <button className="btn btn-ghost" type="button" disabled>
                  Internal only
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
