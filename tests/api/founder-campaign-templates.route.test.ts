import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const {
  getDemoAdminClientMock,
  loadAcceleratorAdminSettingsForTenantMock,
  loadAcceleratorTenantProductConfigMock,
  requireAcceleratorCampaignRequestRoleMock,
  requireAcceleratorCampaignSlugRequestRoleMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  loadAcceleratorTenantProductConfigMock: vi.fn(),
  requireAcceleratorCampaignRequestRoleMock: vi.fn(),
  requireAcceleratorCampaignSlugRequestRoleMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorCampaignRequestRole: requireAcceleratorCampaignRequestRoleMock,
  requireAcceleratorCampaignSlugRequestRole: requireAcceleratorCampaignSlugRequestRoleMock,
}));

vi.mock("@/lib/accelerator/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/admin-settings")>("@/lib/accelerator/admin-settings");
  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

vi.mock("@/lib/accelerator/productization", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/productization")>("@/lib/accelerator/productization");
  return {
    ...actual,
    loadAcceleratorTenantProductConfig: loadAcceleratorTenantProductConfigMock,
  };
});

function buildTemplateRow(values: unknown) {
  const row = values as Record<string, unknown>;
  return {
    id: "template-1",
    tenant_id: String(row.tenant_id ?? "tenant-1"),
    template_key: String(row.template_key ?? "portal_ready"),
    purpose: row.purpose,
    audience: row.audience,
    status: row.status,
    title: String(row.title ?? "Template"),
    description: String(row.description ?? ""),
    delivery_channel: row.delivery_channel,
    target_portal_ids: row.target_portal_ids ?? [],
    subject: String(row.subject ?? ""),
    body: String(row.body ?? ""),
    questionnaire_json: row.questionnaire_json ?? null,
    metadata_json: row.metadata_json ?? {},
    created_by: String(row.created_by ?? "user-1"),
    updated_by: String(row.updated_by ?? "user-1"),
    created_at: "2026-05-04T12:00:00.000Z",
    updated_at: "2026-05-04T12:00:00.000Z",
  };
}

function buildAuthResult(tenantRole: "owner" | "editor") {
  return {
    success: true as const,
    context: {
      tenant: {
        id: "tenant-1",
        slug: "bfn-uoft",
        name: "BFN Incubator UofT",
      },
      tenantRole,
      user: {
        id: "user-1",
      },
    },
  };
}

