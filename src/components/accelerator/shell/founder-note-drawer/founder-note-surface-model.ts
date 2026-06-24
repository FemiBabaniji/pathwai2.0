import type { FounderBackgroundEntry } from "@/lib/accelerator/founder-background";
import type { FounderEditableWidgetId, FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type { FounderNoteFieldId } from "./founder-note-feature";
import { getFounderNoteField } from "./founder-note-feature";
import {
  cleanText,
  compactValues,
  formatLinkDisplayValue,
  labelForProfileLink,
  readListText,
  readSummaryText,
} from "./founder-note-drawer-utils";
import type { FounderNoteSurfaceViewProps } from "./founder-note-view-types";

type FounderProfileValue = string | FounderBackgroundEntry[];

type FounderNoteSurfaceModelArgs = {
  canEdit: boolean;
  cohortLabel: string | null;
  developmentGoalsFallback: readonly string[];
  focusLabel: string | null;
  founderEmailFallback: string | null;
  founderLinkFallback: string | null;
  founderLocationFallback: string | null;
  founderNameFallback: string | null;
  founderNoteFallback: string | null;
  founderRoleFallback: string | null;
  foundedLabel: string | null;
  lookingForFallback: string | null;
  mentorLabel: string | null;
  profile: FounderProfileDraft | null;
  saveField: <T extends FounderProfileValue>(fieldId: FounderNoteFieldId, value: T) => Promise<void>;
  savingWidgetId: FounderEditableWidgetId | null;
  stageLabel: string | null;
  strengthsFallback: readonly string[];
  teamLabel: string | null;
  websiteFallback: string | null;
};

function buildController<T extends FounderProfileValue>(args: {
  fieldId: FounderNoteFieldId;
  saveField: FounderNoteSurfaceModelArgs["saveField"];
  savingWidgetId: FounderEditableWidgetId | null;
  value: T;
}) {
  const field = getFounderNoteField(args.fieldId);

  return {
    label: field.uiLabel,
    multiline: field.multiline,
    placeholder: field.placeholder,
    rows: field.rows,
    save: (value: T) => args.saveField(field.id, value),
    saving: args.savingWidgetId === field.widgetId,
    value: args.value,
  };
}

export function buildFounderNoteSurfaceModel(args: FounderNoteSurfaceModelArgs): Omit<FounderNoteSurfaceViewProps, "variant"> {
  const founderName = cleanText(args.profile?.founderName) || cleanText(args.founderNameFallback) || "Founder name";
  const founderRole = cleanText(args.profile?.founderRole) || cleanText(args.founderRoleFallback);
  const founderLocation = cleanText(args.profile?.founderLocation) || cleanText(args.founderLocationFallback);
  const founderBio = args.profile?.founderBio ?? args.founderNoteFallback ?? "";
  const founderExperience = args.profile?.founderExperience ?? [];
  const founderEducation = args.profile?.founderEducation ?? [];
  const lookingFor = readSummaryText(args.profile?.qualitiesContext, args.lookingForFallback ? [args.lookingForFallback] : []);
  const strengths = readListText(args.profile?.strengths, args.strengthsFallback);
  const development = readListText(args.profile?.personalDevelopmentGoals, args.developmentGoalsFallback);

  return {
    canEdit: args.canEdit,
    cohortLabel: args.cohortLabel,
    aboutField: buildController({ fieldId: "founderBio", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: founderBio }),
    developmentField: buildController({ fieldId: "development", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: development }),
    educationField: buildController({ fieldId: "founderEducation", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: founderEducation }),
    experienceField: buildController({ fieldId: "founderExperience", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: founderExperience }),
    facts: compactValues([
      args.stageLabel ? { label: "Stage", value: args.stageLabel } : null,
      args.focusLabel ? { label: "Focus", value: args.focusLabel } : null,
      args.foundedLabel ? { label: "Founded", value: args.foundedLabel } : null,
      args.teamLabel ? { label: "Team", value: args.teamLabel } : null,
      args.mentorLabel ? { label: "Mentor", value: args.mentorLabel } : null,
    ]),
    links: compactValues([
      args.websiteFallback ? { label: "Website", value: formatLinkDisplayValue(args.websiteFallback), href: args.websiteFallback } : null,
      args.founderLinkFallback ? { label: labelForProfileLink(args.founderLinkFallback), value: formatLinkDisplayValue(args.founderLinkFallback), href: args.founderLinkFallback } : null,
      args.founderEmailFallback ? { label: "Email", value: formatLinkDisplayValue(args.founderEmailFallback), href: args.founderEmailFallback } : null,
    ]),
    locationField: buildController({ fieldId: "founderLocation", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: founderLocation }),
    lookingForField: buildController({ fieldId: "lookingFor", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: lookingFor }),
    nameField: buildController({ fieldId: "founderName", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: founderName }),
    roleField: buildController({ fieldId: "founderRole", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: founderRole }),
    stageLabel: args.stageLabel,
    strengthsField: buildController({ fieldId: "strengths", saveField: args.saveField, savingWidgetId: args.savingWidgetId, value: strengths }),
  };
}
