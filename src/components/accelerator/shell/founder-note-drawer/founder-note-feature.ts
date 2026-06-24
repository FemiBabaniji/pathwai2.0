import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import { FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS } from "@/lib/accelerator/portfolio/reducer-draft";
import { resolveAcceleratorRecordFieldDefinition } from "@/lib/accelerator/records/canonical-fields";

type FounderNoteDraftKey =
  | "founderName"
  | "founderRole"
  | "founderLocation"
  | "founderBio"
  | "founderExperience"
  | "founderEducation"
  | "qualitiesContext"
  | "strengths"
  | "personalDevelopmentGoals";

export type FounderNoteFieldId =
  | "founderName"
  | "founderRole"
  | "founderLocation"
  | "founderBio"
  | "founderExperience"
  | "founderEducation"
  | "lookingFor"
  | "strengths"
  | "development";

type FounderNoteFieldSpec = {
  id: FounderNoteFieldId;
  draftKey: FounderNoteDraftKey;
  multiline?: boolean;
  placeholder: string;
  rows?: number;
  successMessage: string;
  uiLabel: string;
  widgetId: FounderEditableWidgetId;
};

export type FounderNoteFieldDefinition = FounderNoteFieldSpec & {
  canonicalLabel: string;
  canonicalPath: string;
};

const FIELD_SPECS: readonly FounderNoteFieldSpec[] = [
  {
    id: "founderName",
    draftKey: "founderName",
    placeholder: "Add founder name",
    successMessage: "Founder name updated.",
    uiLabel: "Name",
    widgetId: "founder_identity",
  },
  {
    id: "founderRole",
    draftKey: "founderRole",
    placeholder: "Add role, company, or present context",
    successMessage: "Founder role updated.",
    uiLabel: "Role",
    widgetId: "founder_identity",
  },
  {
    id: "founderLocation",
    draftKey: "founderLocation",
    placeholder: "Add founder location",
    successMessage: "Founder location updated.",
    uiLabel: "Location",
    widgetId: "founder_identity",
  },
  {
    id: "founderBio",
    draftKey: "founderBio",
    multiline: true,
    placeholder: "Add founder note",
    rows: 8,
    successMessage: "Founder note updated.",
    uiLabel: "About",
    widgetId: "founder_snapshot",
  },
  {
    id: "founderExperience",
    draftKey: "founderExperience",
    multiline: true,
    placeholder: "Add founder experience",
    successMessage: "Founder experience updated.",
    uiLabel: "Experience",
    widgetId: "founder_snapshot",
  },
  {
    id: "founderEducation",
    draftKey: "founderEducation",
    multiline: true,
    placeholder: "Add founder education",
    successMessage: "Founder education updated.",
    uiLabel: "Education",
    widgetId: "founder_snapshot",
  },
  {
    id: "lookingFor",
    draftKey: "qualitiesContext",
    multiline: true,
    placeholder: "Add what they are looking for",
    rows: 4,
    successMessage: "Founder support context updated.",
    uiLabel: "Looking for",
    widgetId: "open_to",
  },
  {
    id: "strengths",
    draftKey: "strengths",
    multiline: true,
    placeholder: "Add strengths",
    rows: 4,
    successMessage: "Founder strengths updated.",
    uiLabel: "Strengths",
    widgetId: "founder_snapshot",
  },
  {
    id: "development",
    draftKey: "personalDevelopmentGoals",
    multiline: true,
    placeholder: "Add development goals",
    rows: 4,
    successMessage: "Founder development goals updated.",
    uiLabel: "Development",
    widgetId: "open_to",
  },
] as const;

function buildFieldDefinition(spec: FounderNoteFieldSpec): FounderNoteFieldDefinition {
  const canonicalPath = FOUNDER_DRAFT_KEY_TO_CANONICAL_PATHS[spec.draftKey][0] ?? spec.draftKey;
  const canonicalDefinition = resolveAcceleratorRecordFieldDefinition(canonicalPath);

  return {
    ...spec,
    canonicalLabel: canonicalDefinition?.label ?? spec.uiLabel,
    canonicalPath,
  };
}

export const FOUNDER_NOTE_FIELDS = Object.freeze(
  Object.fromEntries(
    FIELD_SPECS.map((spec) => {
      const definition = buildFieldDefinition(spec);
      return [definition.id, definition];
    }),
  ) as Record<FounderNoteFieldId, FounderNoteFieldDefinition>,
);

export function getFounderNoteField(id: FounderNoteFieldId) {
  return FOUNDER_NOTE_FIELDS[id];
}

export function buildFounderNoteFieldUpdate(
  field: FounderNoteFieldDefinition,
  value: FounderProfileDraft[FounderNoteDraftKey],
): Pick<{ widgetId: FounderEditableWidgetId; updates: Partial<FounderProfileDraft> }, "widgetId" | "updates"> {
  return {
    widgetId: field.widgetId,
    updates: {
      [field.draftKey]: value,
    } as Partial<FounderProfileDraft>,
  };
}
