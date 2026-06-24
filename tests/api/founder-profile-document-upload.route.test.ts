import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const TEST_TIMEOUT_MS = 15_000;

const {
  findReusableAcceleratorDocumentContextMock,
  isAcceleratorDocumentContextBudgetExceededErrorMock,
  getPortalServiceRoleDbMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  uploadEngagementFileMock,
  getEngagementFileUrlMock,
  extractPdfTextMock,
  generateThumbnailMock,
  resolvePortfolioContextSourceMock,
  processAcceleratorDocumentContextMock,
  linkAcceleratorRecordDocumentContextMock,
  applyPortfolioDocumentProcessingMutationMock,
  buildAcceleratorDocumentResourceMock,
  buildUpdatedAcceleratorPortalStateWriteBundleMock,
  applyAtomicAcceleratorPortalMutationMock,
} = vi.hoisted(() => ({
  findReusableAcceleratorDocumentContextMock: vi.fn(),
  isAcceleratorDocumentContextBudgetExceededErrorMock: vi.fn(() => false),
  getPortalServiceRoleDbMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  uploadEngagementFileMock: vi.fn(),
  getEngagementFileUrlMock: vi.fn(),
  extractPdfTextMock: vi.fn(),
  generateThumbnailMock: vi.fn(),
  resolvePortfolioContextSourceMock: vi.fn(),
  processAcceleratorDocumentContextMock: vi.fn(),
  linkAcceleratorRecordDocumentContextMock: vi.fn(),
  applyPortfolioDocumentProcessingMutationMock: vi.fn((args) => ({
    documentProcessing: {
      [String(args.fileRef).toLowerCase()]: {
        status: args.status,
        chunkCount: args.chunkCount ?? null,
        contentHash: args.contentHash ?? null,
        contextId: args.contextId ?? null,
        sourceKind: args.sourceKind ?? null,
      },
    },
  })),
  buildAcceleratorDocumentResourceMock: vi.fn((args) => ({
    label: args.fileName,
    description: args.requestDescription ?? null,
    href: args.href ?? null,
    kind: args.documentClassification === "pitch_deck" ? "deck" : "document",
    documentClassification: args.documentClassification ?? null,
    portalGroup: args.documentClassification === "pitch_deck" ? "pitch_investor" : "reference",
    contentOrigin: args.contentOrigin ?? "upload",
    contentType: args.mimeType ?? null,
  })),
  buildUpdatedAcceleratorPortalStateWriteBundleMock: vi.fn((args) => ({
    portalState: args,
    portalStateGated: {
      test: "gated",
    },
  })),
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
}));

