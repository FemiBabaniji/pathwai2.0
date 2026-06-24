import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  resolveAcceleratorPortalAccessBySlugMock,
  loadAcceleratorPortalContextMock,
  loadFounderPortalEditingSessionMock,
  getEngagementFileUrlMock,
} = vi.hoisted(() => ({
  resolveAcceleratorPortalAccessBySlugMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  loadFounderPortalEditingSessionMock: vi.fn(),
  getEngagementFileUrlMock: vi.fn(),
}));

vi.mock("@/lib/portal/accelerator-access", () => ({
  resolveAcceleratorPortalAccessBySlug: resolveAcceleratorPortalAccessBySlugMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
}));

vi.mock("@/lib/accelerator/founder-portal-session", () => ({
  loadFounderPortalEditingSession: loadFounderPortalEditingSessionMock,
}));

vi.mock("@/lib/engagement/storage", () => ({
  getEngagementFileUrl: getEngagementFileUrlMock,
}));

function createDb() {
  return {
    rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
  };
}

function buildContext(args?: {
  securityProfile?: "standard" | "sensitive_documents";
  scanStatus?: "pending" | "ready";
  accessPolicy?: "portal_link_access" | "portal_owner_only";
  retentionExpiresAt?: string | null;
}) {
  return {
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
          resources: [{
            label: "Passport.pdf",
            href: "/api/t/portal/priya/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
            storagePath: "engagements/portal-1/documents/passport.pdf",
            kind: "document",
            sensitivity: args?.securityProfile === "sensitive_documents" ? "sensitive" : "standard",
            scanStatus: args?.scanStatus ?? "ready",
            retentionPolicy: args?.securityProfile === "sensitive_documents"
              ? "sensitive_tenant_default"
              : "standard_portal_document",
            accessPolicy: args?.accessPolicy ?? "portal_link_access",
            retentionExpiresAt: args?.retentionExpiresAt ?? null,
          }],
        },
      },
      portfolioState: {
        documentProcessing: {
          "/api/t/portal/priya/founder-profile/document-access?path=engagements%2fportal-1%2fdocuments%2fpassport.pdf": {
            status: args?.scanStatus === "pending" ? "processing" : "ready",
            processedAt: "2026-05-06T10:00:00.000Z",
            chunkCount: 3,
            contentHash: "hash-1",
            contextId: "ctx-1",
            error: null,
            policy: {
              sensitivity: args?.securityProfile === "sensitive_documents" ? "sensitive" : "standard",
              scanStatus: args?.scanStatus ?? "ready",
              retentionPolicy: args?.securityProfile === "sensitive_documents"
                ? "sensitive_tenant_default"
                : "standard_portal_document",
              retentionExpiresAt: args?.retentionExpiresAt ?? null,
              quarantinedAt: null,
              accessPolicy: args?.accessPolicy ?? "portal_link_access",
            },
          },
        },
      },
    },
  };
}

describe("secure founder document access", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("blocks sensitive documents when only a share-token session is present", async () => {
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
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
      securityProfile: "sensitive_documents",
      scanStatus: "pending",
      accessPolicy: "portal_owner_only",
    }));

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/accelerator/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      token: "share-token",
      host: "example.com",
      user: null,
    });

    expect(result).toEqual({
      ok: false,
      status: 403,
      error: "Sensitive document is still being scanned and processed.",
    });
    expect(getEngagementFileUrlMock).not.toHaveBeenCalled();
  });

  it("allows ready sensitive documents for a verified portal owner session and records an audit event", async () => {
    const db = createDb();
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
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
      securityProfile: "sensitive_documents",
      scanStatus: "ready",
      accessPolicy: "portal_owner_only",
    }));
    loadFounderPortalEditingSessionMock.mockResolvedValue({
      ok: true,
      session: {
        canEdit: true,
      },
    });
    getEngagementFileUrlMock.mockResolvedValue("https://signed.example.com/passport.pdf");

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/accelerator/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: db as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      token: "share-token",
      host: "example.com",
      user: { id: "user-1", email: "priya@example.com" } as never,
    });

    expect(result).toEqual({
      ok: true,
      signedUrl: "https://signed.example.com/passport.pdf",
    });
    expect(db.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "portal-1",
      p_event_type: "founder_document_accessed",
      p_actor_type: "client",
      p_payload: expect.objectContaining({
        securityProfile: "sensitive_documents",
        scanStatus: "ready",
        accessPolicy: "portal_owner_only",
      }),
    }));
  });

  it("blocks access when the document retention window has expired", async () => {
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      accessMode: "participant",
      engagement: {
        id: "portal-1",
        tenant_id: "tenant-1",
      },
      participant: {
        role: "client_contact",
      },
      tenantRole: null,
    });
    loadAcceleratorPortalContextMock.mockResolvedValue(buildContext({
      securityProfile: "sensitive_documents",
      scanStatus: "ready",
      accessPolicy: "portal_owner_only",
      retentionExpiresAt: "2025-01-01T00:00:00.000Z",
    }));

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/accelerator/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      host: "example.com",
      user: null,
    });

    expect(result).toEqual({
      ok: false,
      status: 410,
      error: "Document retention window has expired.",
    });
  });

  it("passes the expected runtime family into the founder access boundary", async () => {
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: false,
      status: 409,
      error: "This endpoint only serves immigration portals.",
      code: "wrong_runtime_family",
      runtimeFamily: "accelerator",
      canonicalPagePath: "/t/portal/priya",
      canonicalApiPath: "/api/t/portal/priya",
    });

    const { resolveSecureFounderPortalDocumentAccess } = await import("@/lib/accelerator/secure-founder-document-access");
    const result = await resolveSecureFounderPortalDocumentAccess({
      db: createDb() as never,
      slug: "priya",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      host: "example.com",
      runtimeFamily: "immigration",
      user: null,
    });

    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledWith(expect.objectContaining({
      slug: "priya",
      hostname: "example.com",
      expectedRuntimeFamily: "immigration",
    }));
    expect(result).toEqual({
      ok: false,
      status: 409,
      error: "This endpoint only serves immigration portals.",
      code: "wrong_runtime_family",
      runtimeFamily: "accelerator",
      canonicalPagePath: "/t/portal/priya",
      canonicalApiPath: "/api/t/portal/priya",
    });
  });
});
