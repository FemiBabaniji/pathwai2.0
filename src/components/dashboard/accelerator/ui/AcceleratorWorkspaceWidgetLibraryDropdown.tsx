"use client";

import { useState } from "react";
import { ChevronDown, Plus } from "lucide-react";
import { workspacePreviewClassNames } from "./AcceleratorWorkspaceBuilderTokens";

export type AcceleratorWorkspaceWidgetLibraryOption = {
  category?: string | null;
  id: string;
  instantiationQuestionGroups?: readonly {
    fields: readonly { label: string; objectField: string; required: boolean; sourceField: string }[];
    groupId: string;
    surface: string;
    title: string;
  }[];
  label: string;
  primitive: string;
  surfaceConfigurations?: readonly {
    instantiationQuestionGroups: readonly {
      fields: readonly { label: string; objectField: string; required: boolean; sourceField: string }[];
      groupId: string;
      surface: string;
      title: string;
    }[];
    renderSurface: string;
    title: string;
    widgetSurface: string;
  }[];
  surfaces: readonly string[];
};

export function AcceleratorWorkspacePortalWidgetLibraryDropdown({
  buttonLabel = "Add widget",
  busy = false,
  menuLabel = "Widget library",
  onAdd,
  options,
}: {
  buttonLabel?: string;
  busy?: boolean;
  menuLabel?: string;
  onAdd?: (widgetId: string) => void;
  options: readonly AcceleratorWorkspaceWidgetLibraryOption[];
}) {
  const [open, setOpen] = useState(false);
  const disabled = busy || !onAdd || !options.length;

  return (
    <div className={workspacePreviewClassNames.widgetLibrary}>
      <button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={buttonLabel}
        className={[
          workspacePreviewClassNames.widgetLibraryButton,
          open ? workspacePreviewClassNames.widgetLibraryButtonOpen : "",
        ].filter(Boolean).join(" ")}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
        title={buttonLabel}
        type="button"
      >
        <Plus aria-hidden="true" size={15} strokeWidth={2} />
        <span>{buttonLabel}</span>
        <ChevronDown aria-hidden="true" size={14} strokeWidth={2} />
      </button>
      {open ? (
        <div aria-label={menuLabel} className={workspacePreviewClassNames.widgetLibraryMenu} role="menu">
          {options.map((option) => (
            <button
              className={workspacePreviewClassNames.widgetLibraryMenuItem}
              key={option.id}
              onClick={() => {
                onAdd?.(option.id);
                setOpen(false);
              }}
              role="menuitem"
              type="button"
            >
              <span className={workspacePreviewClassNames.widgetLibraryTitle}>{option.label}</span>
              <span className={workspacePreviewClassNames.widgetLibraryMeta}>
                {option.category ? `${option.category} · ` : ""}
                {option.surfaces.join(" + ")} · {option.primitive}
              </span>
              {option.surfaceConfigurations?.length ? (
                <span className={workspacePreviewClassNames.widgetLibraryQuestions}>
                  {option.surfaceConfigurations
                    .filter((surface) => surface.instantiationQuestionGroups.length > 0)
                    .map((surface) => `${surface.widgetSurface}: ${surface.instantiationQuestionGroups.length}`)
                    .join(" · ")}
                </span>
              ) : null}
              {option.instantiationQuestionGroups?.length ? (
                <>
                  <span className={workspacePreviewClassNames.widgetLibraryQuestions}>
                    {option.instantiationQuestionGroups.length} question {option.instantiationQuestionGroups.length === 1 ? "group" : "groups"} · {option.instantiationQuestionGroups.reduce((sum, group) => sum + group.fields.length, 0)} fields
                  </span>
                  <span className={workspacePreviewClassNames.widgetLibraryQuestionPreview}>
                    {option.instantiationQuestionGroups
                      .flatMap((group) => group.fields.map((field) => field.label))
                      .slice(0, 4)
                      .join(" · ")}
                  </span>
                </>
              ) : (
                <span className={workspacePreviewClassNames.widgetLibraryQuestions}>No intake questions required</span>
              )}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
