"use client";

import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import type { FounderBackgroundEntry } from "@/lib/accelerator/founder-background";
import {
  buildFounderNoteFieldUpdate,
  getFounderNoteField,
  type FounderNoteFieldId,
} from "./founder-note-feature";
import { buildFounderNoteSurfaceModel } from "./founder-note-surface-model";
import { FounderNoteSurfaceView } from "./FounderNoteSurfaceView";

type FounderNoteSurfaceProps = {
  cohortLabel?: string | null;
  developmentGoalsFallback: readonly string[];
  focusLabel?: string | null;
  founderEmailFallback?: string | null;
  founderLinkFallback?: string | null;
  foundedLabel?: string | null;
  founderLocationFallback: string | null;
  founderNoteFallback: string | null;
  founderNameFallback: string | null;
  founderRoleFallback: string | null;
  lookingForFallback: string | null;
  mentorLabel?: string | null;
  stageLabel?: string | null;
  strengthsFallback: readonly string[];
  teamLabel?: string | null;
  variant: "sidebar" | "workspace";
  websiteFallback?: string | null;
};

type FounderProfileValue = string | FounderBackgroundEntry[];

export function FounderNoteSurface({
  cohortLabel = null,
  developmentGoalsFallback,
  focusLabel = null,
  founderEmailFallback = null,
  founderLinkFallback = null,
  foundedLabel = null,
  founderLocationFallback,
  founderNameFallback,
  founderNoteFallback,
  founderRoleFallback,
  lookingForFallback,
  mentorLabel = null,
  stageLabel = null,
  strengthsFallback,
  teamLabel = null,
  variant,
  websiteFallback = null,
}: FounderNoteSurfaceProps) {
  const founderEditing = useFounderPortalEditing();

  async function saveField<T extends FounderProfileValue>(fieldId: FounderNoteFieldId, value: T) {
    const field = getFounderNoteField(fieldId);
    const update = buildFounderNoteFieldUpdate(field, value);
    await founderEditing.saveWidget({ ...update, successMessage: field.successMessage });
  }

  const model = buildFounderNoteSurfaceModel({
    canEdit: founderEditing.canEdit,
    cohortLabel,
    developmentGoalsFallback,
    focusLabel,
    founderEmailFallback,
    founderLinkFallback,
    foundedLabel,
    founderLocationFallback,
    founderNameFallback,
    founderNoteFallback,
    founderRoleFallback,
    lookingForFallback,
    mentorLabel,
    profile: founderEditing.profile,
    saveField,
    savingWidgetId: founderEditing.savingWidgetId,
    stageLabel,
    strengthsFallback,
    teamLabel,
    websiteFallback,
  });

  return <FounderNoteSurfaceView {...model} variant={variant} />;
}
