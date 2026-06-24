import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import { QuestionnaireAirtableMappings } from "./QuestionnaireAirtableMappings";
import { QuestionnaireAirtableSetupCard } from "./QuestionnaireAirtableSetupCard";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";

export function QuestionnaireAirtableTab({
  activeTemplateEntry,
  dataSourceBaseLabel,
  dataSourceWorkspaceFallback,
  fieldLabel,
  showToast,
  updateActiveTemplate,
}: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate;
  dataSourceBaseLabel: string;
  dataSourceWorkspaceFallback: string;
  fieldLabel: string;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  return (
    <div className="builder-body narrow">
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "\"Source Serif 4\", Georgia, serif", fontSize: 24, fontWeight: 500, letterSpacing: "-0.012em", margin: "0 0 6px" }}>Airtable integration</h1>
        <p style={{ fontSize: 13.5, color: "var(--ink-3)", margin: 0, lineHeight: 1.55 }}>
          Sync intake responses with your Airtable base. Map columns to founder profile fields and configure sync direction.
        </p>
      </div>
      <QuestionnaireAirtableSetupCard
        activeTemplateEntry={activeTemplateEntry}
        dataSourceBaseLabel={dataSourceBaseLabel}
        dataSourceWorkspaceFallback={dataSourceWorkspaceFallback}
        showToast={showToast}
        updateActiveTemplate={updateActiveTemplate}
      />
      <QuestionnaireAirtableMappings
        activeTemplateEntry={activeTemplateEntry}
        fieldLabel={fieldLabel}
        showToast={showToast}
        updateActiveTemplate={updateActiveTemplate}
      />
    </div>
  );
}
