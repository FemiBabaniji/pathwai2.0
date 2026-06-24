import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  getPortalServiceRoleDbMock,
  createClientMock,
  withRequestObservabilityMock,
  loadImmigrationPortalEditingSessionMock,
  uploadImmigrationWorkspaceDocumentMock,
  uploadEngagementFileMock,
  getEngagementFileUrlMock,
  extractPdfTextMock,
  generateThumbnailMock,
  resolvePortfolioContextSourceMock,
  isImmigrationDocumentContextBudgetExceededErrorMock,
  processImmigrationDocumentContextMock,
  linkAcceleratorRecordDocumentContextMock,
  recordImmigrationDocumentGovernanceEventMock,
  applyPortfolioDocumentProcessingMutationMock,
  buildAcceleratorDocumentResourceMock,
  buildUpdatedAcceleratorPortalStateMock,
  applyAtomicAcceleratorPortalMutationMock,
} = vi.hoisted(() => ({
  getPortalServiceRoleDbMock: vi.fn(),
  createClientMock: vi.fn(),
  withRequestObservabilityMock: vi.fn(async (_context, handler: () => Promise<unknown>) => handler()),
  loadImmigrationPortalEditingSessionMock: vi.fn(),
  uploadImmigrationWorkspaceDocumentMock: vi.fn(),
  uploadEngagementFileMock: vi.fn(),
  getEngagementFileUrlMock: vi.fn(),
  extractPdfTextMock: vi.fn(),
  generateThumbnailMock: vi.fn(),
  resolvePortfolioContextSourceMock: vi.fn(),
  isImmigrationDocumentContextBudgetExceededErrorMock: vi.fn(() => false),
  processImmigrationDocumentContextMock: vi.fn(),
  linkAcceleratorRecordDocumentContextMock: vi.fn(),
  recordImmigrationDocumentGovernanceEventMock: vi.fn().mockResolvedValue(undefined),
  applyPortfolioDocumentProcessingMutationMock: vi.fn((args) => ({
    documentProcessing: {
      [String(args.fileRef).toLowerCase()]: {
        status: args.status,
        chunkCount: args.chunkCount ?? null,
      },
    },
  })),
  buildAcceleratorDocumentResourceMock: vi.fn((args) => ({
    label: args.fileName,
    description: null,
    href: args.href ?? null,
    kind: args.documentClassification === "pitch_deck" ? "deck" : "document",
    documentClassification: args.documentClassification ?? null,
    portalGroup: args.documentClassification === "pitch_deck" ? "pitch_investor" : "reference",
    contentOrigin: args.contentOrigin ?? "upload",
    contentType: args.mimeType ?? null,
  })),
  buildUpdatedAcceleratorPortalStateMock: vi.fn((args) => args),
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
}));

vi.mock("@/lib/portal/service-role-boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/observability/logger", () => ({
  withRequestObservability: withRequestObservabilityMock,
}));

vi.mock("@/lib/immigration/portal-editing-session", () => ({
  loadImmigrationPortalEditingSession: loadImmigrationPortalEditingSessionMock,
}));

