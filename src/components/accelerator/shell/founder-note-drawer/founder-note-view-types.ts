import type { FounderBackgroundEntry } from "@/lib/accelerator/founder-background";

export type FounderNoteFact = {
  label: string;
  value: string;
};

export type FounderNoteLink = {
  href: string | null;
  label: string;
  value: string;
};

export type TextFieldController = {
  label: string;
  multiline?: boolean;
  placeholder: string;
  rows?: number;
  save: (value: string) => Promise<void>;
  saving: boolean;
  value: string;
};

export type BackgroundFieldController = {
  label: string;
  placeholder: string;
  save: (value: FounderBackgroundEntry[]) => Promise<void>;
  saving: boolean;
  value: FounderBackgroundEntry[];
};

export type FounderNoteSurfaceViewProps = {
  canEdit: boolean;
  cohortLabel: string | null;
  aboutField: TextFieldController;
  developmentField: TextFieldController;
  educationField: BackgroundFieldController;
  experienceField: BackgroundFieldController;
  facts: FounderNoteFact[];
  links: FounderNoteLink[];
  locationField: TextFieldController;
  lookingForField: TextFieldController;
  nameField: TextFieldController;
  roleField: TextFieldController;
  stageLabel: string | null;
  strengthsField: TextFieldController;
  variant: "sidebar" | "workspace";
};
