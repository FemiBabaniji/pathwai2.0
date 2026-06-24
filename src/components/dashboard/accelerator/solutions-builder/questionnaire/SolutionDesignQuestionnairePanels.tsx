import { Blocks, Database } from "lucide-react";
import type { BuilderState } from "./SolutionDesignQuestionnaireModel";

export function SourcesPanel({
  builder,
  onSelectSource,
  selectedSourceMappingId,
}: {
  builder: BuilderState;
  onSelectSource?: (sourceMappingId: string) => void;
  selectedSourceMappingId?: string | null;
}) {
  return (
    <section className="builder-panel">
      <div className="intake-hero panel-intro">
        <div className="intake-eyebrow">
          <Database size={11} />
          Portal builder questionnaire
        </div>
        <h2 className="panel-title">Answer sources</h2>
        <p className="panel-desc">Sources describe where member instantiation answers come from before they populate the member portal object.</p>
      </div>
      <div className="sources-table">
        <div className="source-table-head">
          <span>Source</span>
          <span>Type</span>
          <span>Fields</span>
          <span>Status</span>
        </div>
        {builder.sourceRows.map((source) => (
          <button
            className={`source-table-row ${selectedSourceMappingId === source.id ? "selected" : ""}`}
            key={source.id}
            onClick={() => onSelectSource?.(source.id)}
            type="button"
          >
            <span>
              <strong>{source.label}</strong>
              <small>{source.metadata}</small>
            </span>
            <code>{source.count}</code>
            <code>{source.objectFields.length} fields</code>
            <span className={`status-chip ${source.status === "connected" ? "" : "warn"}`}>{source.status.replace(/_/g, " ")}</span>
          </button>
        ))}
        {builder.sourceRows.length === 0 ? <div className="empty-question-row">No member answer sources configured yet.</div> : null}
      </div>
    </section>
  );
}

export function MinimizePanel({
  questionCount,
  sourceCount,
}: {
  questionCount: number;
  sourceCount: number;
}) {
  const reductions = [
    ["Defer optional questions to first portal session", "lower first-login friction"],
    ["Pre-fill from connected sources when a member record exists", `${sourceCount} sources available`],
    ["Keep upload-only document fields out of the first questionnaire pass", "move to portal task"],
    ["Collapse long metric history into latest value first", "expand after activation"],
  ];

  return (
    <section className="builder-panel">
      <div className="intake-hero panel-intro">
        <div className="intake-eyebrow">
          <Blocks size={11} />
          Portal builder questionnaire
        </div>
        <h2 className="panel-title">Minimize the intake</h2>
        <p className="panel-desc">Reduce the questions a member must answer before their portal can instantiate. Required contract fields stay blocking.</p>
      </div>
      <div className="minimize-card">
        <h3>{questionCount} questions before minimization</h3>
        <p>These are UI recommendations only until the questionnaire contract persists reduction policy.</p>
        <div className="minimize-list">
          {reductions.map(([label, detail], index) => (
            <div className="minimize-row" key={label}>
              <span className={`min-check ${index < 2 ? "checked" : ""}`} />
              <span>{label}</span>
              <code>{detail}</code>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
