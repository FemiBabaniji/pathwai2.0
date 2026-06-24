import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import { projectHospitalityLifecycleRecord } from "@/lib/hospitality/projector/lifecycle-projector";
import {
  getHospitalityTemplate,
  type HospitalityTemplateDraft,
} from "@/lib/hospitality/templates";
import { renderPortalInstanceSnapshot } from "@/lib/lifecycle/render/render-portal-instance-snapshot";

const getDemoAdminClientMock = vi.fn();
const maybeDispatchAutomationEventsInlineMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/automation-events/inline", () => ({
  maybeDispatchAutomationEventsInline: maybeDispatchAutomationEventsInlineMock,
}));

function projectPublishedPortalState(args: {
  engagementId: string;
  tenantId: string;
  portalState: ReturnType<typeof buildHospitalityPortalState>;
  rooms?: Array<{
    id: string;
    key: string;
    visibility: "consultant_only" | "client_view" | "client_edit" | string;
    blocks: Array<{
      id: string;
      blockType: string;
      content?: string | null;
      caption?: string | null;
      metadata?: Record<string, unknown> | null;
      createdAt?: string;
    }>;
  }>;
  now?: string;
}) {
  const record = projectHospitalityLifecycleRecord(args);
  if (!record) {
    throw new Error("Expected hospitality lifecycle projection to produce a record");
  }

  return renderPortalInstanceSnapshot({
    baseSnapshot: args.portalState,
    record,
  });
}