vi.mock("@/lib/immigration/workspace/write-service", () => ({
  uploadImmigrationWorkspaceDocument: uploadImmigrationWorkspaceDocumentMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  uploadEngagementFile: uploadEngagementFileMock,
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

vi.mock("@/lib/ingest/extract", () => ({
  extractPdfText: extractPdfTextMock,
  generateThumbnail: generateThumbnailMock,
}));

vi.mock("@/lib/immigration/portfolio/resolve-context-source", () => ({
  resolvePortfolioContextSource: resolvePortfolioContextSourceMock,
}));

vi.mock("@/lib/immigration/document-context", () => ({
  isImmigrationDocumentContextBudgetExceededError: isImmigrationDocumentContextBudgetExceededErrorMock,
  processImmigrationDocumentContext: processImmigrationDocumentContextMock,
}));

vi.mock("@/lib/shared/document-context-record-link", () => ({
  linkAcceleratorRecordDocumentContext: linkAcceleratorRecordDocumentContextMock,
}));

vi.mock("@/lib/immigration/document-audit", () => ({
  recordImmigrationDocumentGovernanceEvent: recordImmigrationDocumentGovernanceEventMock,
}));

vi.mock("@/lib/immigration/update-packet/service", () => ({
  buildAcceleratorDocumentResource: buildAcceleratorDocumentResourceMock,
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
}));

vi.mock("@/lib/immigration/portfolio", () => ({
  applyPortfolioDocumentProcessingMutation: applyPortfolioDocumentProcessingMutationMock,
}));

vi.mock("@/lib/immigration/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

function createDb() {
  return {
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn().mockResolvedValue({
          error: null,
        }),
      })),
    },
  };
}

describe("immigration profile document upload route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getPortalServiceRoleDbMock.mockReturnValue(createDb());
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "priya@example.com",
            },
          },
          error: null,
        }),
      },
    });
    uploadImmigrationWorkspaceDocumentMock.mockResolvedValue({
      ok: false,
      status: 409,
      error: "continue founder upload path",
    });
    loadImmigrationPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        profile: {
          founderName: "Priya Singh",
          startupName: "Maple Pathway",
        },
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Maple Pathway",
          },
          template: {
            productConfig: {
              securityProfile: "sensitive_documents",
            },
          },
          snapshot: {
            template: {
              productConfig: {
                securityProfile: "sensitive_documents",
              },
            },
            acceleratorDataPack: {
              documents: {
                deck: null,
                resources: [],
              },
            },
            portfolioState: null,
          },
        },
      },
    });
    uploadEngagementFileMock.mockResolvedValue({
      storagePath: "engagements/portal-1/documents/passport.pdf",
      fileName: "passport.pdf",
      mimeType: "application/pdf",
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/passport.pdf");
    extractPdfTextMock.mockResolvedValue({
      text: "Passport number A1234567",
      pageCount: 2,
    });
    generateThumbnailMock.mockResolvedValue(null);
    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://signed.example.com/passport.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "Passport",
      extractedText: "Passport number A1234567",
    });
    processImmigrationDocumentContextMock.mockResolvedValue({
      contextId: "context-1",
      status: "ready",
      chunkCount: 1,
      contentHash: "hash-1",
      sourceKind: "pdf",
    });
    linkAcceleratorRecordDocumentContextMock.mockResolvedValue(null);
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: [],
      jobs: [],
    });
  });

  it("indexes small PDFs inline and records an inline processing audit event", async () => {
    const expectedFileRef = "/api/i/portal/maple/profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf";
    const { POST } = await import("@/app/api/i/portal/[slug]/profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File(["passport"], "passport.pdf", { type: "application/pdf" }));
    form.set("saveToDocuments", "true");

    const response = await POST(new NextRequest("http://localhost/api/i/portal/maple/profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "maple" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      fileRef: expectedFileRef,
      fileName: "passport.pdf",
      savedToDocuments: true,
    });
    expect(processImmigrationDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://signed.example.com/passport.pdf",
      label: "passport.pdf",
      resolvedSource: expect.objectContaining({
        fileRef: "https://signed.example.com/passport.pdf",
        kind: "pdf",
      }),
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      backgroundJobs: [
        expect.objectContaining({
          jobType: "accelerator.tenant-index.refresh",
        }),
      ],
    }));
    expect(linkAcceleratorRecordDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      portalSlug: "maple",
      fileRef: "https://signed.example.com/passport.pdf",
    }));
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "process_completed",
      resourceId: expectedFileRef,
      extra: expect.objectContaining({
        fileName: "passport.pdf",
        chunkCount: 1,
        resultStatus: "ready",
      }),
    }));
  }, 10_000);
});
