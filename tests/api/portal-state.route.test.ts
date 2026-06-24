import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const requireEngagementWorkspaceRoleMock = vi.fn();
const loadPortalRuntimeDescriptorForTenantIdMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireEngagementWorkspaceRole: requireEngagementWorkspaceRoleMock,
}));

vi.mock("@/lib/portal/runtime-family", async () => {
  const actual = await vi.importActual<typeof import("@/lib/portal/runtime-family")>("@/lib/portal/runtime-family");
  return {
    ...actual,
    loadPortalRuntimeDescriptorForTenantId: loadPortalRuntimeDescriptorForTenantIdMock,
  };
});

describe("portal state route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    loadPortalRuntimeDescriptorForTenantIdMock.mockResolvedValue({
      data: { runtimeFamily: "hospitality" },
      error: null,
    });
  });

  it("publishes using the engagement phase-derived fallback when no portal state exists yet", async () => {
    const lifecycleDefinitionVersion = {
      id: "definition-version-1",
      lifecycle_definition_id: "definition-1",
      tenant_id: "tenant-1",
      version: 1,
      status: "published",
      definition_json: { stages: [{ key: "qualified", label: "Qualified" }] },
      schema_version: 1,
      published_at: "2026-03-25T10:00:00.000Z",
    };

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-1",
            name: "ACME Engagement",
            portal_state: {
              hospitalityTemplate: {
                slug: "corporate",
                versionId: "template-version-1",
              },
              hospitalityDataPack: {
                currentStage: "delivery",
              },
              revenueRoom: {
                currentStage: "delivery",
                stageConfigs: {},
              },
            },
            phase: "delivery",
            updated_at: "2026-03-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-1",
            slug: "corporate",
          },
        };
      }

      if (state.table === "engagement_rooms" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            slug: "corporate",
            name: "Corporate Lifecycle",
            record_type: "corporate_account",
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return { data: lifecycleDefinitionVersion };
      }

      if (state.table === "lifecycle_records" && state.action === "upsert") {
        return {
          data: {
            id: "record-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_definition_version_id: "definition-version-1",
            record_type: "corporate_account",
            current_stage_key: "delivery_active",
            qualification_status: "qualified",
            readiness_status: "launch_ready",
            state_json: { blockers: [], documents: [] },
          },
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return { data: null };
      }

      if (state.table === "portal_instances" && state.action === "insert") {
        return {
          data: {
            id: "instance-1",
            tenant_id: "tenant-1",
            engagement_id: "eng-1",
            lifecycle_record_id: "record-1",
            portal_template_version_id: "template-version-1",
            status: "published",
            current_version: 1,
            published_snapshot_json: state.values && (state.values as { published_snapshot_json?: unknown }).published_snapshot_json,
            last_projected_at: "2026-03-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "portal_instance_versions" && state.action === "insert") {
        return {
          data: {
            id: "instance-version-1",
            portal_instance_id: "instance-1",
            version: 1,
            snapshot_json: state.values && (state.values as { snapshot_json?: unknown }).snapshot_json,
          },
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: { portal_state: state.values && (state.values as { portal_state: unknown }).portal_state } };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com", user_metadata: { full_name: "Owner Name" } },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase,
      },
    });

    const { POST } = await import("@/app/api/engagements/[id]/portal-state/route");
    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/portal-state", {
      method: "POST",
      body: JSON.stringify({ action: "publish" }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      portalState: {
        draft: expect.objectContaining({ currentStage: "active_plan", paymentState: "paid" }),
        published: expect.objectContaining({ currentStage: "active_plan", paymentState: "paid" }),
        publishedBy: expect.objectContaining({ id: "user-1", email: "owner@example.com", name: "Owner Name" }),
        hospitalityLifecycle: expect.objectContaining({
          record: expect.objectContaining({
            id: "eng-1",
            tenantId: "tenant-1",
          }),
        }),
      },
    });
    expect(supabase.rpc).toHaveBeenCalledWith("insert_engagement_event", expect.objectContaining({
      p_event_type: "portal_published",
    }));

    const lifecycleUpsertQuery = findQuery(supabase.queries, "lifecycle_records", "upsert");
    expect(lifecycleUpsertQuery).toBeTruthy();

    const portalInstanceInsertQuery = findQuery(supabase.queries, "portal_instances", "insert");
    expect(portalInstanceInsertQuery?.values).toMatchObject({
      tenant_id: "tenant-1",
      engagement_id: "eng-1",
      lifecycle_record_id: "record-1",
      portal_template_version_id: "template-version-1",
      status: "published",
    });
  });

  it("returns 410 for lifecycle-rendered tenants publishing through the legacy engagement route", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            name: "Maria Reyes",
            portal_state: {
              hospitalityTemplate: {
                slug: "corporate",
                versionId: "template-version-1",
              },
            },
            phase: "qualification",
            updated_at: "2026-04-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "lifecycle_definitions" && state.action === "select") {
        return {
          data: {
            id: "definition-1",
            tenant_id: "tenant-1",
            slug: "corporate",
            name: "Corporate Lifecycle",
            record_type: "corporate_account",
            active_version_id: "definition-version-1",
          },
        };
      }

      if (state.table === "lifecycle_definition_versions" && state.action === "select") {
        return {
          data: {
            id: "definition-version-1",
            lifecycle_definition_id: "definition-1",
            tenant_id: "tenant-1",
            version: 1,
            status: "published",
            definition_json: {
              qualificationDomains: [
                {
                  key: "legal_viability",
                  label: "Legal viability",
                  decisions: [
                    { key: "ok", blocks: false },
                    { key: "needs_docs", blocks: true },
                  ],
                },
              ],
            },
            schema_version: 1,
            published_at: "2026-04-25T10:00:00.000Z",
          },
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1", email: "owner@example.com", user_metadata: { full_name: "Owner Name" } },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase,
      },
    });

    const { POST } = await import("@/app/api/engagements/[id]/portal-state/route");
    const response = await POST(new NextRequest("http://localhost/api/engagements/eng-1/portal-state", {
      method: "POST",
      body: JSON.stringify({ action: "publish" }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(410);
    await expect(response.json()).resolves.toMatchObject({
      redirectTo: "/dashboard/portal-preview/eng-1?view=live&controls=1",
    });
  });

  it("does not emit a draft-saved event for text-only draft edits", async () => {
    const existingPortalState = {
      draft: {
        widgets: [{
          id: "eng-1-welcome",
          type: "welcome",
          title: "Welcome",
          mode: "manual",
          width: "full",
          visibleInStages: ["discovery"],
          draftPayload: { body: "Old copy" },
          publishedPayload: { body: "Old copy" },
          visible: true,
        }],
        currentStage: "discovery",
        paymentState: "not_requested",
      },
      published: null,
      publishedAt: null,
      publishedBy: null,
    };

    const nextPortalState = {
      ...existingPortalState,
      draft: {
        ...existingPortalState.draft,
        widgets: [{
          ...existingPortalState.draft.widgets[0],
          draftPayload: { body: "New copy" },
        }],
      },
    };

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            name: "ACME Engagement",
            portal_state: existingPortalState,
            phase: "proposal",
            updated_at: "2026-03-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: { portal_state: state.values && (state.values as { portal_state: unknown }).portal_state } };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase,
      },
    });

    const { PATCH } = await import("@/app/api/engagements/[id]/portal-state/route");
    const response = await PATCH(new NextRequest("http://localhost/api/engagements/eng-1/portal-state", {
      method: "PATCH",
      body: JSON.stringify({ portalState: nextPortalState }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("preserves revenue-room portal fields when a partial legacy-style payload updates only draft and publish keys", async () => {
    const existingPortalState = {
      draft: {
        currentStage: "discovery",
        paymentState: "not_requested",
        stageConfigs: {},
      },
      published: {
        currentStage: "discovery",
        paymentState: "not_requested",
        stageConfigs: {},
      },
      publishedAt: "2026-04-01T12:00:00.000Z",
      publishedBy: {
        id: "user-1",
        email: "owner@example.com",
        name: "Owner Name",
      },
      revenueRoom: {
        currentStage: "discovery",
        stageConfigs: {
          discovery: {
            widgets: [{ id: "summary-1", kind: "summary", title: "Revenue room summary" }],
          },
        },
      },
      revenueRoomPresentation: {
        workspaceName: "TechFlow",
      },
      publishedRevenueRoom: {
        currentStage: "discovery",
        stageConfigs: {
          discovery: {
            widgets: [{ id: "summary-1", kind: "summary", title: "Published revenue room summary" }],
          },
        },
      },
      publishedRevenueRoomPresentation: {
        workspaceName: "TechFlow",
      },
      publishedClientRooms: [
        {
          id: "room-1",
          engagementId: "eng-1",
          key: "scope",
          label: "Scope",
          type: "notes",
          visibility: "client_edit",
          required: false,
          orderIndex: 0,
          createdAt: "2026-04-01T12:00:00.000Z",
          updatedAt: "2026-04-01T12:00:00.000Z",
          blocks: [],
        },
      ],
    };

    const incomingPortalState = {
      draft: {
        currentStage: "discovery",
        paymentState: "not_requested",
        stageConfigs: {},
      },
      published: existingPortalState.published,
      publishedAt: existingPortalState.publishedAt,
      publishedBy: existingPortalState.publishedBy,
    };

    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            name: "ACME Engagement",
            portal_state: existingPortalState,
            phase: "proposal",
            updated_at: "2026-03-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: { portal_state: state.values && (state.values as { portal_state: unknown }).portal_state } };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({ data: null, error: null });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase,
      },
    });

    const { PATCH } = await import("@/app/api/engagements/[id]/portal-state/route");
    const response = await PATCH(new NextRequest("http://localhost/api/engagements/eng-1/portal-state", {
      method: "PATCH",
      body: JSON.stringify({ portalState: incomingPortalState }),
    }), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);

    const updateQuery = findQuery(supabase.queries, "engagements", "update");
    const persistedPortalState = (updateQuery?.values as { portal_state?: Record<string, unknown> } | undefined)?.portal_state;

    expect(persistedPortalState).toMatchObject({
      revenueRoom: existingPortalState.revenueRoom,
      revenueRoomPresentation: existingPortalState.revenueRoomPresentation,
      publishedRevenueRoom: existingPortalState.publishedRevenueRoom,
      publishedRevenueRoomPresentation: existingPortalState.publishedRevenueRoomPresentation,
      publishedClientRooms: existingPortalState.publishedClientRooms,
    });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("blocks accelerator-family engagements from the hospitality portal-state route", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            name: "Atlas Health",
            portal_state: {
              runtimeFamily: "accelerator",
              vertical: "accelerator",
            },
            phase: "delivery",
            updated_at: "2026-03-25T10:00:00.000Z",
          },
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: {
            id: "tenant-1",
            slug: "atlas-health",
            name: "Atlas Health",
            metadata: {
              provisioningType: "accelerator",
              vertical: "accelerator",
            },
            settings: {},
          },
        };
      }

      return { data: null };
    });

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase,
      },
    });

    const { GET } = await import("@/app/api/engagements/[id]/portal-state/route");
    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/portal-state"), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(410);
    await expect(response.json()).resolves.toEqual({
      error: "This route only serves hospitality portal state.",
    });
  });
});