function createPortalAdminSupabase() {
  const publishedPortalState = {
    publishedAt: "2026-03-25T10:00:00.000Z",
    publishedRevenueRoom: {
      document: {
        title: "ACME Delivery",
      },
      stages: [],
    },
    publishedRevenueRoomPresentation: {
      stageOverrides: null,
    },
    publishedClientRooms: [
      {
        id: "room-1",
        engagementId: "eng-1",
        key: "overview",
        label: "Overview",
        type: "scope",
        visibility: "client_view",
        prompt: "Portal overview",
        required: true,
        orderIndex: 0,
        createdAt: "2026-03-25T10:00:00.000Z",
        updatedAt: "2026-03-25T10:00:00.000Z",
        blocks: [
          {
            id: "block-1",
            roomId: "room-1",
            blockType: "text",
            content: "Hello client",
            storagePath: null,
            caption: null,
            metadata: {},
            orderIndex: 0,
            createdBy: "user-1",
            createdAt: "2026-03-25T10:00:00.000Z",
            updatedAt: "2026-03-25T10:00:00.000Z",
          },
        ],
      },
    ],
  };

  return {
    from(table: string) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        in() {
          return this;
        },
        is() {
          return this;
        },
        gt() {
          return this;
        },
        order() {
          return this;
        },
        limit() {
          return this;
        },
        single: async () => {
          if (table === "engagements") {
            return {
              data: {
                id: "eng-1",
                slug: "acme",
                name: "ACME Delivery",
                tenant_id: "tenant-1",
                phase: "delivery",
                start_date: "2026-03-01",
                end_date: null,
                updated_at: "2026-03-25T10:00:00.000Z",
                theme: "dark",
                share_token: "token-123",
                share_token_expires_at: null,
                share_token_revoked_at: null,
                client_id: "client-1",
                owner_id: "user-1",
              },
              error: null,
            };
          }

          if (table === "portal_instances") {
            return {
              data: {
                id: "instance-1",
                tenant_id: "tenant-1",
                engagement_id: "eng-1",
                lifecycle_record_id: "lifecycle-1",
                portal_template_version_id: "template-version-1",
                status: "published",
                current_version: 1,
                published_snapshot_json: publishedPortalState,
                last_projected_at: "2026-03-25T10:00:00.000Z",
                created_at: "2026-03-25T10:00:00.000Z",
                updated_at: "2026-03-25T10:00:00.000Z",
              },
              error: null,
            };
          }

          if (table === "clients") {
            return {
              data: {
                id: "client-1",
                name: "ACME",
                logo_url: "https://example.com/logo.png",
              },
              error: null,
            };
          }

          if (table === "tenants") {
            return {
              data: {
                slug: "acme-incubator",
              },
              error: null,
            };
          }

          if (table === "portal_views") {
            return {
              data: null,
              error: null,
            };
          }

          return { data: null, error: null };
        },
        maybeSingle: async () => {
          if (table === "engagements") {
            return {
              data: {
                id: "eng-1",
                slug: "acme",
                name: "ACME Delivery",
                tenant_id: "tenant-1",
                phase: "delivery",
                start_date: "2026-03-01",
                end_date: null,
                updated_at: "2026-03-25T10:00:00.000Z",
                theme: "dark",
                share_token: "token-123",
                share_token_expires_at: null,
                share_token_revoked_at: null,
                client_id: "client-1",
                owner_id: "user-1",
              },
              error: null,
            };
          }

          if (table === "portal_instances") {
            return {
              data: {
                id: "instance-1",
                tenant_id: "tenant-1",
                engagement_id: "eng-1",
                lifecycle_record_id: "lifecycle-1",
                portal_template_version_id: "template-version-1",
                status: "published",
                current_version: 1,
                published_snapshot_json: publishedPortalState,
                last_projected_at: "2026-03-25T10:00:00.000Z",
                created_at: "2026-03-25T10:00:00.000Z",
                updated_at: "2026-03-25T10:00:00.000Z",
              },
              error: null,
            };
          }

          if (table === "workspace_settings") {
            return {
              data: {
                portal_template: "advisory",
                portal_brand_name: "Observe First Advisory",
                portal_accent_color: "#224488",
                portal_blueprint: {
                  headline: "A current client portal built from reviewed work.",
                  intro: "Paid clients inherit a tailored portal shell.",
                  sections: ["Overview", "Progress"],
                },
                billing_status: "active",
              },
              error: null,
            };
          }

          if (table === "tenants") {
            return {
              data: {
                slug: "acme-incubator",
              },
              error: null,
            };
          }

          return { data: null, error: null };
        },
        upsert: async () => ({ data: null, error: null }),
        then: async (onFulfilled: (value: { data: unknown; error: null }) => unknown) => {
          if (table === "engagements") {
            return onFulfilled({
              data: [
                {
                  id: "eng-1",
                  slug: "acme",
                  name: "ACME Delivery",
                  tenant_id: "tenant-1",
                  phase: "delivery",
                  start_date: "2026-03-01",
                  end_date: null,
                  updated_at: "2026-03-25T10:00:00.000Z",
                  theme: "dark",
                  share_token: "token-123",
                  share_token_expires_at: null,
                  share_token_revoked_at: null,
                  client_id: "client-1",
                  owner_id: "user-1",
                },
              ],
              error: null,
            });
          }

          if (table === "engagement_rooms") {
            return onFulfilled({
              data: [
                {
                  id: "room-1",
                  engagement_id: "eng-1",
                  key: "overview",
                  label: "Overview",
                  type: "scope",
                  visibility: "client_view",
                  prompt: "Portal overview",
                  required: true,
                  order_index: 0,
                  created_at: "2026-03-25T10:00:00.000Z",
                  updated_at: "2026-03-25T10:00:00.000Z",
                },
              ],
              error: null,
            });
          }

          if (table === "engagement_blocks") {
            return onFulfilled({
              data: [
                {
                  id: "block-1",
                  room_id: "room-1",
                  block_type: "text",
                  content: "Hello client",
                  storage_path: null,
                  caption: null,
                  metadata: null,
                  order_index: 0,
                  version: 1,
                  created_by: "user-1",
                  created_at: "2026-03-25T10:00:00.000Z",
                },
              ],
              error: null,
            });
          }

          return onFulfilled({ data: null, error: null });
        },
      };
    },
    rpc: async () => ({ data: null, error: null }),
  };
}

function buildLoadedOwnerTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("owner");
  if (!template) {
    throw new Error("Owner template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    ...(template.schemaVersion !== undefined ? { schemaVersion: template.schemaVersion } : {}),
    ...(template.shell ? { shell: template.shell } : {}),
    ...(template.blocksByStage ? { blocksByStage: template.blocksByStage } : {}),
    ...(template.lifecycle ? { lifecycle: template.lifecycle } : {}),
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "hospitality-owner-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 3,
    draft,
  };
}

function createHospitalityPortalAdminSupabase() {
  const basePortalState = buildHospitalityPortalState({
    template: buildLoadedOwnerTemplate(),
    roomName: "Harborview owner room",
    currentPhase: "discovery",
    ownerName: "Santiago Serrano",
    seedData: {
      owner_name: "Ava Grant",
      property_address: "21 King St W, Toronto",
    },
    publishedBy: {
      id: "user-1",
      email: "owner@example.com",
      name: "Santiago Serrano",
    },
  });
  const portalState = projectPublishedPortalState({
    engagementId: "eng-h-1",
    tenantId: "tenant-1",
    portalState: basePortalState,
    rooms: [],
  });

  return {
    from(table: string) {
      return {
        select() {
          return this;
        },
        eq() {
          return this;
        },
        in() {
          return this;
        },
        is() {
          return this;
        },
        gt() {
          return this;
        },
        order() {
          return this;
        },
        limit() {
          return this;
        },
        single: async () => {
          if (table === "portal_views") {
            return { data: null, error: null };
          }

          return { data: null, error: null };
        },
        maybeSingle: async () => {
          if (table === "engagements") {
            return {
              data: {
                id: "eng-h-1",
                slug: "harborview-owner",
                name: "Harborview owner room",
                tenant_id: "tenant-1",
                phase: "discovery",
                start_date: "2026-03-01",
                end_date: null,
                updated_at: "2026-03-25T10:00:00.000Z",
                theme: "light",
                share_token: "token-123",
                share_token_expires_at: null,
                share_token_revoked_at: null,
                client_id: "client-1",
                owner_id: "user-1",
                portal_state: portalState,
              },
              error: null,
            };
          }

          if (table === "portal_instances") {
            return {
              data: {
                id: "instance-h-1",
                tenant_id: "tenant-1",
                engagement_id: "eng-h-1",
                lifecycle_record_id: "lifecycle-h-1",
                portal_template_version_id: "template-version-h-1",
                status: "published",
                current_version: 1,
                published_snapshot_json: portalState,
                last_projected_at: "2026-03-25T10:00:00.000Z",
                created_at: "2026-03-25T10:00:00.000Z",
                updated_at: "2026-03-25T10:00:00.000Z",
              },
              error: null,
            };
          }

          if (table === "workspace_settings") {
            return {
              data: {
                portal_template: "advisory",
                portal_brand_name: "The Hospitality Brand",
                portal_accent_color: "#224488",
                portal_blueprint: {},
                billing_status: "active",
              },
              error: null,
            };
          }

          return { data: null, error: null };
        },
        upsert: async () => ({ data: null, error: null }),
        then: async (onFulfilled: (value: { data: unknown; error: null }) => unknown) => {
          if (table === "engagements") {
            return onFulfilled({
              data: [
                {
                  id: "eng-h-1",
                  slug: "harborview-owner",
                  name: "Harborview owner room",
                  tenant_id: "tenant-1",
                  phase: "discovery",
                  start_date: "2026-03-01",
                  end_date: null,
                  updated_at: "2026-03-25T10:00:00.000Z",
                  theme: "light",
                  share_token: "token-123",
                  share_token_expires_at: null,
                  share_token_revoked_at: null,
                  client_id: "client-1",
                  owner_id: "user-1",
                  portal_state: portalState,
                },
              ],
              error: null,
            });
          }

          if (table === "engagement_rooms" || table === "engagement_blocks" || table === "client_contacts") {
            return onFulfilled({ data: [], error: null });
          }

          if (table === "engagement_events") {
            return onFulfilled({ data: [], error: null });
          }

          if (table === "clients") {
            return onFulfilled({
              data: {
                id: "client-1",
                name: "Ava Grant",
                logo_url: null,
              },
              error: null,
            });
          }

          return onFulfilled({ data: null, error: null });
        },
      };
    },
    rpc: async () => ({ data: null, error: null }),
  };
}

