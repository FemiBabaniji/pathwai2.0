import { Table2, Zap } from "lucide-react";
import type { AcceleratorQuestionnaireAirtableConfig } from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import { ensureAirtableConfig } from "./workspace-shared";

export function QuestionnaireAirtableSetupCard({
  activeTemplateEntry,
  dataSourceBaseLabel,
  dataSourceWorkspaceFallback,
  showToast,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  dataSourceBaseLabel: string;
  dataSourceWorkspaceFallback: string;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const airtable = ensureAirtableConfig(activeTemplateEntry.template.integration.airtable);

  return (
    <div className="integ-card">
      <div className="integ-head">
        <div className="integ-logo"><Table2 size={18} /></div>
        <div className="integ-info">
          <div className="integ-name">
            Airtable
            <span className="integ-status"><span className="dot" />{airtable.connected ? "Connected" : "Not connected"}</span>
          </div>
          <div className="integ-sub">
            Workspace: <b style={{ color: "var(--ink-2)" }}>{airtable.workspaceName ?? dataSourceBaseLabel}</b>
            {" · "}
            Base: <b style={{ color: "var(--ink-2)" }}>{airtable.baseName ?? dataSourceWorkspaceFallback}</b>
          </div>
        </div>
        <div className="top-actions">
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => updateActiveTemplate((entry) => ({
              ...entry,
              template: {
                ...entry.template,
                integration: {
                  airtable: {
                    ...ensureAirtableConfig(entry.template.integration.airtable),
                    connected: false,
                  },
                },
              },
            }))}
          >
            Disconnect
          </button>
          <button className="btn" type="button" onClick={() => showToast("Sync test queued")}>
            <Zap size={14} />
            Test sync
          </button>
        </div>
      </div>
      <div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Source table</div>
            <div className="integ-row-sub">Which Airtable table holds applicant records</div>
          </div>
          <div className="integ-row-r">
            <select className="sel" value={airtable.sourceTable ?? ""} onChange={(event) => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, integration: { airtable: { ...ensureAirtableConfig(entry.template.integration.airtable), sourceTable: event.target.value } } },
            }))}>
              <option value="Cohort 8 Applications">Cohort 8 Applications</option>
              <option value="Cohort 7 Applications (legacy)">Cohort 7 Applications (legacy)</option>
              <option value="Founder pipeline · all">Founder pipeline · all</option>
            </select>
            <span style={{ fontSize: 11, color: "var(--ink-3)" }}>{airtable.sourceRecordCount ?? 0} records</span>
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Sync direction</div>
            <div className="integ-row-sub">Where data flows. Two-way means the workspace updates Airtable on profile edits.</div>
          </div>
          <div className="integ-row-r">
            <div className="seg">
              {[
                { id: "read_only", label: "Read only" },
                { id: "write_back", label: "Write back" },
                { id: "two_way", label: "Two-way" },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={airtable.syncDirection === option.id ? "active" : ""}
                  onClick={() => updateActiveTemplate((entry) => ({
                    ...entry,
                    template: {
                      ...entry.template,
                      integration: {
                        airtable: {
                          ...ensureAirtableConfig(entry.template.integration.airtable),
                          syncDirection: option.id as AcceleratorQuestionnaireAirtableConfig["syncDirection"],
                        },
                      },
                    },
                  }))}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Cadence</div>
            <div className="integ-row-sub">How often to pull from Airtable</div>
          </div>
          <div className="integ-row-r">
            <select className="sel" value={airtable.cadenceLabel ?? ""} onChange={(event) => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, integration: { airtable: { ...ensureAirtableConfig(entry.template.integration.airtable), cadenceLabel: event.target.value } } },
            }))}>
              <option value="Real-time (webhook)">Real-time (webhook)</option>
              <option value="Every 15 minutes">Every 15 minutes</option>
              <option value="Hourly">Hourly</option>
              <option value="Daily at 9am ET">Daily at 9am ET</option>
              <option value="Manual only">Manual only</option>
            </select>
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">Auto-create profiles</div>
            <div className="integ-row-sub">Create a draft founder profile for each new Airtable row</div>
          </div>
          <div className="integ-row-r">
            <button className={`toggle ${airtable.autoCreateProfiles ? "on" : ""}`} type="button" onClick={() => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, integration: { airtable: { ...ensureAirtableConfig(entry.template.integration.airtable), autoCreateProfiles: !ensureAirtableConfig(entry.template.integration.airtable).autoCreateProfiles } } },
            }))} />
          </div>
        </div>
        <div className="integ-row">
          <div>
            <div className="integ-row-name">AI enrichment</div>
            <div className="integ-row-sub">Use AI to extract structured fields from free-text answers (stage, sector, etc.)</div>
          </div>
          <div className="integ-row-r">
            <button className={`toggle ${airtable.aiEnrichment ? "on" : ""}`} type="button" onClick={() => updateActiveTemplate((entry) => ({
              ...entry,
              template: { ...entry.template, integration: { airtable: { ...ensureAirtableConfig(entry.template.integration.airtable), aiEnrichment: !ensureAirtableConfig(entry.template.integration.airtable).aiEnrichment } } },
            }))} />
          </div>
        </div>
      </div>
    </div>
  );
}
