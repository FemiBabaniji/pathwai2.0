import { defineQuery, setHandler, upsertSearchAttributes } from "@temporalio/workflow";
import type { AcceleratorDocumentExtractionTemporalInput } from "./contracts";
import { computeActivities, projectionActivities } from "./workflow-activity-proxies";
import { classifyTemporalFailure } from "./workflow-failure-class";

type AcceleratorDocumentExtractionWorkflowState = {
  workflowType: string;
  status: "started" | "running" | "completed" | "failed";
  currentStep: string;
  signals: readonly string[];
  primitiveRunId: string | null;
  projectionFreshnessAt: string | null;
};

const currentStateQuery = defineQuery<AcceleratorDocumentExtractionWorkflowState>("current_orchestration_state");
const extractionResultQuery = defineQuery<Record<string, unknown> | null>("extraction_result");

export async function acceleratorWorkflowDocumentExtraction(
  input: AcceleratorDocumentExtractionTemporalInput,
) {
  const state: AcceleratorDocumentExtractionWorkflowState = {
    workflowType: "accelerator.workflow.document_extraction",
    status: "started",
    currentStep: "run_document_extraction",
    signals: [],
    primitiveRunId: null,
    projectionFreshnessAt: null,
  };
  setHandler(currentStateQuery, () => state);
  let extractionResult: Record<string, unknown> | null = null;
  setHandler(extractionResultQuery, () => extractionResult);

  try {
    state.status = "running";
    upsertSearchAttributes({
      sourceEventId: [input.sourceEventId ?? input.extractionRunId],
      objectId: [input.managedObjectId],
      failureClass: ["none"],
    });
    extractionResult = await computeActivities.run_document_extraction(input);
    state.currentStep = "completed";
    state.status = "completed";
    return {
      schema: "accelerator.temporal.document_extraction_workflow_result",
      version: 1,
      status: state.status,
      workflowType: state.workflowType,
      extractionRunId: input.extractionRunId,
      extractionSchemaId: input.extractionSchemaId,
      documentAssetId: input.documentAssetId,
      result: extractionResult,
    } as const;
  } catch (error) {
    state.status = "failed";
    const failureClass = classifyTemporalFailure(error, "document_extraction_failed", state.currentStep);
    upsertSearchAttributes({ failureClass: [failureClass] });
    try {
      await projectionActivities.mark_document_extraction_failed(input, failureClass);
    } catch {
      upsertSearchAttributes({ failureClass: ["document_extraction_failed"] });
    }
    throw error;
  }
}
