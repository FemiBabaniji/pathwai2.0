"use client";

import { useEffect, useState, type ReactNode } from "react";
import { REVENUE_STATUS_OPTIONS, STARTUP_STAGE_OPTIONS } from "@/lib/accelerator/intake/mapping";
import type { MetricStripRenderEntry } from "@/lib/accelerator/portfolio";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorSelect,
  WidgetEditorToolbar,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailSections } from "../shared";

export function MetricStripDrilldown({
  widget,
  actions,
}: {
  widget: MetricStripRenderEntry;
  actions?: ReactNode;
}) {
  const founderEditing = useFounderPortalEditing();
  const isEditing = founderEditing.isEditingWidget("metric_strip");
  const [form, setForm] = useState({
    startupStage: "",
    revenueStatus: "",
  });

  useEffect(() => {
    if (!isEditing || !founderEditing.profile) return;
    /* eslint-disable react-hooks/set-state-in-effect -- entering edit mode should load the latest profile values into the local form */
    setForm({
      startupStage: founderEditing.profile.startupStage,
      revenueStatus: founderEditing.profile.revenueStatus,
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
          title="Portfolio metrics"
          editing={isEditing}
          canEdit={founderEditing.canEdit}
          onEdit={() => founderEditing.openWidgetEditor("metric_strip")}
          onCancel={founderEditing.closeWidgetEditor}
        />
      </div>

      {isEditing && founderEditing.profile ? (
        <div className="grid gap-4">
          <WidgetEditorField label="Startup stage">
            <WidgetEditorSelect
              value={form.startupStage}
              onChange={(event) => setForm((current) => ({ ...current, startupStage: event.target.value }))}
            >
              <option value="">Select stage</option>
              {STARTUP_STAGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </WidgetEditorSelect>
          </WidgetEditorField>

          <WidgetEditorField label="Revenue status">
            <WidgetEditorSelect
              value={form.revenueStatus}
              onChange={(event) => setForm((current) => ({ ...current, revenueStatus: event.target.value }))}
            >
              <option value="">Select revenue status</option>
              {REVENUE_STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </WidgetEditorSelect>
          </WidgetEditorField>

          <WidgetEditorActions
            saving={founderEditing.savingWidgetId === "metric_strip"}
            onSave={() => {
              void founderEditing.saveWidget({
                widgetId: "metric_strip",
                updates: form,
                successMessage: "Portfolio metrics updated.",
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
