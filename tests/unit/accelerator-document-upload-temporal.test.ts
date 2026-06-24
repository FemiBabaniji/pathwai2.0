import { describe, expect, it, vi } from "vitest";
import { startAcceleratorDocumentUploadTemporalWorkflow } from "@/lib/public-runtime/accelerator/documents/upload-temporal";
import { ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW } from "@/lib/accelerator/orchestration/temporal/contracts";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const uploadArgs = {
  actorId: "operator-1",
  contentHash: "content-hash-1",
  fileRef: "/api/t/portal/mipad/founder-profile/document-access?path=deck.pdf",
  processingFileRef: "https://signed.example.com/deck.pdf",
  resource: {
    label: "Investor deck",
    href: "/api/t/portal/mipad/founder-profile/document-access?path=deck.pdf",
    kind: "deck",
    portalGroup: "pitch_investor",
  },
  tenantId: "11111111-1111-4111-8111-111111111111",
  portalId: "33333333-3333-4333-8333-333333333333",
  updatedAt: "2026-05-16T00:00:00.000Z",
  upload: {
    fileName: "deck.pdf",
    mimeType: "application/pdf",
    storagePath: "engagements/mipad/documents/deck.pdf",
  },
} as const;

describe("accelerator document upload Temporal start", () => {
  it("records a source event and starts document ingestion when required", async () => {
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    const start = vi.fn().mockResolvedValue({
      workflowId: "workflow-1",
      firstExecutionRunId: "run-1",
    });

    const result = await startAcceleratorDocumentUploadTemporalWorkflow({
      ...uploadArgs,
      db: db as never,
      mode: "required",
      temporalClient: { workflow: { start } },
    });

    const sourceEventWrite = findQuery(db.queries, "accelerator_source_events", "upsert");
    expect(sourceEventWrite?.values).toMatchObject({
      tenant_id: uploadArgs.tenantId,
      portal_id: uploadArgs.portalId,
      source_kind: "document_upload",
      source_connector_id: "founder_document_upload",
      raw_payload_ref: `storage:${uploadArgs.upload.storagePath}`,
    });
    expect(start).toHaveBeenCalledWith(ACCELERATOR_DOCUMENT_INGESTION_TEMPORAL_WORKER_WORKFLOW, expect.objectContaining({
      taskQueue: "accelerator-primitives",
      args: [expect.objectContaining({
        tenantId: uploadArgs.tenantId,
        portalId: uploadArgs.portalId,
        fileRef: uploadArgs.fileRef,
        processingFileRef: uploadArgs.processingFileRef,
        contentHash: uploadArgs.contentHash,
        storagePath: uploadArgs.upload.storagePath,
        accessPolicySnapshot: expect.objectContaining({ scope: "portal" }),
      })],
    }));
    expect(result).toMatchObject({ workflowId: "workflow-1", runId: "run-1" });
  });

  it("does not silently start workflows when document Temporal mode is disabled", async () => {
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    const start = vi.fn();

    const result = await startAcceleratorDocumentUploadTemporalWorkflow({
      ...uploadArgs,
      db: db as never,
      mode: "disabled",
      temporalClient: { workflow: { start } },
    });

    expect(result).toBeNull();
    expect(db.queries).toEqual([]);
    expect(start).not.toHaveBeenCalled();
  });

  it("returns a retryable operational error when required Temporal start fails", async () => {
    const db = createSupabaseMock(() => ({ data: null, error: null }));
    const start = vi.fn().mockRejectedValue(new Error("Temporal unavailable"));

    await expect(startAcceleratorDocumentUploadTemporalWorkflow({
      ...uploadArgs,
      db: db as never,
      mode: "required",
      temporalClient: { workflow: { start } },
    })).rejects.toMatchObject({
      name: "AcceleratorDocumentUploadTemporalStartError",
      retryable: true,
      status: 503,
    });
  });
});
