export type JsonRecord = Record<string, unknown>;

export type ImmigrationPortalAssistFieldOption = {
  value: string;
  text: string;
};

export type ImmigrationPortalAssistFieldInput = {
  fieldKey: string;
  label: string;
  type: string;
  section?: string | null;
  nearby?: readonly string[];
  maxLength?: number | null;
  options?: readonly ImmigrationPortalAssistFieldOption[];
};

export type ImmigrationPortalAssistSuggestionSource = {
  type: string;
  label: string | null;
  committedAt: string | null;
  sourceQuestionId?: string | null;
  sourceDocumentName?: string | null;
};

export type ImmigrationPortalAssistSuggestion = {
  fieldKey: string;
  label: string;
  canonicalPath: string;
  value: string;
  displayValue: string;
  confidence: number;
  warning: string | null;
  source: ImmigrationPortalAssistSuggestionSource;
};

export type ImmigrationPortalAssistResolveResult = {
  sessionId: string;
  portal: {
    id: string;
    matterId: string;
    displayName: string;
    clientName: string | null;
    fileNumber: string | null;
  };
  suggestions: readonly ImmigrationPortalAssistSuggestion[];
  unmatchedFields: readonly string[];
};
