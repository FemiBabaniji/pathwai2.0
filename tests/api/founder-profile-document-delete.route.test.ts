import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const TEST_TIMEOUT_MS = 15_000;

const {
  getDemoAdminClientMock,
  createClientMock,
  loadFounderPortalEditingSessionMock,
  buildUpdatedAcceleratorPortalStateWriteBundleMock,
  applyAtomicAcceleratorPortalMutationMock,
  deleteEngagementFileMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  createClientMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  buildUpdatedAcceleratorPortalStateWriteBundleMock: vi.fn((args) => ({
    portalState: args,
    portalStateGated: {
      test: "gated",
    },
  })),
  applyAtomicAcceleratorPortalMutationMock: vi.fn(),
  deleteEngagementFileMock: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  buildUpdatedAcceleratorPortalStateWriteBundle: buildUpdatedAcceleratorPortalStateWriteBundleMock,
}));

vi.mock("@/lib/accelerator/portfolio/apply-atomic-accelerator-portal-mutation", () => ({
  applyAtomicAcceleratorPortalMutation: applyAtomicAcceleratorPortalMutationMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  deleteEngagementFile: deleteEngagementFileMock,
}));

function createDb() {
  const state = {
    deletedContextIds: [] as string[],
    deletedChunkContextIds: [] as string[],
    deletedJobIds: [] as string[],
    contextRows: [
      {
        id: "context-1",
        file_ref: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
      },
    ],
    backgroundJobRows: [
      {
        id: "job-1",
        payload: {
          portalId: "portal-1",
          fileRef: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
        },
        status: "pending",
      },
      {
        id: "job-2",
        payload: {
          portalId: "portal-1",
          fileRef: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fkeep.pdf",
        },
        status: "pending",
      },
    ],
  };

  return {
    state,
    from(table: string) {
      if (table === "accelerator_document_contexts") {
        return {
          select() {
            return {
              eq(column: string, value: string) {
                expect(column).toBe("portal_id");
                expect(value).toBe("portal-1");
                return Promise.resolve({
                  data: state.contextRows,
                  error: null,
                });
              },
            };
          },
          delete() {
            return {
              in(column: string, values: string[]) {
                expect(column).toBe("id");
                state.deletedContextIds.push(...values);
                return Promise.resolve({ error: null });
              },
            };
          },
        };
      }

      if (table === "accelerator_document_context_chunks") {
        return {
          delete() {
            return {
              in(column: string, values: string[]) {
                expect(column).toBe("context_id");
                state.deletedChunkContextIds.push(...values);
                return Promise.resolve({ error: null });
              },
            };
          },
        };
      }

      if (table === "background_jobs") {
        return {
          select() {
            const filters: Record<string, string> = {};
            return {
              eq(column: string, value: string) {
                filters[column] = value;
                if (filters.tenant_id && filters.job_type) {
                  expect(filters.tenant_id).toBe("tenant-1");
                  expect(filters.job_type).toBe("accelerator.document-context.process");
                  return Promise.resolve({
                    data: state.backgroundJobRows,
                    error: null,
                  });
                }
                return this;
              },
            };
          },
          delete() {
            return {
              in(column: string, values: string[]) {
                expect(column).toBe("id");
                state.deletedJobIds.push(...values);
                return Promise.resolve({ error: null });
              },
            };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };
}

describe("founder document delete route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("removes the saved document from portal state and cleans up stored processing metadata", async () => {
    const db = createDb();
    getDemoAdminClientMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "femi@pathwai.com",
            },
          },
          error: null,
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        profile: {
          founderName: "Femi Babs",
          startupName: "Pathwai",
        },
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Pathwai",
          },
          snapshot: {
            acceleratorDataPack: {
              documents: {
                deck: null,
                resources: [
                  {
                    label: "Green Simple Company Project Proposal.pdf",
                    href: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
                    storagePath: "engagements/portal-1/documents/traction-report.pdf",
                    thumbnailUrl: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf.thumbnail.png",
                    thumbnailStoragePath: "engagements/portal-1/documents/traction-report.pdf.thumbnail.png",
                    kind: "document",
                    documentClassification: "traction_report",
                    portalGroup: "pilot_results",
                    contentOrigin: "upload",
                    contentType: "application/pdf",
                  },
                  {
                    label: "Keep me.pdf",
                    href: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fkeep.pdf",
                    storagePath: "engagements/portal-1/documents/keep.pdf",
                    kind: "document",
                    documentClassification: "supporting_document",
                    portalGroup: "reference",
                    contentOrigin: "upload",
                    contentType: "application/pdf",
                  },
                ],
              },
            },
            portfolioState: {
              provenance: {},
              latestActivity: [],
              contextSubmissions: [],
              proposals: [],
              matchFeedback: [],
              documentProcessing: {
                "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2ftraction-report.pdf": {
                  status: "ready",
                  processedAt: "2026-05-05T18:32:40.444Z",
                  chunkCount: 9,
                  contentHash: "hash-1",
                  contextId: "context-1",
                  error: null,
                },
                "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2fkeep.pdf": {
                  status: "ready",
                  processedAt: "2026-05-05T18:40:00.000Z",
                  chunkCount: 2,
                  contentHash: "hash-2",
                  contextId: "context-2",
                  error: null,
                },
              },
            },
          },
        },
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-delete/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/pathwai/founder-profile/document-delete", {
      method: "POST",
      body: JSON.stringify({
        fileRef: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
      }),
      headers: {
        "Content-Type": "application/json",
      },
    }), {
      params: Promise.resolve({ slug: "pathwai" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      deleted: true,
      fileRef: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
      label: "Green Simple Company Project Proposal.pdf",
    });

    expect(buildUpdatedAcceleratorPortalStateWriteBundleMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: {
        documents: {
          deck: null,
          resources: [
            expect.objectContaining({
              label: "Keep me.pdf",
            }),
          ],
        },
      },
      portfolioState: expect.objectContaining({
        documentProcessing: {
          "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2fkeep.pdf": expect.objectContaining({
            status: "ready",
          }),
        },
      }),
    }));
    expect(applyAtomicAcceleratorPortalMutationMock).toHaveBeenCalledWith(expect.objectContaining({
      portalStateGated: {
        test: "gated",
      },
      events: [
        expect.objectContaining({
          payload: expect.objectContaining({
            summary: "Founder removed a traction report.",
            fileName: "Green Simple Company Project Proposal.pdf",
          }),
        }),
      ],
      backgroundJobs: expect.arrayContaining([
        expect.objectContaining({
          jobType: "accelerator.tenant-index.refresh",
        }),
      ]),
    }));
    expect(deleteEngagementFileMock).toHaveBeenCalledTimes(2);
    expect(deleteEngagementFileMock).toHaveBeenNthCalledWith(1, db, "engagements/portal-1/documents/traction-report.pdf");
    expect(deleteEngagementFileMock).toHaveBeenNthCalledWith(2, db, "engagements/portal-1/documents/traction-report.pdf.thumbnail.png");
    expect(db.state.deletedContextIds).toEqual(["context-1"]);
    expect(db.state.deletedChunkContextIds).toEqual(["context-1"]);
    expect(db.state.deletedJobIds).toEqual(["job-1"]);
  }, TEST_TIMEOUT_MS);

  it("preserves a shared document context when another saved document still references it", async () => {
    const db = createDb();
    db.state.backgroundJobRows = [];
    getDemoAdminClientMock.mockReturnValue(db);
    createClientMock.mockResolvedValue({
      auth: {
        getUser: vi.fn().mockResolvedValue({
          data: {
            user: {
              id: "user-1",
              email: "femi@pathwai.com",
            },
          },
          error: null,
        }),
      },
    });
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
        profile: {
          founderName: "Femi Babs",
          startupName: "Pathwai",
        },
        context: {
          portal: {
            id: "portal-1",
            tenant_id: "tenant-1",
            name: "Pathwai",
          },
          snapshot: {
            acceleratorDataPack: {
              documents: {
                deck: null,
                resources: [
                  {
                    label: "Original traction report.pdf",
                    href: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
                    storagePath: "engagements/portal-1/documents/traction-report.pdf",
                    kind: "document",
                    documentClassification: "traction_report",
                    portalGroup: "pilot_results",
                    contentOrigin: "upload",
                    contentType: "application/pdf",
                  },
                  {
                    label: "Renamed traction report.pdf",
                    href: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report-renamed.pdf",
                    storagePath: "engagements/portal-1/documents/traction-report-renamed.pdf",
                    kind: "document",
                    documentClassification: "traction_report",
                    portalGroup: "pilot_results",
                    contentOrigin: "upload",
                    contentType: "application/pdf",
                  },
                ],
              },
            },
            portfolioState: {
              provenance: {},
              latestActivity: [],
              contextSubmissions: [],
              proposals: [],
              matchFeedback: [],
              documentProcessing: {
                "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2ftraction-report.pdf": {
                  status: "ready",
                  processedAt: "2026-05-05T18:32:40.444Z",
                  chunkCount: 9,
                  contentHash: "hash-1",
                  contextId: "context-1",
                  error: null,
                },
                "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2ftraction-report-renamed.pdf": {
                  status: "ready",
                  processedAt: "2026-05-05T18:40:00.000Z",
                  chunkCount: 9,
                  contentHash: "hash-1",
                  contextId: "context-1",
                  error: null,
                },
              },
            },
          },
        },
      },
    });

    const { POST } = await import("@/app/api/t/portal/[slug]/founder-profile/document-delete/route");
    const response = await POST(new NextRequest("http://localhost/api/t/portal/pathwai/founder-profile/document-delete", {
      method: "POST",
      body: JSON.stringify({
        fileRef: "/api/t/portal/pathwai/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Ftraction-report.pdf",
      }),
      headers: {
        "Content-Type": "application/json",
      },
    }), {
      params: Promise.resolve({ slug: "pathwai" }),
    });

    expect(response.status).toBe(200);
    expect(db.state.deletedContextIds).toEqual([]);
    expect(db.state.deletedChunkContextIds).toEqual([]);
  }, TEST_TIMEOUT_MS);
});
