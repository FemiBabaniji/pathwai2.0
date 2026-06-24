"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { ProgramGoalsRenderEntry } from "@/lib/accelerator/portfolio";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorTextarea,
  WidgetEditorToolbar,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailSections } from "../shared";

export function ProgramGoalsDrilldown({
  widget,
  actions,
}: {
  widget: ProgramGoalsRenderEntry;
  actions?: ReactNode;
}) {
  const founderEditing = useFounderPortalEditing();
  const isEditing = founderEditing.isEditingWidget("program_goals");
  const [form, setForm] = useState({
    programGoals: "",
    programMilestones: "",
  });

  useEffect(() => {
    if (!isEditing || !founderEditing.profile) return;
    /* eslint-disable react-hooks/set-state-in-effect -- entering edit mode should load the latest profile values into the local form */
    setForm({
      programGoals: founderEditing.profile.programGoals,
      programMilestones: founderEditing.profile.programMilestones,
    });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [founderEditing.profile, isEditing]);

  return (
    <WidgetChrome
      eyebrow={widget.drilldownState.eyebrow}
      title={widget.drilldownState.title}
      summary={widget.drilldownState.summary}
      surface="drilldown"
      actions={actions}
    >
      <div className="mb-4">
        <WidgetEditorToolbar
          title="Program goals"
          editing={isEditing}
          canEdit={founderEditing.canEdit}
          onEdit={() => founderEditing.openWidgetEditor("program_goals")}
          onCancel={founderEditing.closeWidgetEditor}
        />
      </div>

      {isEditing && founderEditing.profile ? (
        <div className="grid gap-4">
          <WidgetEditorField label="Goals" hint="Use one line per goal.">
            <WidgetEditorTextarea
              value={form.programGoals}
              onChange={(event) => setForm((current) => ({ ...current, programGoals: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorField label="Milestone targets" hint="Use one line per target.">
            <WidgetEditorTextarea
              value={form.programMilestones}
              onChange={(event) => setForm((current) => ({ ...current, programMilestones: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorActions
            saving={founderEditing.savingWidgetId === "program_goals"}
            onSave={() => {
              void founderEditing.saveWidget({
                widgetId: "program_goals",
                updates: form,
                successMessage: "Program goals updated.",
              });
            }}
          />
        </div>
      ) : (
        <DetailSections
          sections={widget.drilldownState.sections}
          editingNotes={widget.drilldownState.editingNotes}
          provenanceNotes={widget.drilldownState.provenanceNotes}
          gapSignals={widget.drilldownState.quality.gapSignals}
        />
      )}
    </WidgetChrome>
  );
}
