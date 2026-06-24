import { ArrowLeft, ArrowUpRight, FileText, HeartPulse, Plus, Send, Table2 } from "lucide-react";
import { AcceleratorWorkspaceTableFilterTabs } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceTableToolbar";
import { ACCELERATOR_QUESTIONNAIRE_LIBRARY_FILTERS } from "@/lib/accelerator/questionnaire-library-primitives";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { buildWorkspaceFilterTabs } from "@/lib/accelerator/workspace-table-primitives";
import type { BuilderTab, LibraryFilter } from "./workspace-shared";
import { StatusPill } from "./workspace-shared";

export function QuestionnaireLibraryView({
  backToParentLabel,
  createQuestionnaireDraft,
  filteredTemplates,
  hideCreateAction = false,
  hideFilters = false,
  libraryFilter,
  onBackToParent,
  onExport,
  openTemplate,
  setLibraryFilter,
  templates,
  workspaceLabel,
  workspaceSublabel = null,
}: {
  backToParentLabel?: string;
  createQuestionnaireDraft: () => void;
  filteredTemplates: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  hideCreateAction?: boolean;
  hideFilters?: boolean;
  libraryFilter: LibraryFilter;
  onBackToParent?: (() => void) | undefined;
  onExport: () => void;
  openTemplate?: (args: { activeTab: BuilderTab; questionId: string | null; slug: string }) => void;
  setLibraryFilter: (filter: LibraryFilter) => void;
  templates: readonly AcceleratorQuestionnaireWorkspaceTemplate[];
  workspaceLabel: string;
  workspaceSublabel?: string | null;
}) {
  const libraryFilterTabs = buildWorkspaceFilterTabs(
    templates,
    ACCELERATOR_QUESTIONNAIRE_LIBRARY_FILTERS,
  );

  return (
    <div>
      <div className="top">
        <div className="top-l">
          <div className="partner">
            <span className="uoft">{workspaceLabel}</span>
            {workspaceSublabel ? (
              <>
                <span className="div" />
                <span>{workspaceSublabel}</span>
              </>
            ) : null}
          </div>
          <div className="crumbs">
            <span className="here">Questionnaires</span>
          </div>
        </div>
        <div className="top-actions">
          {onBackToParent ? (
            <button className="btn btn-ghost" type="button" onClick={onBackToParent}>
              <ArrowLeft size={14} />
              {backToParentLabel ?? "Back"}
            </button>
          ) : null}
          <button className="btn btn-ghost" type="button" onClick={onExport}>
            <Send size={14} />
            Export
          </button>
          {hideCreateAction ? null : (
            <button className="btn btn-primary" type="button" onClick={createQuestionnaireDraft}>
              <Plus size={14} />
              New questionnaire
            </button>
          )}
        </div>
      </div>
      <div className="index-page">
        <h1 className="page-h">Questionnaires</h1>
        <p className="page-sub">Intake forms, check-ins, and surveys that feed founder profiles. Answers auto-update structured fields and trigger downstream automations.</p>
        {hideFilters ? null : (
          <div className="filter-row">
            <AcceleratorWorkspaceTableFilterTabs<LibraryFilter>
              activeId={libraryFilter}
              items={libraryFilterTabs}
              onChange={setLibraryFilter}
            />
          </div>
        )}

        <div className="grid">
          {filteredTemplates.map((entry) => {
            const isFeatured = entry.template.ui.featured;
            return (
              <div
                key={entry.template.questionnaireSlug}
                className={`card ${isFeatured ? "featured" : ""}`}
                onClick={openTemplate ? () => openTemplate({
                  activeTab: "questions",
                  questionId: entry.template.sections.flatMap((section) => section.blocks).find((block) => block.kind === "question")?.field.id ?? null,
                  slug: entry.template.questionnaireSlug,
                }) : undefined}
                role={openTemplate ? "button" : undefined}
                tabIndex={openTemplate ? 0 : undefined}
              >
                <div className="card-eyebrow">
                  <FileText size={11} />
                  {entry.template.ui.eyebrow ?? "Questionnaire"}
                </div>
                <div className="card-h-row">
                  <h2 className="card-name">{entry.template.title}</h2>
                  {openTemplate ? (
                    <div className="card-arrow"><ArrowUpRight size={11} /></div>
                  ) : null}
                </div>
                <p className="card-desc">{entry.template.ui.cardDescription ?? entry.template.description}</p>
                <div className="card-foot">
                  <StatusPill status={entry.template.status} />
                  <span className="item"><b>{entry.questionCount}</b> questions</span>
                  {entry.responseSummary.total > 0 ? (
                    <>
                      <span className="sep">·</span>
                      <span className="item"><b>{entry.responseSummary.responded} / {entry.responseSummary.total}</b> responded</span>
                    </>
                  ) : null}
                  {entry.template.integration.airtable?.connected ? (
                    <>
                      <span className="sep">·</span>
                      <span className="integ-badge"><Table2 size={11} />Airtable connected</span>
                    </>
                  ) : null}
                  {!entry.template.integration.airtable?.connected && entry.template.ui.cardScheduleLabel ? (
                    <>
                      <span className="sep">·</span>
                      <span className="item">{entry.template.ui.cardScheduleLabel}</span>
                    </>
                  ) : null}
                  {entry.template.ui.cardResponseRateLabel ? (
                    <>
                      <span className="sep">·</span>
                      <span className="item" style={{ color: "var(--ok)" }}>{entry.template.ui.cardResponseRateLabel}</span>
                    </>
                  ) : null}
                </div>
                {entry.template.ui.latestActivity ? (
                  <div className="activity-line">
                    <HeartPulse size={11} />
                    <span>{entry.template.ui.latestActivity.summary}{entry.template.ui.latestActivity.detail ? ` · ${entry.template.ui.latestActivity.detail}` : ""}</span>
                    <span className="ts">{entry.template.ui.latestActivity.occurredAtLabel}</span>
                  </div>
                ) : null}
              </div>
            );
          })}

          {hideCreateAction ? null : (
            <div className="new-card" onClick={createQuestionnaireDraft}>
              <div className="new-card-icon"><Plus size={14} /></div>
              <div className="new-card-name">Start from template</div>
              <div className="new-card-sub">Goal review · Application · Survey · Blank</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
