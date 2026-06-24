import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildBfnSamplePortalDataPack } from "@/lib/accelerator/demo/bfn-sample-portal";

const {
  getDemoAdminClientMock,
  resolvePortalAccessEngagementBySlugMock,
  resolvePortalAccessBySlugMock,
  resolveAcceleratorPortalAccessBySlugMock,
  loadPortalRuntimeDescriptorForEngagementIdMock,
  requireTenantRequestRoleMock,
  getTenantCrudDbMock,
  loadAcceleratorPortalContextMock,
  buildUpdatedAcceleratorPortalStateMock,
  requestAnalyticsHealthRefreshMock,
  requestTenantIndexRefreshMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  resolvePortalAccessEngagementBySlugMock: vi.fn(),
  resolvePortalAccessBySlugMock: vi.fn(),
  resolveAcceleratorPortalAccessBySlugMock: vi.fn(),
  loadPortalRuntimeDescriptorForEngagementIdMock: vi.fn(),
  requireTenantRequestRoleMock: vi.fn(),
  getTenantCrudDbMock: vi.fn(),
  loadAcceleratorPortalContextMock: vi.fn(),
  buildUpdatedAcceleratorPortalStateMock: vi.fn(),
  requestAnalyticsHealthRefreshMock: vi.fn(),
  requestTenantIndexRefreshMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/access-core", () => ({
  resolvePortalAccessEngagementBySlug: resolvePortalAccessEngagementBySlugMock,
}));

vi.mock("@/lib/portal/access", () => ({
  resolvePortalAccessBySlug: resolvePortalAccessBySlugMock,
}));

vi.mock("@/lib/portal/accelerator-access", () => ({
  resolveAcceleratorPortalAccessBySlug: resolveAcceleratorPortalAccessBySlugMock,
}));

vi.mock("@/lib/portal/runtime-family", () => ({
  loadPortalRuntimeDescriptorForEngagementId: loadPortalRuntimeDescriptorForEngagementIdMock,
}));

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

vi.mock("@/lib/tenant/crud", () => ({
  getTenantCrudDb: getTenantCrudDbMock,
}));

vi.mock("@/lib/accelerator/update-packet/service", () => ({
  loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
  buildUpdatedAcceleratorPortalState: buildUpdatedAcceleratorPortalStateMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-analytics-health-refresh", () => ({
  requestAnalyticsHealthRefresh: requestAnalyticsHealthRefreshMock,
}));

vi.mock("@/lib/accelerator/background-jobs/request-tenant-index-refresh", () => ({
  requestTenantIndexRefresh: requestTenantIndexRefreshMock,
}));

function createTenantDb() {
  const updateCalls: Array<{ table: string; values: Record<string, unknown> }> = [];

  const db = {
    updateCalls,
    from(table: string) {
      const state = {
        table,
        values: null as Record<string, unknown> | null,
      };

      const builder = {
        update(values: Record<string, unknown>) {
          state.values = values;
          updateCalls.push({
            table,
            values,
          });
          return builder;
        },
        eq() {
          return builder;
        },
        then(onFulfilled: (value: { data: null; error: null }) => unknown, onRejected?: (reason: unknown) => unknown) {
          return Promise.resolve({ data: null, error: null }).then(onFulfilled, onRejected);
        },
      };

      return builder;
    },
    rpc: vi.fn().mockResolvedValue({ data: "evt-2", error: null }),
  };

  return db;
}