describe("public portal route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    maybeDispatchAutomationEventsInlineMock.mockResolvedValue(undefined);
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://supabase.test";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-test";
  });

  it("returns custom portal branding for active paid workspaces", async () => {
    getDemoAdminClientMock.mockReturnValue(createPortalAdminSupabase());

    const { GET } = await import("@/app/api/portal/[slug]/route");
    const response = await GET(new NextRequest("http://localhost/api/portal/acme?token=token-123"), {
      params: Promise.resolve({ slug: "acme" }),
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.engagement.tenantSlug).toBe("acme-incubator");
    expect(json.engagement.portalBrand).toMatchObject({
      enabled: true,
      template: "advisory",
      brandName: "Observe First Advisory",
      accentColor: "#224488",
      sections: ["Overview", "Progress"],
    });
    expect(json.engagement.rooms).toHaveLength(1);
  });

  it("projects a hospitality lifecycle record into the public portal response", async () => {
    getDemoAdminClientMock.mockReturnValue(createHospitalityPortalAdminSupabase());

    const { GET } = await import("@/app/api/portal/[slug]/route");
    const response = await GET(new NextRequest("http://localhost/api/portal/harborview-owner?token=token-123"), {
      params: Promise.resolve({ slug: "harborview-owner" }),
    });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.engagement.portalState.hospitalityLifecycle.record).toMatchObject({
      stage: "inquiry",
      nextAction: {
        type: "upload",
        label: "Upload supporting files",
      },
    });
  });

  it("rejects accelerator traffic on the shared hospitality read API and returns the canonical accelerator API path", async () => {
    const acceleratorBoundaryDb = {
      from(table: string) {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          limit() {
            return this;
          },
          maybeSingle: async () => {
            if (table === "tenants") {
              return {
                data: {
                  id: "tenant-a-1",
                  slug: "bfn-uoft",
                  name: "BFN Incubator UofT",
                  metadata: {
                    provisioningType: "accelerator",
                    vertical: "accelerator",
                  },
                  settings: {},
                },
                error: null,
              };
            }

            if (table === "engagements") {
              return {
                data: null,
                error: null,
              };
            }

            return { data: null, error: null };
          },
          then: async (onFulfilled: (value: { data: unknown; error: null }) => unknown) => {
            if (table === "engagements") {
              return onFulfilled({
                data: [
                  {
                    id: "eng-a-1",
                    slug: "atlas-health",
                    tenant_id: "tenant-a-1",
                    share_token: "share-token-1",
                  },
                ],
                error: null,
              });
            }

            return onFulfilled({ data: null, error: null });
          },
        };
      },
    };

    getDemoAdminClientMock.mockReturnValue(acceleratorBoundaryDb);

    const { GET } = await import("@/app/api/portal/[slug]/route");
    const response = await GET(new NextRequest("http://localhost/api/portal/atlas-health?token=share-token-1"), {
      params: Promise.resolve({ slug: "atlas-health" }),
    });
    const json = await response.json();

    expect(response.status).toBe(409);
    expect(json).toMatchObject({
      error: "This endpoint only serves hospitality portals.",
      runtimeFamily: "accelerator",
      canonicalApiPath: "/api/t/portal/atlas-health?token=share-token-1",
      canonicalPagePath: "/t/portal/atlas-health?token=share-token-1",
    });
  });
});
