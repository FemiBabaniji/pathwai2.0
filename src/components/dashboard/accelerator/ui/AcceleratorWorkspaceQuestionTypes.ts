export type AcceleratorWorkspaceQuestionTypeId =
  | "file_upload"
  | "image_upload"
  | "long_text"
  | "multi_select"
  | "number"
  | "repeating"
  | "select"
  | "short_text"
  | "tag_picker"
  | "time_series"
  | "unresolved"
  | "url_list";

export type AcceleratorWorkspaceQuestionTypeDefinition = {
  answerMockVariant: string;
  id: AcceleratorWorkspaceQuestionTypeId;
  label: string;
  validationLabel: string;
};

export type AcceleratorWorkspaceQuestionCopy = {
  helper: string;
  prompt: string;
};

export const acceleratorWorkspaceQuestionTypeLibrary = [
  {
    answerMockVariant: "long-text",
    id: "long_text",
    label: "long text",
    validationLabel: "80-600 chars",
  },
  {
    answerMockVariant: "image",
    id: "image_upload",
    label: "image upload",
    validationLabel: "JPG / PNG",
  },
  {
    answerMockVariant: "upload",
    id: "file_upload",
    label: "file upload",
    validationLabel: "file required",
  },
  {
    answerMockVariant: "url",
    id: "url_list",
    label: "url list",
    validationLabel: "valid URLs",
  },
  {
    answerMockVariant: "select",
    id: "select",
    label: "select",
    validationLabel: "single choice",
  },
  {
    answerMockVariant: "number",
    id: "number",
    label: "number",
    validationLabel: "numeric",
  },
  {
    answerMockVariant: "time-series",
    id: "time_series",
    label: "time series",
    validationLabel: "6 periods",
  },
  {
    answerMockVariant: "repeating",
    id: "repeating",
    label: "repeating",
    validationLabel: "standard",
  },
  {
    answerMockVariant: "tag-picker",
    id: "tag_picker",
    label: "tag picker",
    validationLabel: "multi-select",
  },
  {
    answerMockVariant: "multi-select",
    id: "multi_select",
    label: "multi-select",
    validationLabel: "multi-select",
  },
  {
    answerMockVariant: "short-text",
    id: "short_text",
    label: "short text",
    validationLabel: "standard",
  },
  {
    answerMockVariant: "unresolved",
    id: "unresolved",
    label: "needs metadata",
    validationLabel: "missing type contract",
  },
] as const satisfies readonly AcceleratorWorkspaceQuestionTypeDefinition[];

export function getAcceleratorWorkspaceQuestionType(
  typeId: AcceleratorWorkspaceQuestionTypeId,
): AcceleratorWorkspaceQuestionTypeDefinition {
  return acceleratorWorkspaceQuestionTypeLibrary.find((type) => type.id === typeId)
    ?? acceleratorWorkspaceQuestionTypeLibrary.find((type) => type.id === "unresolved")
    ?? acceleratorWorkspaceQuestionTypeLibrary[acceleratorWorkspaceQuestionTypeLibrary.length - 1];
}
