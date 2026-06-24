import {
  getAcceleratorTemporalClient,
  startAcceleratorDocumentExtractionTemporalWorkflow,
  type AcceleratorDocumentExtractionTemporalInput,
  type AcceleratorTemporalClientLike,
} from "@/lib/accelerator/orchestration/temporal/client";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export type AcceleratorDocumentExtractionTemporalMode = "disabled" | "required";

export class AcceleratorDocumentExtractionTemporalStartError extends Error {
  retryable = true;
  status = 503;

  constructor(message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = "AcceleratorDocumentExtractionTemporalStartError";
    if (options && "cause" in options) {
      (this as Error & { cause?: unknown }).cause = options.cause;
    }
  }
}

export type StartAcceleratorDocumentExtractionTemporalWorkflowArgs = Omit<
  AcceleratorDocumentExtractionTemporalInput,
  "inputHash"
> & {
  fields: readonly Record<string, unknown>[];
  inputHash?: string;
  mode?: AcceleratorDocumentExtractionTemporalMode;
  temporalClient?: AcceleratorTemporalClientLike | null;
};

export async function startAcceleratorDocumentExtractionRunTemporalWorkflow(
  args: StartAcceleratorDocumentExtractionTemporalWorkflowArgs,
) {
  const mode = args.mode ?? resolveAcceleratorDocumentExtractionTemporalMode();
  if (mode === "disabled") return null;

  const input = buildAcceleratorDocumentExtractionTemporalInput(args);
  try {
    const client = args.temporalClient ?? await getAcceleratorTemporalClient();
    return startAcceleratorDocumentExtractionTemporalWorkflow({ client, input });
  } catch (error) {
    throw new AcceleratorDocumentExtractionTemporalStartError(
      "Extraction run was saved, but the Temporal document extraction workflow did not start.",
      { cause: error },
    );
  }
}

export function resolveAcceleratorDocumentExtractionTemporalMode(
  env: Record<string, string | undefined> = process.env,
): AcceleratorDocumentExtractionTemporalMode {
  const value = (
    env.ACCELERATOR_DOCUMENT_EXTRACTION_TEMPORAL_MODE
    ?? env.ACCELERATOR_TEMPORAL_DOCUMENT_EXTRACTION_MODE
    ?? ""
  ).trim().toLowerCase();

  if (["0", "false", "off", "disabled"].includes(value)) return "disabled";
  if (["1", "true", "on", "enabled", "required"].includes(value)) return "required";
  return env.NODE_ENV === "production" ? "required" : "disabled";
}

function buildAcceleratorDocumentExtractionTemporalInput(
  args: StartAcceleratorDocumentExtractionTemporalWorkflowArgs,
): AcceleratorDocumentExtractionTemporalInput {
  return {
    actorId: args.actorId,
    documentAssetId: args.documentAssetId,
    extractionRunId: args.extractionRunId,
    extractionSchemaId: args.extractionSchemaId,
    inputHash: args.inputHash ?? hashAcceleratorPrimitiveValue({
      documentAssetId: args.documentAssetId,
      extractionSchemaId: args.extractionSchemaId,
      fields: args.fields,
      managedObjectId: args.managedObjectId,
      memberId: args.memberId,
      schemaVersion: args.schemaVersion,
      tenantId: args.tenantId,
    }),
    managedObjectId: args.managedObjectId,
    memberId: args.memberId,
    portalId: args.portalId,
    schemaVersion: args.schemaVersion,
    sourceEventId: args.sourceEventId,
    tenantId: args.tenantId,
  };
}
