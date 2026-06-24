import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  resolveImmigrationPortalAccessBySlugMock,
  loadAcceleratorPortalContextMock,
  loadImmigrationWorkspacePublicSnapshotMock,
  loadFounderPortalEditingSessionMock,
  getEngagementFileUrlMock,
  recordImmigrationDocumentGovernanceEventMock,
} = vi.hoisted(() => ({
  resolveImmigrationPortalAccessBySlugMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  loadImmigrationWorkspacePublicSnapshotMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  getEngagementFileUrlMock: vi.fn(),
  recordImmigrationDocumentGovernanceEventMock: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/immigration/portal-access", () => ({
  resolveImmigrationPortalAccessBySlug: resolveImmigrationPortalAccessBySlugMock,
}));

vi.mock("@/lib/immigration/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
}));

vi.mock("@/lib/immigration/workspace/service", () => ({
  loadImmigrationWorkspacePublicSnapshot: loadImmigrationWorkspacePublicSnapshotMock,
}));

vi.mock("@/lib/immigration/portal-editing-session", () => ({
  loadImmigrationPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

vi.mock("@/lib/immigration/document-audit", () => ({
  recordImmigrationDocumentGovernanceEvent: recordImmigrationDocumentGovernanceEventMock,
}));

function createDb() {
  return {
    rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
  };
}

function buildContext(args?: {
  sensitivity?: "standard" | "sensitive";
  scanStatus?: "pending" | "ready";
  accessPolicy?: "portal_link_access" | "portal_owner_only";
  retentionExpiresAt?: string | null;
}) {
  const retentionExpiresAt = args && "retentionExpiresAt" in args
    ? args.retentionExpiresAt ?? null
    : "2027-05-07T12:00:00.000Z";

  return {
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
          resources: [{
            label: "Passport.pdf",
            href: "/api/i/portal/priya/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
            storagePath: "engagements/portal-1/documents/passport.pdf",
            kind: "document",
            documentClassification: "passport",
            sensitivity: args?.sensitivity ?? "sensitive",
            scanStatus: args?.scanStatus ?? "ready",
            retentionPolicy: "immigration_identity_record",
            accessPolicy: args?.accessPolicy ?? "portal_owner_only",
            retentionExpiresAt,
          }],
        },
      },
      portfolioState: {
        documentProcessing: {
          "/api/i/portal/priya/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2fpassport.pdf": {
            status: args?.scanStatus === "pending" ? "processing" : "ready",
            processedAt: "2026-05-06T10:00:00.000Z",
            chunkCount: 3,
            contentHash: "hash-1",
            contextId: "ctx-1",
            error: null,
            policy: {
              sensitivity: args?.sensitivity ?? "sensitive",
              scanStatus: args?.scanStatus ?? "ready",
              retentionPolicy: "immigration_identity_record",
              retentionExpiresAt,
              quarantinedAt: null,
              accessPolicy: args?.accessPolicy ?? "portal_owner_only",
            },
          },
        },
      },
    },
  };
}

function buildWorkspaceSnapshot(args?: {
  storagePath?: string;
  label?: string;
  fileName?: string;
  classification?: string;
  uploadedVia?: string;
}) {
  const storagePath = args?.storagePath ?? "engagements/portal-1/documents/passport.pdf";

  return {
    template: {
      productConfig: {
        securityProfile: "sensitive_documents",
      },
    },
    workspace: {
      documents: [{
        id: "doc-1",
        personId: null,
        requestId: null,
        label: args?.label ?? "Passport",
        classification: args?.classification ?? "passport",
        uploadStatus: "uploaded",
        reviewStatus: "approved",
        verificationStatus: "verified",
        processingOutcome: "accepted",
        fileName: args?.fileName ?? "passport.pdf",
        storagePath,
        expiresAt: null,
        uploadedVia: args?.uploadedVia ?? "portal",
        updatedAt: "2026-05-06T10:00:00.000Z",
      }],
    },
  };
}