describe("founder campaign templates route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requireAcceleratorCampaignSlugRequestRoleMock.mockImplementation((...args) => (
      requireAcceleratorCampaignRequestRoleMock(...args)
    ));
    loadAcceleratorTenantProductConfigMock.mockResolvedValue(null);
    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValue({
      programName: "BFN Incubator UofT",
      cohortLabel: "Summer 2026",
      directoryVisibility: true,
      allowPublicProfiles: true,
      reviewBeforePublish: true,
      matchingEnabled: true,
      profileRequirements: {
        founderIdentity: "optional",
        founderSnapshot: "optional",
        ventureSummary: "optional",
        documents: "optional",
        links: "optional",
        tractionMetrics: "optional",
      },
      completionThreshold: 50,
      promptSparseProfiles: true,
      roleLimits: {
        profileReviewers: 3,
        mentorManagers: 2,
        assignmentManagers: 2,
      },
      notifications: {
        mentorInvitationEmails: true,
        founderReminders: true,
        assignmentNotifications: true,
      },
      automation: {
        matchingSuggestions: true,
        autoAssignNewMembers: false,
        minimumMatchConfidence: 50,
      },
      onboarding: {
        compactIntakeCompletedAt: null,
      },
    });
  });

  it("lets owner/admin operators activate a campaign template", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_founder_campaign_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
        return { data: buildTemplateRow(state.values), error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue(buildAuthResult("owner"));

    const { PATCH } = await import("@/app/api/accelerator/founder-campaign-templates/[templateKey]/route");
    const response = await PATCH(
      new NextRequest("http://localhost/api/accelerator/founder-campaign-templates/portal_ready?tenantSlug=bfn-uoft", {
        method: "PATCH",
        body: JSON.stringify({
          audience: "all_founders",
          deliveryChannel: "email",
          status: "active",
          subject: "Your networking portal is ready",
          body: "Open your founder profile to start matching.",
        }),
      }),
      { params: Promise.resolve({ templateKey: "portal_ready" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.template).toMatchObject({
      templateKey: "portal_ready",
      status: "active",
      deliveryChannel: "email",
    });
    expect(requireAcceleratorCampaignSlugRequestRoleMock).toHaveBeenCalledWith(
      expect.any(NextRequest),
      "bfn-uoft",
    );
    expect(findQuery(db.queries, "accelerator_founder_campaign_templates", "upsert", (query) => (
      (query.values as Record<string, unknown>).status === "active"
    ))).toBeTruthy();
  });

  it("blocks editors from changing campaign activation state", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_founder_campaign_templates" && state.action === "select") {
        return { data: [], error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue(buildAuthResult("editor"));

    const { PATCH } = await import("@/app/api/accelerator/founder-campaign-templates/[templateKey]/route");
    const response = await PATCH(
      new NextRequest("http://localhost/api/accelerator/founder-campaign-templates/portal_ready", {
        method: "PATCH",
        body: JSON.stringify({
          audience: "all_founders",
          deliveryChannel: "email",
          status: "active",
          subject: "Your networking portal is ready",
          body: "Open your founder profile to start matching.",
        }),
      }),
      { params: Promise.resolve({ templateKey: "portal_ready" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(403);
    expect(json).toEqual({
      error: "Only owner or admin operators can activate or deactivate founder campaign templates.",
    });
    expect(findQuery(db.queries, "accelerator_founder_campaign_templates", "upsert")).toBeFalsy();
  });

  it("allows questionnaire-linked automation templates to use email delivery", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_founder_campaign_templates" && state.action === "select") {
        return {
          data: [buildTemplateRow({
            template_key: "questionnaire:weekly-pulse-all-cohorts",
            purpose: "update_request",
            audience: "all_founders",
            status: "active",
            title: "Weekly pulse",
            description: "A questionnaire is waiting in your portal.",
            delivery_channel: "portal",
            questionnaire_json: {
              id: "questionnaire-1",
              title: "Weekly pulse",
              description: "Share the latest update.",
              questions: [
                {
                  id: "traction_update",
                  label: "What changed in traction?",
                  helpText: null,
                  type: "text",
                  required: true,
                  options: [],
                  saveTarget: {
                    kind: "mapped_field",
                    draftKey: "startupOneLiner",
                  },
                },
              ],
            },
            metadata_json: {
              source: "questionnaire_automation",
              questionnaireTemplateId: "questionnaire-template-1",
              questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
            },
          })],
          error: null,
        };
      }

      if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
        return { data: buildTemplateRow(state.values), error: null };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue(buildAuthResult("owner"));

    const { PATCH } = await import("@/app/api/accelerator/founder-campaign-templates/[templateKey]/route");
    const response = await PATCH(
      new NextRequest("http://localhost/api/accelerator/founder-campaign-templates/questionnaire:weekly-pulse-all-cohorts", {
        method: "PATCH",
        body: JSON.stringify({
          deliveryChannel: "email",
        }),
      }),
      { params: Promise.resolve({ templateKey: "questionnaire:weekly-pulse-all-cohorts" }) },
    );
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.template).toMatchObject({
      templateKey: "questionnaire:weekly-pulse-all-cohorts",
      deliveryChannel: "email",
    });
    expect(findQuery(db.queries, "accelerator_founder_campaign_templates", "upsert", (query) => (
      (query.values as Record<string, unknown>).delivery_channel === "email"
    ))).toBeTruthy();
  });
});
