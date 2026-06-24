import { beforeEach, describe, expect, it, vi } from "vitest";

const recordPublicPortalObservabilityEventMock = vi.fn();

vi.mock("@/lib/public-runtime/shared/observability", () => ({
  recordPublicPortalObservabilityEvent: recordPublicPortalObservabilityEventMock,
}));

function createDb() {
  return {
    from(table: string) {
      expect(table).toBe("portal_document_audit_events");
      return {
        insert: vi.fn().mockResolvedValue({ error: null }),
      };
    },
    rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
  };
}

describe("immigration document audit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("records structured observability, immutable audit rows, and engagement events together", async () => {
    const db = createDb();
    const { recordImmigrationDocumentGovernanceEvent } = await import("@/lib/immigration/document-audit");

    await recordImmigrationDocumentGovernanceEvent({
      db: db as never,
      eventKind: "access_granted",
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "maple",
      actorId: "user-1",
      actorType: "user",
      resourceId: "/api/i/portal/maple/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
      storagePath: "engagements/portal-1/documents/passport.pdf",
      pathname: "/api/i/portal/maple/founder-profile/document-access",
      canonicalPath: "/api/i/portal/maple/founder-profile/document-access",
      purpose: "immigration_document_access",
      statusCode: 302,
      allowed: true,
      documentClassification: "passport",
      policy: {
        sensitivity: "sensitive",
        scanStatus: "ready",
        retentionPolicy: "immigration_identity_record",
        retentionExpiresAt: "2027-05-07T12:00:00.000Z",
        quarantinedAt: null,
        accessPolicy: "portal_owner_only",
      },
      accessMode: "tenant_member",
      durationMs: 240,
      budgetMs: 1500,
      budgetStatus: "within_budget",
      jobId: "job-1",
      idempotencyKey: "job-key-1",
      attemptNumber: 1,
      extra: {
        signedUrlTtlSeconds: 60,
      },
    });

    expect(recordPublicPortalObservabilityEventMock).toHaveBeenCalledWith(expect.objectContaining({
      event: "public_portal_document_access_granted",
      runtimeFamily: "immigration",
      routeFamily: "immigration",
      tenantId: "tenant-1",
      portalId: "portal-1",
      actorId: "user-1",
      resourceId: "/api/i/portal/maple/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
      extra: expect.objectContaining({
        budgetStatus: "within_budget",
      }),
    }));
    expect(db.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "portal-1",
      p_event_type: "portal_document_accessed",
      p_actor_id: "user-1",
      p_payload: expect.objectContaining({
        runtimeFamily: "immigration",
        purpose: "immigration_document_access",
        resourceId: "/api/i/portal/maple/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
      }),
    }));
  });
});
