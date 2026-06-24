import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { responseStatusLabel, responseStatusTone } from "./workspace-shared";

export function QuestionnaireResponsesTab({
  activeTemplateEntry,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
}) {
  return (
    <div className="builder-body narrow">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "\"Source Serif 4\", Georgia, serif", fontSize: 24, fontWeight: 500, letterSpacing: "-0.012em", margin: "0 0 6px" }}>Responses</h1>
        <p style={{ fontSize: 13.5, color: "var(--ink-3)", margin: 0 }}>
          {activeTemplateEntry.responseSummary.responded} responses · {activeTemplateEntry.responseSummary.inReview} in review · {activeTemplateEntry.responseSummary.pending} pending.
        </p>
      </div>
      <div className="response-list">
        {activeTemplateEntry.responseRows.length > 0 ? activeTemplateEntry.responseRows.map((row) => (
          <div className="response-row" key={row.id}>
            <div>
              <div className="response-title">
                {row.founderName ?? "Founder response"}
                {row.startupName ? ` · ${row.startupName}` : ""}
              </div>
              <div className="response-sub">
                {row.source === "public_intake" ? "Public intake" : "Portal request"} · {row.sourceLabel}
                {row.note ? ` · ${row.note}` : ""}
              </div>
            </div>
            <div>
              <div className="response-meta">
                Latest answer: {row.latestAnswerAt ?? "No answer yet"}
              </div>
              <div className="response-meta">
                Latest notification: {row.latestNotificationAt ?? "Not sent"}
              </div>
            </div>
            <div className={`response-badge ${responseStatusTone(row)}`}>
              {responseStatusLabel(row)}
            </div>
          </div>
        )) : (
          <div style={{ padding: 32, textAlign: "center", color: "var(--ink-3)", fontSize: 13 }}>
            No response activity yet for this questionnaire.
          </div>
        )}
      </div>
    </div>
  );
}
