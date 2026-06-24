import type { JsonRecord } from "./types";

export type SmartIntakePdfWorkflowKind =
  | "xfa_dataset_pdf"
  | "acroform_pdf"
  | "validated_xfa_pdf"
  | "validated_barcode_pdf"
  | "manual_supporting_artifact"
  | "external_portal_exception";

export type SmartIntakePdfGenerationCapabilities = {
  workflowKind: SmartIntakePdfWorkflowKind;
  supportsAutomatedPdfGeneration: boolean;
  requiresValidationWorkflow: boolean;
  requires2dBarcode: boolean;
  requiresManualSignature: boolean;
  requiresPortalSubmission: boolean;
  notes: readonly string[];
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readBoolean(value: unknown) {
  return typeof value === "boolean" ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [] as string[];
  }

  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : {};
}

function defaultWorkflowKind(args: {
  workflowKind: string | null;
  supportsAutomatedPdfGeneration: boolean | null;
  requiresValidationWorkflow: boolean | null;
  requires2dBarcode: boolean | null;
}) : SmartIntakePdfWorkflowKind {
  if (
    args.workflowKind === "xfa_dataset_pdf"
    || args.workflowKind === "acroform_pdf"
    || args.workflowKind === "validated_xfa_pdf"
    || args.workflowKind === "validated_barcode_pdf"
    || args.workflowKind === "manual_supporting_artifact"
    || args.workflowKind === "external_portal_exception"
  ) {
    return args.workflowKind;
  }

  if (args.requires2dBarcode) {
    return "validated_barcode_pdf";
  }
  if (args.requiresValidationWorkflow) {
    return "validated_xfa_pdf";
  }
  if (args.supportsAutomatedPdfGeneration === false) {
    return "manual_supporting_artifact";
  }

  return "xfa_dataset_pdf";
}

export function readSmartIntakePdfGenerationCapabilities(ruleJson: unknown): SmartIntakePdfGenerationCapabilities {
  const record = readRecord(ruleJson);
  const workflowKind = defaultWorkflowKind({
    workflowKind: readString(record.pdfWorkflowKind),
    supportsAutomatedPdfGeneration: readBoolean(record.supportsAutomatedPdfGeneration),
    requiresValidationWorkflow: readBoolean(record.requiresValidationWorkflow),
    requires2dBarcode: readBoolean(record.requires2dBarcode),
  });

  const supportsAutomatedPdfGeneration = readBoolean(record.supportsAutomatedPdfGeneration)
    ?? (workflowKind === "xfa_dataset_pdf"
      || workflowKind === "validated_xfa_pdf"
      || workflowKind === "validated_barcode_pdf");

  const requiresValidationWorkflow = readBoolean(record.requiresValidationWorkflow)
    ?? (workflowKind === "validated_xfa_pdf" || workflowKind === "validated_barcode_pdf");

  const requires2dBarcode = readBoolean(record.requires2dBarcode)
    ?? workflowKind === "validated_barcode_pdf";

  const requiresManualSignature = readBoolean(record.requiresManualSignature) ?? false;
  const requiresPortalSubmission = readBoolean(record.requiresPortalSubmission)
    ?? workflowKind === "external_portal_exception";

  return {
    workflowKind,
    supportsAutomatedPdfGeneration,
    requiresValidationWorkflow,
    requires2dBarcode,
    requiresManualSignature,
    requiresPortalSubmission,
    notes: readStringArray(record.capabilityNotes),
  };
}

export function buildSmartIntakePdfGenerationRuleJson(args: {
  base?: JsonRecord | null;
  patch?: JsonRecord | null;
  capabilities: SmartIntakePdfGenerationCapabilities;
}) : JsonRecord {
  const base = readRecord(args.base);
  const patch = readRecord(args.patch);

  return {
    ...base,
    ...patch,
    pdfWorkflowKind: args.capabilities.workflowKind,
    supportsAutomatedPdfGeneration: args.capabilities.supportsAutomatedPdfGeneration,
    requiresValidationWorkflow: args.capabilities.requiresValidationWorkflow,
    requires2dBarcode: args.capabilities.requires2dBarcode,
    requiresManualSignature: args.capabilities.requiresManualSignature,
    requiresPortalSubmission: args.capabilities.requiresPortalSubmission,
    capabilityNotes: [...args.capabilities.notes],
  };
}