vi.mock("@/lib/portal/service-role-boundary", () => ({
  getPortalServiceRoleDb: getPortalServiceRoleDbMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  uploadEngagementFile: uploadEngagementFileMock,
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

vi.mock("@/lib/ingest/extract", () => ({
  extractPdfText: extractPdfTextMock,
  generateThumbnail: generateThumbnailMock,
}));

vi.mock("@/lib/accelerator/portfolio/resolve-context-source", () => ({
  resolvePortfolioContextSource: resolvePortfolioContextSourceMock,
}));

vi.mock("@/lib/accelerator/document-context", () => ({
  findReusableAcceleratorDocumentContext: findReusableAcceleratorDocumentContextMock,
  isAcceleratorDocumentContextBudgetExceededError: isAcceleratorDocumentContextBudgetExceededErrorMock,
  processAcceleratorDocumentContext: processAcceleratorDocumentContextMock,
}));

vi.mock("@/lib/accelerator/records/service", () => ({
  linkAcceleratorRecordDocumentContext: linkAcceleratorRecordDocumentContextMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildAcceleratorDocumentResource: buildAcceleratorDocumentResourceMock,
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateWriteBundleMock,
}));

vi.mock("@/lib/accelerator/portfolio/provenance", () => ({
  applyPortfolioDocumentProcessingMutation: applyPortfolioDocumentProcessingMutationMock,
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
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

function createSession(args?: {
  securityProfile?: "standard" | "sensitive_documents";
  resources?: Array<{
    label: string;
    kind: string;
    href: string;
  }>;
}) {
  return {
    ok: true as const,
    session: {
      canEdit: true,
      profile: {
        founderName: "Naomi Clarke",
        startupName: "Sora Health",
      },
      context: {
        portal: {
          id: "portal-1",
          tenant_id: "tenant-1",
          name: "Sora Health",
        },
        template: {
          productConfig: {
            securityProfile: args?.securityProfile ?? "standard",
          },
        },
        snapshot: {
          template: {
            productConfig: {
              securityProfile: args?.securityProfile ?? "standard",
            },
          },
          acceleratorDataPack: {
            documents: {
              deck: null,
              resources: args?.resources ?? [],
            },
          },
          portfolioState: null,
        },
      },
    },
  };
}

describe("founder document upload route", () => {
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
              email: "naomi@example.com",
            },
          },
          error: null,
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue(createSession({
      resources: [{
        label: "Prior one-pager",
        kind: "document",
        href: "https://example.com/prior-one-pager.pdf",
      }],
    }));
    uploadEngagementFileMock.mockResolvedValue({
      storagePath: "engagements/portal-1/documents/bfn-investor-deck.pdf",
      fileName: "bfn-investor-deck.pdf",
      mimeType: "application/pdf",
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/bfn-investor-deck.pdf");
    findReusableAcceleratorDocumentContextMock.mockResolvedValue(null);
    extractPdfTextMock.mockResolvedValue({
      text: "Problem\nSolution\nTraction\nAsk",
      pageCount: 12,
    });
    generateThumbnailMock.mockResolvedValue(null);
    resolvePortfolioContextSourceMock.mockResolvedValue({
      fileRef: "https://signed.example.com/bfn-investor-deck.pdf",
      kind: "pdf",
      contentType: "application/pdf",
      title: "BFN investor deck",
      extractedText: "Problem\nSolution\nTraction\nAsk",
    });
    processAcceleratorDocumentContextMock.mockResolvedValue({
      contextId: "context-1",
      status: "ready",
      chunkCount: 2,
      contentHash: "hash-1",
      sourceKind: "pdf",
    });
    linkAcceleratorRecordDocumentContextMock.mockResolvedValue(null);
    applyAtomicAcceleratorPortalMutationMock.mockResolvedValue({
      eventIds: [],
      jobs: [],
    });
  });

  it("indexes small PDFs inline before the upload response returns", async () => {
    const expectedFileRef = "/api/t/portal/sora-health/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fbfn-investor-deck.pdf";
    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File(["deck"], "bfn-investor-deck.pdf", { type: "application/pdf" }));
    form.set("saveToDocuments", "true");

    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      fileRef: expectedFileRef,
      fileName: "bfn-investor-deck.pdf",
      documentClassification: "pitch_deck",
      documentClassificationLabel: "Pitch deck",
      savedBucket: "deck",
      savedToDocuments: true,
    });
    expect(processAcceleratorDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      fileRef: "https://signed.example.com/bfn-investor-deck.pdf",
      label: "bfn-investor-deck.pdf",
      portalGroup: "pitch_investor",
      resolvedSource: expect.objectContaining({
        fileRef: "https://signed.example.com/bfn-investor-deck.pdf",
        kind: "pdf",
      }),
    }));
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      fileRef: expectedFileRef,
      status: "ready",
      chunkCount: 2,
      contentHash: "hash-1",
      contextId: "context-1",
      sourceKind: "pdf",
    }));
    expect(buildUpdatedAcceleratorPortalStateWriteBundleMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: {
        documents: {
          deck: expect.objectContaining({
            kind: "deck",
            documentClassification: "pitch_deck",
            portalGroup: "pitch_investor",
          }),
        },
      },
      portfolioState: expect.objectContaining({
        documentProcessing: expect.objectContaining({
          [expectedFileRef.toLowerCase()]: expect.objectContaining({
            status: "ready",
            chunkCount: 2,
          }),
        }),
      }),
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      portalStateGated: {
        test: "gated",
      },
      backgroundJobs: [
        expect.objectContaining({
          jobType: "accelerator.tenant-index.refresh",
        }),
      ],
    }));
    expect(linkAcceleratorRecordDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "sora-health",
      fileRef: "https://signed.example.com/bfn-investor-deck.pdf",
      label: "bfn-investor-deck.pdf",
    }));
  }, TEST_TIMEOUT_MS);

  it("keeps larger PDFs on the background document-context job path", async () => {
    const expectedFileRef = "/api/t/portal/sora-health/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fbfn-investor-deck.pdf";
    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File([new Uint8Array(1024 * 1024)], "bfn-investor-deck.pdf", { type: "application/pdf" }));
    form.set("saveToDocuments", "true");

    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(processAcceleratorDocumentContextMock).not.toHaveBeenCalled();
    expect(extractPdfTextMock).not.toHaveBeenCalled();
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      fileRef: expectedFileRef,
      status: "processing",
      chunkCount: null,
      contextId: null,
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      backgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.document-context.process",
          payload: expect.objectContaining({
            fileRef: expectedFileRef,
            processingFileRef: "https://signed.example.com/bfn-investor-deck.pdf",
            runtimeFamily: "accelerator",
          }),
        }),
      ]),
    }));
    expect(linkAcceleratorRecordDocumentContextMock).not.toHaveBeenCalled();
  }, TEST_TIMEOUT_MS);

  it("falls back to the background job when a small PDF exceeds the inline page-count gate", async () => {
    const expectedFileRef = "/api/t/portal/sora-health/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fbfn-investor-deck.pdf";
    extractPdfTextMock.mockResolvedValueOnce({
      text: "Problem\nSolution\nTraction\nAsk",
      pageCount: 31,
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File(["deck"], "bfn-investor-deck.pdf", { type: "application/pdf" }));
    form.set("saveToDocuments", "true");

    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(processAcceleratorDocumentContextMock).not.toHaveBeenCalled();
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      fileRef: expectedFileRef,
      status: "processing",
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      backgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.document-context.process",
        }),
      ]),
    }));
  }, TEST_TIMEOUT_MS);

  it("blocks duplicate sensitive-document uploads for immigration-style tenants", async () => {
    loadFounderPortalEditingSessionMock.mockResolvedValue(createSession({
      securityProfile: "sensitive_documents",
      resources: [{
        label: "passport.pdf",
        kind: "document",
        href: "/api/t/portal/maple/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
      }],
    }));

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File(["id"], "passport.pdf", { type: "application/pdf" }));

    const response = await POST(new NextRequest("http://localhost/api/t/portal/maple/founder-profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "maple" }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toEqual({
      error: "A document with this filename is already on file for this portal.",
    });
    expect(uploadEngagementFileMock).not.toHaveBeenCalled();
  }, TEST_TIMEOUT_MS);

  it("reuses an existing ready document context when the uploaded bytes hash already exists", async () => {
    const expectedFileRef = "/api/t/portal/sora-health/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fbfn-investor-deck.pdf";
    findReusableAcceleratorDocumentContextMock.mockResolvedValueOnce({
      id: "context-1",
      document_classification: "pitch_deck",
      source_kind: "pdf",
      content_hash: "hash-1",
      chunk_count: 3,
      processed_at: "2026-05-10T10:00:00.000Z",
      processing_status: "ready",
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File(["same-deck-bytes"], "bfn-investor-deck.pdf", { type: "application/pdf" }));
    form.set("saveToDocuments", "true");

    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    expect(resolvePortfolioContextSourceMock).not.toHaveBeenCalled();
    expect(processAcceleratorDocumentContextMock).not.toHaveBeenCalled();
    expect(applyPortfolioDocumentProcessingMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      fileRef: expectedFileRef,
      status: "ready",
      processedAt: "2026-05-10T10:00:00.000Z",
      chunkCount: 3,
      contentHash: "hash-1",
      contextId: "context-1",
      sourceKind: "pdf",
      documentClassification: "pitch_deck",
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      backgroundJobs: [
        expect.objectContaining({
          jobType: "accelerator.tenant-index.refresh",
        }),
      ],
    }));
    expect(linkAcceleratorRecordDocumentContextMock).not.toHaveBeenCalled();
  }, TEST_TIMEOUT_MS);

  it("carries document-request context into the saved workspace resource description", async () => {
    const expectedFileRef = "/api/t/portal/sora-health/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fbfn-investor-deck.pdf";
    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-upload/route");
    const form = new FormData();
    form.set("file", new File(["deck"], "bfn-investor-deck.pdf", { type: "application/pdf" }));
    form.set("saveToDocuments", "true");
    form.set("requestTitle", "Quarterly diligence request");
    form.set("blockLabel", "Latest investor deck");

    const response = await POST(new NextRequest("http://localhost/api/t/portal/sora-health/founder-profile/document-upload", {
      method: "POST",
      body: form,
    }), {
      params: Promise.resolve({ slug: "sora-health" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      fileRef: expectedFileRef,
      savedBucket: "documents",
      savedToDocuments: true,
    });
    expect(buildAcceleratorDocumentResourceMock).toHaveBeenCalledWith(expect.objectContaining({
      fileName: "bfn-investor-deck.pdf",
      requestDescription: "Quarterly diligence request: Latest investor deck",
    }));
    expect(processAcceleratorDocumentContextMock).toHaveBeenCalledWith(expect.objectContaining({
      portalId: "portal-1",
      fileRef: "https://signed.example.com/bfn-investor-deck.pdf",
      label: "bfn-investor-deck.pdf",
    }));
    expect(buildUpdatedAcceleratorPortalStateWriteBundleMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: {
        documents: {
          resources: expect.arrayContaining([
            expect.objectContaining({
              description: "Quarterly diligence request: Latest investor deck",
              href: expectedFileRef,
            }),
          ]),
        },
      },
      portfolioState: expect.objectContaining({
        documentProcessing: expect.objectContaining({
          [expectedFileRef.toLowerCase()]: expect.objectContaining({
            status: "ready",
          }),
        }),
      }),
    }));
  }, TEST_TIMEOUT_MS);
});
