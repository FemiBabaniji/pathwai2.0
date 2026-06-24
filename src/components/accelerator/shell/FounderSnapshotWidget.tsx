"use client";

import { useEffect, useState } from "react";
import { User } from "lucide-react";
import type { BfnPortfolioViewModel } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorTextarea,
  WidgetEditorToolbar,
} from "./FounderWidgetEditorPrimitives";
import { PortfolioInfoRow, PortfolioWidget, WidgetHeading } from "./PortfolioPrimitives";

export function FounderSnapshotWidget({
  snapshot,
  headingFont,
}: {
  snapshot: BfnPortfolioViewModel["snapshot"];
  headingFont?: string;
}) {
  const founderEditing = useFounderPortalEditing();
  const isEditing = founderEditing.isEditingWidget("founder_snapshot");
  const profile = founderEditing.profile;
  const [form, setForm] = useState({
    founderBio: "",
    strengths: "",
    growthAreas: "",
  });
  const hasContent = Boolean(snapshot.bio || snapshot.strengths || snapshot.growingAreas);

  useEffect(() => {
    if (!profile || !isEditing) return;
    /* eslint-disable react-hooks/set-state-in-effect -- entering edit mode should load the latest profile values into the local form */
    setForm({
      founderBio: profile.founderBio,
      strengths: profile.strengths,
      growthAreas: profile.growthAreas,
    });
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [isEditing, profile]);

  return (
    <PortfolioWidget>
      <WidgetHeading icon={<User size={20} />} title="Founder Snapshot" headingFont={headingFont} />
      <WidgetEditorToolbar
        title="Founder snapshot"
        editing={isEditing}
        canEdit={founderEditing.canEdit}
        onEdit={() => founderEditing.openWidgetEditor("founder_snapshot")}
        onCancel={founderEditing.closeWidgetEditor}
      />

      {isEditing && profile ? (
        <div className="grid gap-4">
          <WidgetEditorField label="Bio">
            <WidgetEditorTextarea
              value={form.founderBio}
              onChange={(event) => setForm((current) => ({ ...current, founderBio: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorField label="Strengths" hint="Use one line per item. This section is also eligible for AI note enrichment.">
            <WidgetEditorTextarea
              value={form.strengths}
              onChange={(event) => setForm((current) => ({ ...current, strengths: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorField label="Growing areas" hint="Use one line per item. AI can refine this later from contextual notes.">
            <WidgetEditorTextarea
              value={form.growthAreas}
              onChange={(event) => setForm((current) => ({ ...current, growthAreas: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorActions
            saving={founderEditing.savingWidgetId === "founder_snapshot"}
            onSave={() => {
              void founderEditing.saveWidget({
                widgetId: "founder_snapshot",
                updates: form,
                successMessage: "Founder snapshot updated.",
              });
            }}
          />
        </div>
      ) : (
        <div className="mt-6 divide-y divide-[#dbe2ee]">
          {hasContent ? (
            <>
              {snapshot.bio ? <PortfolioInfoRow label="Bio" value={snapshot.bio} /> : null}
              {snapshot.strengths ? <PortfolioInfoRow label="Strengths" value={snapshot.strengths} /> : null}
              {snapshot.growingAreas ? <PortfolioInfoRow label="Growing areas" value={snapshot.growingAreas} /> : null}
            </>
          ) : (
            <div className="rounded-[14px] border border-dashed border-[#dbe5f2] bg-[#f8fbff] px-4 py-5 text-sm leading-6 text-[#52647f]">
              Founder background, strengths, and growth areas have not been added yet.
            </div>
          )}
        </div>
      )}
    </PortfolioWidget>
  );
}
