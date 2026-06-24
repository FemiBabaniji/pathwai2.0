import { CircleUserRound, FileText, Table2 } from "lucide-react";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";

export function QuestionnaireQuestionsHero({
  activeTemplateEntry,
  showToast,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  return (
    <>
      <div className="intake-hero">
        <div
          className="intake-eyebrow"
          onDoubleClick={() => {
            const nextEyebrow = window.prompt("Eyebrow", activeTemplateEntry.template.ui.eyebrow ?? "");
            if (nextEyebrow === null) {
              return;
            }
            updateActiveTemplate((entry) => ({
              ...entry,
              template: {
                ...entry.template,
                ui: {
                  ...entry.template.ui,
                  eyebrow: nextEyebrow.trim() || null,
                },
              },
            }));
          }}
          title="Double-click to edit the questionnaire eyebrow."
        >
          <FileText size={11} />
          {activeTemplateEntry.template.ui.eyebrow ?? "Questionnaire"}
        </div>
        <input
          className="intake-title"
          value={activeTemplateEntry.template.title}
          onChange={(event) => updateActiveTemplate((entry) => ({
            ...entry,
            template: {
              ...entry.template,
              title: event.target.value,
            },
          }))}
        />
        <textarea
          className="intake-desc"
          rows={2}
          value={activeTemplateEntry.template.description}
          onChange={(event) => updateActiveTemplate((entry) => ({
            ...entry,
            template: {
              ...entry.template,
              description: event.target.value,
            },
          }))}
        />
        <div className="intake-meta">
          <span className="item"><b>{activeTemplateEntry.questionCount}</b> questions</span>
          <span className="sep">·</span>
          <span
            className="item"
            onClick={() => {
              const nextMinutes = window.prompt(
                "Estimated minutes",
                String(activeTemplateEntry.template.metadata.estimatedMinutes ?? 10),
              );
              if (nextMinutes === null) {
                return;
              }
              const parsed = Number(nextMinutes.trim());
              if (!Number.isFinite(parsed) || parsed <= 0) {
                showToast("Enter a valid estimated duration");
                return;
              }
              updateActiveTemplate((entry) => ({
                ...entry,
                template: {
                  ...entry.template,
                  metadata: {
                    ...entry.template.metadata,
                    estimatedMinutes: parsed,
                  },
                },
              }));
            }}
            style={{ cursor: "pointer" }}
            title="Click to edit estimated completion time."
          >
            Estimated <b>{String(activeTemplateEntry.template.metadata.estimatedMinutes ?? 10)} min</b>
          </span>
          <span className="sep">·</span>
          <span className="item"><b>{activeTemplateEntry.responseSummary.responded} / {activeTemplateEntry.responseSummary.total || activeTemplateEntry.responseSummary.responded}</b> responses</span>
          {activeTemplateEntry.template.integration.airtable?.connected ? (
            <>
              <span className="sep">·</span>
              <span className="item" style={{ color: "var(--ok)" }}>● Synced 4m ago</span>
            </>
          ) : null}
        </div>
      </div>

      {activeTemplateEntry.template.ui.pipeline ? (
        <div className="pipeline">
          <div className="pipe-stage">
            <div className="pipe-stage-head">
              <div className="pipe-stage-icon airtable"><Table2 size={12} /></div>
              <span className="pipe-stage-name">Airtable source</span>
            </div>
            <div className="pipe-stage-val">{activeTemplateEntry.template.ui.pipeline.airtableCount ?? 0}</div>
            <div className="pipe-stage-sub">{activeTemplateEntry.template.ui.pipeline.airtableLabel}</div>
          </div>
          <div className="pipe-stage">
            <div className="pipe-stage-head">
              <div className="pipe-stage-icon"><FileText size={12} /></div>
              <span className="pipe-stage-name">Intake form</span>
            </div>
            <div className="pipe-stage-val">{activeTemplateEntry.template.ui.pipeline.intakeCount ?? 0}</div>
            <div className="pipe-stage-sub">{activeTemplateEntry.template.ui.pipeline.intakeLabel}</div>
          </div>
          <div className="pipe-stage">
            <div className="pipe-stage-head">
              <div className="pipe-stage-icon bfn"><CircleUserRound size={12} /></div>
              <span className="pipe-stage-name">Founder profiles</span>
            </div>
            <div className="pipe-stage-val">{activeTemplateEntry.template.ui.pipeline.founderProfileCount ?? 0}</div>
            <div className="pipe-stage-sub">{activeTemplateEntry.template.ui.pipeline.founderProfileLabel}</div>
          </div>
        </div>
      ) : null}
    </>
  );
}
