import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  uploadEngagementFileMock,
  getEngagementFileUrlMock,
  syncImmigrationDocumentCanonicalAnswersMock,
  buildDocumentCanonicalAnswerWritesMock,
  ensureImmigrationWorkspaceSeedForPortalMock,
  loadImmigrationWorkspacePublicSnapshotMock,
  analyzeImmigrationWorkspaceDocumentMock,
  processImmigrationDocumentContextMock,
} = vi.hoisted(() => ({
  uploadEngagementFileMock: vi.fn(),
  getEngagementFileUrlMock: vi.fn(),
  syncImmigrationDocumentCanonicalAnswersMock: vi.fn(),
  buildDocumentCanonicalAnswerWritesMock: vi.fn(),
  ensureImmigrationWorkspaceSeedForPortalMock: vi.fn(),
  loadImmigrationWorkspacePublicSnapshotMock: vi.fn(),
  analyzeImmigrationWorkspaceDocumentMock: vi.fn(),
  processImmigrationDocumentContextMock: vi.fn(),
}));

vi.mock("@/lib/engagement/storage", () => ({
  uploadEngagementFile: uploadEngagementFileMock,
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

vi.mock("@/lib/immigration/smart-intakes/canonical-answer-service", () => ({
  buildDocumentCanonicalAnswerWrites: buildDocumentCanonicalAnswerWritesMock,
  syncImmigrationDocumentCanonicalAnswers: syncImmigrationDocumentCanonicalAnswersMock,
  syncImmigrationQuestionnaireCanonicalAnswers: vi.fn(),
}));

vi.mock("@/lib/immigration/workspace/service", () => ({
  ensureImmigrationWorkspaceSeedForPortal: ensureImmigrationWorkspaceSeedForPortalMock,
  loadImmigrationWorkspacePublicSnapshot: loadImmigrationWorkspacePublicSnapshotMock,
  seedImmigrationWorkspaceForPortal: vi.fn(),
}));

vi.mock("@/lib/immigration/workspace/document-extraction", () => ({
  analyzeImmigrationWorkspaceDocument: analyzeImmigrationWorkspaceDocumentMock,
  normalizeImmigrationWorkspaceDocumentClassification: (value: unknown) => {
    if (typeof value !== "string") {
      return null;
    }
    const normalized = value.trim().toLowerCase();
    if (normalized === "proof_of_funds") {
      return "financial_proof";
    }
    return normalized === "passport"
      || normalized === "police_certificate"
      || normalized === "financial_proof"
      || normalized === "id_document"
      || normalized === "immigration_form"
      || normalized === "supporting_document"
      ? normalized
      : null;
  },
}));

vi.mock("@/lib/immigration/document-context", () => ({
  processImmigrationDocumentContext: processImmigrationDocumentContextMock,
}));

import { uploadImmigrationOperatorWorkspaceDocument } from "@/lib/immigration/workspace/write-service";

type QueryFilter = (row: Record<string, unknown>) => boolean;

class FakeQuery {
  private readonly filters: QueryFilter[] = [];
  private action: "select" | "update" | "insert" = "select";
  private patch: Record<string, unknown> | null = null;
  private insertPayload: Record<string, unknown>[] = [];

  constructor(
    private readonly tableName: string,
    private readonly tables: Record<string, Record<string, unknown>[]>,
  ) {}

  select() {
    return this;
  }

  insert(payload: Record<string, unknown> | Record<string, unknown>[]) {
    this.action = "insert";
    this.insertPayload = Array.isArray(payload) ? payload : [payload];
    return this;
  }

  update(patch: Record<string, unknown>) {
    this.action = "update";
    this.patch = patch;
    return this;
  }

  eq(column: string, value: unknown) {
    this.filters.push((row) => row[column] === value);
    return this;
  }

  in(column: string, values: readonly unknown[]) {
    const allowed = new Set(values);
    this.filters.push((row) => allowed.has(row[column]));
    return this;
  }

  async maybeSingle() {
    const rows = this.getRows();
    return {
      data: rows[0] ?? null,
      error: null,
    };
  }

  async single() {
    const rows = this.execute().data;
    return {
      data: rows[0] ?? null,
      error: null,
    };
  }

  then(resolve: (value: { data: Record<string, unknown>[]; error: null }) => unknown) {
    resolve(this.execute());
  }

  private getRows() {
    return [...(this.tables[this.tableName] ?? [])].filter((row) => this.filters.every((filter) => filter(row)));
  }

  private execute() {
    if (this.action === "insert") {
      const table = this.tables[this.tableName] ?? [];
      const insertedRows = this.insertPayload.map((row, index) => ({
        id: row.id ?? `${this.tableName}-${table.length + index + 1}`,
        ...row,
      }));
      table.push(...insertedRows);
      this.tables[this.tableName] = table;
      return { data: insertedRows, error: null };
    }

    if (this.action === "update") {
      const rows = this.getRows();
      rows.forEach((row) => {
        Object.assign(row, this.patch ?? {});
      });
      return { data: rows, error: null };
    }

    return {
      data: this.getRows(),
      error: null,
    };
  }
}

function createFakeDb(tables: Record<string, Record<string, unknown>[]>) {
  return {
    from(tableName: string) {
      return new FakeQuery(tableName, tables);
    },
  };
}

describe("immigration operator document upload", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    ensureImmigrationWorkspaceSeedForPortalMock.mockResolvedValue(true);
    uploadEngagementFileMock.mockResolvedValue({
      storagePath: "engagements/portal-1/documents/amara-okafor-resume.pdf",
      fileName: "amara-okafor-resume.pdf",
      mimeType: "application/pdf",
    });
    getEngagementFileUrlMock.mockResolvedValue("/api/i/portal/chinedu-okafor-immigration-workspace/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Famara-okafor-resume.pdf");
    analyzeImmigrationWorkspaceDocumentMock.mockResolvedValue({
      classification: "supporting_document",
      classificationHint: "supporting_document",
      inferredClassification: null,
      sourceKind: "pdf",
      extractionMethod: "text",
      extractedTitle: "Amara Okafor Resume",
      extractedText: "Senior product manager with cross-border mobility experience.",
      derivedFields: {
        classification: "supporting_document",
        canonicalAnswers: [],
        structuredFields: {
          summary: "Senior product manager with cross-border mobility experience.",
        },
      },
      confidence: 0.91,
      issuingCountry: null,
      issuedAt: null,
      expiresAt: null,
      canonicalAnswerCount: 0,
    });
    syncImmigrationDocumentCanonicalAnswersMock.mockResolvedValue([]);
    processImmigrationDocumentContextMock.mockResolvedValue({
      contextId: "context-1",
      status: "ready",
      chunkCount: 3,
      contentHash: "hash-1",
      sourceKind: "pdf",
    });
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue(null);
  });

  it("indexes consultant-uploaded supporting documents into matter context immediately", async () => {
    const tables = {
      immigration_matters: [
        {
          id: "matter-1",
          portal_id: "portal-1",
          tenant_id: "tenant-1",
          owner_user_id: "user-1",
        },
      ],
      immigration_requests: [],
      immigration_documents: [],
      immigration_review_tasks: [],
      immigration_ai_artifacts: [],
      immigration_activity_events: [],
    } satisfies Record<string, Record<string, unknown>[]>;
    const db = createFakeDb(tables);

    const result = await uploadImmigrationOperatorWorkspaceDocument({
      db: db as never,
      portalId: "portal-1",
      tenantId: "tenant-1",
      actorUserId: "user-1",
      actorLabel: "admin@example.com",
      file: new File(["resume"], "amara-okafor-resume.pdf", { type: "application/pdf" }),
      personId: "person-2",
      stageKey: "profile_preparation",
      label: "Amara Okafor resume",
      classification: "supporting_document",
    });

    expect(result).toMatchObject({
      ok: true,
      result: {
        documentId: "immigration_documents-1",
        requestId: null,
        document: null,
        portalState: null,
      },
    });
    expect(processImmigrationDocumentContextMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      portalId: "portal-1",
      matterId: "matter-1",
      personId: "person-2",
      sourceDocumentId: "immigration_documents-1",
      fileRef: "/api/i/portal/chinedu-okafor-immigration-workspace/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Famara-okafor-resume.pdf",
      label: "Amara Okafor resume",
      contentType: "application/pdf",
      documentClassification: "supporting_document",
      portalGroup: null,
      contentOrigin: "upload",
    });
    expect(syncImmigrationDocumentCanonicalAnswersMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      matterId: "matter-1",
      personId: "person-2",
      documentId: "immigration_documents-1",
      confirmationState: "unconfirmed",
    }));

    expect(tables.immigration_ai_artifacts).toEqual([
      expect.objectContaining({
        document_id: "immigration_documents-1",
        artifact_type: "document_intake",
        output_json: expect.objectContaining({
          classification: "supporting_document",
          canonicalAnswerCount: 0,
          contextChunkCount: 3,
          contextDocumentIndexed: true,
        }),
      }),
    ]);
    expect(tables.immigration_activity_events).toEqual([
      expect.objectContaining({
        event_type: "operator_document_uploaded",
        document_id: "immigration_documents-1",
        payload_json: expect.objectContaining({
          classification: "supporting_document",
          contextChunkCount: 3,
        }),
      }),
    ]);
  });
});