describe("immigration secure founder document access", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue(null);
  });

  it("denies cross-tenant document paths and records the denied access", async () => {
    resolveImmigrationPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "tenant_member",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
      participant: {
        userId: "user-1",
        role: "client_contact",
      },
      tenantRole: "owner",
    });

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/immigration/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-2/documents/passport.pdf",
      pathname: "/api/i/portal/priya/founder-profile/document-access",
      host: "example.com",
      user: { id: "user-1", email: "priya@example.com" } as never,
    });

    expect(result).toEqual({
      ok: false,
      status: 404,
      error: "Document not found.",
    });
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "access_denied",
      tenantId: "tenant-1",
      portalId: "portal-1",
      reason: "cross_tenant_storage_path",
      resourceId: "engagements/portal-2/documents/passport.pdf",
    }));
    expect(loadAcceleratorPortalContextMock).not.toHaveBeenCalled();
  });

  it("fails closed when a sensitive immigration document is missing explicit retention state", async () => {
    resolveImmigrationPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
      participant: null,
      tenantRole: null,
    });
    loadAcceleratorPortalContextMock.mockResolvedValue(buildContext({
      retentionExpiresAt: null,
    }));
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
      },
    });

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/immigration/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      host: "example.com",
      token: "share-token",
      user: { id: "user-1", email: "priya@example.com" } as never,
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "Sensitive immigration document policy is incomplete.",
    });
    expect(getEngagementFileUrlMock).not.toHaveBeenCalled();
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "access_denied",
      reason: "sensitivity_policy_mismatch",
    }));
  });

  it("uses a short-lived signed URL for ready sensitive immigration documents", async () => {
    resolveImmigrationPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
      participant: null,
      tenantRole: null,
    });
    loadAcceleratorPortalContextMock.mockResolvedValue(buildContext());
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
      },
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/passport.pdf");

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/immigration/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      host: "example.com",
      token: "share-token",
      user: { id: "user-1", email: "priya@example.com" } as never,
    });

    expect(result).toEqual({
      ok: true,
      signedUrl: "https://signed.example.com/passport.pdf",
    });
    expect(getEngagementFileUrlMock).toHaveBeenCalledWith(
      expect.anything(),
      "engagements/portal-1/documents/passport.pdf",
      60,
    );
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "access_granted",
      statusCode: 302,
      resourceId: "/api/i/portal/priya/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
    }));
  });

  it("opens live immigration workspace documents that are not mirrored into the accelerator packet", async () => {
    resolveImmigrationPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
      participant: null,
      tenantRole: null,
    });
    loadAcceleratorPortalContextMock.mockResolvedValue(null);
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue(buildWorkspaceSnapshot());
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
      },
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/workspace-passport.pdf");

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/immigration/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      host: "example.com",
      token: "share-token",
      user: { id: "user-1", email: "priya@example.com" } as never,
    });

    expect(result).toEqual({
      ok: true,
      signedUrl: "https://signed.example.com/workspace-passport.pdf",
    });
    expect(getEngagementFileUrlMock).toHaveBeenCalledWith(
      expect.anything(),
      "engagements/portal-1/documents/passport.pdf",
      60,
    );
    expect(recordImmigrationDocumentGovernanceEventMock).toHaveBeenCalledWith(expect.objectContaining({
      eventKind: "access_granted",
      statusCode: 302,
      storagePath: "engagements/portal-1/documents/passport.pdf",
    }));
  });

  it("opens generated immigration workspace preview artifacts under the same engagement", async () => {
    resolveImmigrationPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "token",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
      participant: null,
      tenantRole: null,
    });
    loadAcceleratorPortalContextMock.mockResolvedValue(null);
    loadImmigrationWorkspacePublicSnapshotMock.mockResolvedValue(buildWorkspaceSnapshot({
      storagePath: "engagements/portal-1/smart-intakes/render-runs/run-1/field_write_preview-imm5562e-preview-page-1.png",
      label: "IMM 5562 preview page 1",
      fileName: "field_write_preview-imm5562e-preview-page-1.png",
      classification: "immigration_form",
      uploadedVia: "generated_preview",
    }));
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
      },
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/preview-page.png");

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/immigration/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/smart-intakes/render-runs/run-1/field_write_preview-imm5562e-preview-page-1.png",
      host: "example.com",
      token: "share-token",
      user: { id: "user-1", email: "priya@example.com" } as never,
    });

    expect(result).toEqual({
      ok: true,
      signedUrl: "https://signed.example.com/preview-page.png",
    });
    expect(getEngagementFileUrlMock).toHaveBeenCalledWith(
      expect.anything(),
      "engagements/portal-1/smart-intakes/render-runs/run-1/field_write_preview-imm5562e-preview-page-1.png",
      60,
    );
  });
});
