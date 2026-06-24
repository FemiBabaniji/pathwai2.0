"use client";

import { useEffect, useState } from "react";
import { Target } from "lucide-react";
import type { BfnGoalRow } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorTextarea,
  WidgetEditorToolbar,
} from "./FounderWidgetEditorPrimitives";
import { PortfolioWidget, WidgetHeading } from "./PortfolioPrimitives";

export function ProgramGoalsWidget({
  goals,
  headingFont,
}: {
  goals: BfnGoalRow[];
  headingFont?: string;
}) {
  const founderEditing = useFounderPortalEditing();
  const isEditing = founderEditing.isEditingWidget("program_goals");
  const profile = founderEditing.profile;
  const [form, setForm] = useState({
    programGoals: "",
    programMilestones: "",
  });

  useEffect(() => {
    if (!profile || !isEditing) return;
    /* eslint-disable react-hooks/set-state-in-effect -- entering edit mode should load the latest profile values into the local form */
    setForm({
      programGoals: profile.programGoals,
      programMilestones: profile.programMilestones,
    });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [isEditing, profile]);

  if (goals.length === 0 && !founderEditing.canEdit) return null;

  return (
    <PortfolioWidget>
      <WidgetHeading icon={<Target size={20} />} title="Program Goals" headingFont={headingFont} />
      <WidgetEditorToolbar
        title="Program goals"
        editing={isEditing}
        canEdit={founderEditing.canEdit}
        onEdit={() => founderEditing.openWidgetEditor("program_goals")}
        onCancel={founderEditing.closeWidgetEditor}
      />

      {isEditing && profile ? (
        <div className="grid gap-4">
          <WidgetEditorField label="Goals" hint="Use one line per goal. This is direct founder truth in the packet.">
            <WidgetEditorTextarea
              value={form.programGoals}
              onChange={(event) => setForm((current) => ({ ...current, programGoals: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorField label="Milestone targets" hint="Use one line per target to pair with each goal.">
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
        <>
          {goals.length > 0 ? (
            <div className="mt-4 grid gap-3.5">
              {goals.map((goal) => (
                <div
                  key={`${goal.label}-${goal.target}`}
                  className="grid grid-cols-1 gap-2.5 text-sm xl:grid-cols-[minmax(0,160px)_1fr_46px_80px] xl:items-center xl:gap-3"
                >
                  <div className="font-bold text-[#071b49]">{goal.label}</div>

                  <div className="h-2.5 overflow-hidden rounded-full bg-[#e5ebf4]">
                    <div
                      className="h-full rounded-full bg-[#071b49]"
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>

                  <div className="font-bold text-[#173f8a]">{goal.progress}%</div>

                  <div className="text-right font-medium text-[#52647f]">
                    {goal.target}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 rounded-[14px] border border-dashed border-[#dbe5f2] bg-[#f8fbff] px-4 py-5 text-sm leading-6 text-[#52647f]">
              Program goals and milestone targets have not been added yet.
            </div>
          )}
        </>
      )}
    </PortfolioWidget>
  );
}
