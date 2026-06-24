"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type { FounderIdentityRenderEntry } from "@/lib/accelerator/portfolio";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import { prepareFounderIdentityImageDataUrl } from "@/lib/accelerator/founder-identity-image";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import { WidgetEditorToolbar } from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
import {
  FounderIdentityDrilldownEditor,
  type FounderIdentityDrilldownForm,
  FounderIdentityDrilldownReadOnly,
} from "./drilldown-sections";

function buildInitialForm(profile: FounderProfileDraft | null): FounderIdentityDrilldownForm {
  return {
    founderName: profile?.founderName ?? "",
    founderRole: profile?.founderRole ?? "",
    founderImageUrl: profile?.founderImageUrl ?? "",
    founderLocation: profile?.founderLocation ?? "",
    pitchSummary: profile?.pitchSummary ?? "",
    founderLink: profile?.founderLink ?? "",
    startupLinkedin: profile?.startupLinkedin ?? "",
    startupInstagram: profile?.startupInstagram ?? "",
    startupTwitter: profile?.startupTwitter ?? "",
  };
}

type FounderIdentityDrilldownProps = {
  widget: FounderIdentityRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
};

export function FounderIdentityDrilldown({ widget, actions, controllerContext }: FounderIdentityDrilldownProps) {
  const founderEditing = useFounderPortalEditing();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const isEditing = founderEditing.isEditingWidget("founder_identity");
  const [form, setForm] = useState(buildInitialForm(founderEditing.profile));
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const updateForm = (updates: Partial<FounderIdentityDrilldownForm>) => setForm((current) => ({ ...current, ...updates }));

  useEffect(() => {
    if (!isEditing) return;
    /* eslint-disable react-hooks/set-state-in-effect -- entering edit mode should load the latest profile values into the local form */
    setForm(buildInitialForm(founderEditing.profile));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [founderEditing.profile, isEditing]);

  async function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file) return;

    try {
      founderEditing.publishStatusMessage("Preparing founder photo…");
      const founderImageUrl = await prepareFounderIdentityImageDataUrl(file);
      updateForm({ founderImageUrl });
      founderEditing.publishStatusMessage("Founder photo ready to save.");
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to prepare founder photo.",
      );
    }
  }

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
          title="Founder identity"
          editing={isEditing}
          canEdit={founderEditing.canEdit}
          onEdit={() => founderEditing.openWidgetEditor("founder_identity")}
          onCancel={founderEditing.closeWidgetEditor}
        />
      </div>

      {isEditing && founderEditing.profile ? (
        <FounderIdentityDrilldownEditor
          form={form}
          founderNameFallback={widget.defaultState.founderName}
          imageInputRef={imageInputRef}
          initials={widget.drilldownState.initials}
          isSaving={founderEditing.savingWidgetId === "founder_identity"}
          onAvatarFileChange={handleAvatarFileChange}
          onRemoveImage={() => updateForm({ founderImageUrl: "" })}
          onSave={() => {
            void founderEditing.saveWidget({
              widgetId: "founder_identity",
              updates: form,
              successMessage: "Founder identity updated.",
            });
          }}
          onUpdate={updateForm}
        />
      ) : (
        <FounderIdentityDrilldownReadOnly widget={widget} onSocialOpen={(social) => {
          void dispatchInteraction({
            interaction: "social_opened",
            payload: {
              kind: social.kind,
              label: social.label,
              href: social.href,
            },
          });
        }} />
      )}
    </WidgetChrome>
  );
}