describe("controller dispatch route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requestAnalyticsHealthRefreshMock.mockResolvedValue({
      jobId: "job-analytics-1",
      duplicate: false,
    });
    requestTenantIndexRefreshMock.mockResolvedValue({
      jobId: "job-index-1",
      duplicate: false,
    });
  });

  it("records public client interactions through engagement events", async () => {
    const db = {
      rpc: vi.fn().mockResolvedValue({ data: "evt-1", error: null }),
    };

    getDemoAdminClientMock.mockReturnValue(db);
    resolvePortalAccessEngagementBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-1",
      },
    });
    loadPortalRuntimeDescriptorForEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "hospitality",
      },
      error: null,
    });
    resolvePortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-1",
      },
    });

    const { POST } = await import("@/app/api/controller/dispatch/route");
    const response = await POST(new NextRequest("http://localhost/api/controller/dispatch", {
      method: "POST",
      headers: {
        host: "localhost",
      },
      body: JSON.stringify({
        packetId: "eng-1",
        portalSlug: "northline-robotics",
        token: "share-token-1",
        type: "CLIENT_INTERACTION",
        actor: {
          type: "client",
        },
        payload: {
          interaction: "connect_clicked",
          startupName: "Northline Robotics",
        },
        visibilityImpact: "internal_only",
        requiresApproval: false,
      }),
    }));

    const json = await response.json();

    expect(response.status).toBe(200);
    expect(resolvePortalAccessEngagementBySlugMock).toHaveBeenCalledWith(expect.objectContaining({
      slug: "northline-robotics",
      token: "share-token-1",
      inviteToken: null,
      hostname: "localhost",
    }));
    expect(resolvePortalAccessBySlugMock).toHaveBeenCalledWith("northline-robotics", "share-token-1", null, "localhost");
    expect(resolveAcceleratorPortalAccessBySlugMock).not.toHaveBeenCalled();
    expect(db.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "eng-1",
      p_event_type: "client_connect_clicked",
      p_actor_type: "client",
    }));
    expect(json).toMatchObject({
      ok: true,
      engagementId: "eng-1",
      applied: true,
    });
  });

  it("routes accelerator client interactions through the accelerator handler", async () => {
    const db = createTenantDb();
    getDemoAdminClientMock.mockReturnValue(db);
    resolvePortalAccessEngagementBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-acc-1",
        tenant_id: "tenant-1",
      },
    });
    loadPortalRuntimeDescriptorForEngagementIdMock.mockResolvedValue({
      data: {
        runtimeFamily: "accelerator",
      },
      error: null,
    });
    resolveAcceleratorPortalAccessBySlugMock.mockResolvedValue({
      ok: true,
      engagement: {
        id: "eng-acc-1",
        tenant_id: "tenant-1",
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "eng-acc-1",
        name: "Northline Robotics",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        portfolioState: null,
      },
      template: {},
      client: null,
      fleet: null,
      claimState: {
        founderClaimed: false,
      },
    });
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      runtimeFamily: "accelerator",
    });

    const { POST } = await import("@/app/api/controller/dispatch/route");
    const response = await POST(new NextRequest("http://localhost/api/controller/dispatch", {
      method: "POST",
      headers: {
        host: "localhost",
      },
      body: JSON.stringify({
        packetId: "eng-acc-1",
        portalSlug: "northline-robotics",
        token: "share-token-1",
        type: "CLIENT_INTERACTION",
        actor: {
          type: "client",
        },
        payload: {
          interaction: "open_to_connection_requested",
          connectionLabel: "Investors",
          requesterName: "Taylor Founder",
        },
        visibilityImpact: "internal_only",
        requiresApproval: false,
      }),
    }));

    const json = await response.json();

    expect(response.status).toBe(200);
    expect(resolveAcceleratorPortalAccessBySlugMock).toHaveBeenCalledWith({
      slug: "northline-robotics",
      token: "share-token-1",
      inviteToken: null,
      hostname: "localhost",
      expectedRuntimeFamily: "accelerator",
    });
    expect(resolvePortalAccessBySlugMock).not.toHaveBeenCalled();
    expect(loadAcceleratorPortalContextMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
      portalId: "eng-acc-1",
    });
    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalled();
    expect(db.updateCalls).toEqual([
      expect.objectContaining({
        table: "engagements",
        values: expect.objectContaining({
          portal_state: {
            runtimeFamily: "accelerator",
          },
        }),
      }),
    ]);
    expect(json).toMatchObject({
      ok: true,
      engagementId: "eng-acc-1",
      applied: true,
    });
  });

  it("maps packet-visible field edits into accelerator packet patches", async () => {
    const tenantDb = createTenantDb();
    getTenantCrudDbMock.mockReturnValue(tenantDb);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator",
        },
        user: {
          id: "user-1",
        },
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-1",
        name: "Northline Robotics",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        publishedAt: "2026-04-29T12:00:00.000Z",
      },
      template: {},
      client: null,
      fleet: null,
      claimState: {
        founderClaimed: false,
      },
    });
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      vertical: "accelerator",
      acceleratorDataPack: {
        founder: {
          bio: "Updated founder bio",
        },
      },
    });

    const { POST } = await import("@/app/api/controller/dispatch/route");
    const response = await POST(new NextRequest("http://localhost/api/controller/dispatch", {
      method: "POST",
      body: JSON.stringify({
        packetId: "portal-1",
        portalId: "portal-1",
        type: "FIELD_EDITED",
        actor: {
          type: "operator",
        },
        payload: {
          path: "visible.snapshot.bio",
          value: "Updated founder bio",
        },
        visibilityImpact: "client_visible",
        requiresApproval: false,
      }),
    }));

    const json = await response.json();

    expect(response.status).toBe(200);
    expect(loadAcceleratorPortalContextMock).toHaveBeenCalledWith({
      db: tenantDb,
      tenantId: "tenant-1",
      portalId: "portal-1",
    });
    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: expect.objectContaining({
        founder: expect.objectContaining({
          bio: "Updated founder bio",
        }),
      }),
      portalName: "Northline Robotics",
      updateSource: "operator_update",
    }));
    expect(tenantDb.updateCalls).toEqual([
      expect.objectContaining({
        table: "engagements",
        values: expect.objectContaining({
          name: "Northline Robotics",
          portal_state: expect.objectContaining({
            vertical: "accelerator",
          }),
        }),
      }),
    ]);
    expect(tenantDb.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "portal-1",
      p_event_type: "controller_field_edited",
      p_actor_id: "user-1",
    }));
    expect(json).toMatchObject({
      ok: true,
      engagementId: "portal-1",
      applied: true,
    });
  });

  it("supports controller-backed open-to updates through the shared portfolio mapper", async () => {
    const tenantDb = createTenantDb();
    getTenantCrudDbMock.mockReturnValue(tenantDb);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator",
        },
        user: {
          id: "user-2",
        },
      },
    });
    loadAcceleratorPortalContextMock.mockResolvedValue({
      portal: {
        id: "portal-2",
        name: "Sora Health",
      },
      snapshot: {
        acceleratorDataPack: buildBfnSamplePortalDataPack(),
        publishedAt: "2026-04-29T12:00:00.000Z",
      },
      template: {},
      client: null,
      fleet: null,
      claimState: {
        founderClaimed: false,
      },
    });
    buildUpdatedAcceleratorPortalStateMock.mockReturnValue({
      vertical: "accelerator",
      acceleratorDataPack: {
        networking: {
          openTo: ["Investors", "Mentorship"],
        },
      },
    });

    const { POST } = await import("@/app/api/controller/dispatch/route");
    const response = await POST(new NextRequest("http://localhost/api/controller/dispatch", {
      method: "POST",
      body: JSON.stringify({
        packetId: "portal-2",
        portalId: "portal-2",
        type: "FIELD_EDITED",
        actor: {
          type: "operator",
        },
        payload: {
          path: "visible.openTo",
          value: ["Investors", "Mentorship"],
        },
        visibilityImpact: "client_visible",
        requiresApproval: false,
      }),
    }));

    const json = await response.json();

    expect(response.status).toBe(200);
    expect(buildUpdatedAcceleratorPortalStateMock).toHaveBeenCalledWith(expect.objectContaining({
      patch: expect.objectContaining({
        networking: expect.objectContaining({
          openTo: ["Investors", "Mentorship"],
        }),
      }),
      updateSource: "operator_update",
    }));
    expect(tenantDb.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_payload: expect.objectContaining({
        path: "visible.openTo",
        canonicalPaths: ["networkIntent.openTo"],
      }),
    }));
    expect(json).toMatchObject({
      ok: true,
      engagementId: "portal-2",
      applied: true,
    });
  });

  it("records Discord-origin approval grants through the shared controller approval event path", async () => {
    const tenantDb = createTenantDb();
    getTenantCrudDbMock.mockReturnValue(tenantDb);
    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator",
        },
        user: {
          id: "user-9",
        },
      },
    });

    const { POST } = await import("@/app/api/controller/dispatch/route");
    const response = await POST(new NextRequest("http://localhost/api/controller/dispatch", {
      method: "POST",
      body: JSON.stringify({
        packetId: "portal-9",
        portalId: "portal-9",
        type: "APPROVAL_GRANTED",
        actor: {
          type: "operator",
        },
        payload: {
          source: "discord_agent_campaign_reply",
          proposalId: "proposal-9",
          campaignId: "campaign-9",
          analyticsReason: "discord_agent_proposal_approved:campaign-9",
        },
        visibilityImpact: "client_visible",
        requiresApproval: false,
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(tenantDb.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_engagement_id: "portal-9",
      p_event_type: "controller_approval_granted",
      p_actor_id: "user-9",
      p_actor_type: "user",
      p_payload: expect.objectContaining({
        source: "discord_agent_campaign_reply",
        proposalId: "proposal-9",
        campaignId: "campaign-9",
      }),
    }));
    expect(requestAnalyticsHealthRefreshMock).toHaveBeenCalledWith(expect.objectContaining({
      db: tenantDb,
      tenantId: "tenant-1",
      portalId: "portal-9",
      reason: "discord_agent_proposal_approved:campaign-9",
      triggerEventType: "controller_approval_granted",
    }));
    expect(json).toMatchObject({
      ok: true,
      eventType: "APPROVAL_GRANTED",
      engagementId: "portal-9",
      applied: true,
    });
  });
});
