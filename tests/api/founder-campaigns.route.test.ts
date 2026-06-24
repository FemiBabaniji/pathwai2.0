import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";
import { buildMultiFounderTenantIndexFixture } from "../unit/tenant-controller-capabilities.fixtures";

const {
  getDemoAdminClientMock,
  loadAcceleratorAdminSettingsForTenantMock,
  requireAcceleratorCampaignRequestRoleMock,
  requireAcceleratorCampaignSlugRequestRoleMock,
  loadTenantPortfolioIndexMock,
  loadPersistedStaleProfileSignalsMock,
} = vi.hoisted(() => ({
  getDemoAdminClientMock: vi.fn(),
  loadAcceleratorAdminSettingsForTenantMock: vi.fn(),
  requireAcceleratorCampaignRequestRoleMock: vi.fn(),
  requireAcceleratorCampaignSlugRequestRoleMock: vi.fn(),
  loadTenantPortfolioIndexMock: vi.fn(),
  loadPersistedStaleProfileSignalsMock: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/accelerator/access", () => ({
  requireAcceleratorCampaignRequestRole: requireAcceleratorCampaignRequestRoleMock,
  requireAcceleratorCampaignSlugRequestRole: requireAcceleratorCampaignSlugRequestRoleMock,
}));

vi.mock("@/lib/accelerator/tenant-controller", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/tenant-controller")>("@/lib/accelerator/tenant-controller");

  return {
    ...actual,
    loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
  };
});

vi.mock("@/lib/accelerator/tenant-controller/load-tenant-portfolio-index", () => ({
  loadTenantPortfolioIndex: loadTenantPortfolioIndexMock,
}));

vi.mock("@/lib/accelerator/background-jobs/stale-profile-signals", () => ({
  loadPersistedStaleProfileSignals: loadPersistedStaleProfileSignalsMock,
}));

vi.mock("@/lib/accelerator/admin-settings", async () => {
  const actual = await vi.importActual<typeof import("@/lib/accelerator/admin-settings")>("@/lib/accelerator/admin-settings");

  return {
    ...actual,
    loadAcceleratorAdminSettingsForTenant: loadAcceleratorAdminSettingsForTenantMock,
  };
});

function buildDiscordPublishedSnapshot() {
  const defaults = buildDefaultAcceleratorDiscordAgentConfig();

  return {
    runtimeFamily: "accelerator",
    vertical: "accelerator",
    publishedAt: "2026-05-12T12:00:00.000Z",
    template: {
      id: "template-1",
      versionId: "template-version-1",
      slug: "startup_portfolio",
      ref: "startup_portfolio",
      name: "Startup Portfolio",
      sections: [],
      productConfig: {
        metadata: {
          discordAgentConfig: {
            ...defaults,
            enabled: true,
            tenantSlug: "bfn-uoft",
            guildId: "guild-1",
            channelIds: ["channel-1"],
            updateRequests: {
              ...defaults.updateRequests,
              enabled: true,
              allowedPurposes: ["update_request", "context_refresh", "stale_profile_nudge"],
            },
            identityResolution: {
              ...defaults.identityResolution,
              discordUserPortalMap: {
                "discord-user-sparrow": "portal-sparrow",
              },
            },
          },
        },
      },
    },
    acceleratorDataPack: {
      founder: {
        name: "Sara Pope",
        email: "sara@sparrowlabs.example.com",
      },
      startup: {
        name: "Sparrow Labs",
      },
    },
    acceleratorPresentation: {},
  };
}

function buildCampaignTemplateRow(values: unknown) {
  const row = values as Record<string, unknown>;
  return {
    id: `template-${String(row.template_key ?? "campaign")}`,
    tenant_id: String(row.tenant_id ?? "tenant-1"),
    template_key: String(row.template_key ?? "campaign"),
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
    created_at: "2026-05-12T12:00:00.000Z",
    updated_at: "2026-05-12T12:00:00.000Z",
  };
}

describe("founder campaigns route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    requireAcceleratorCampaignSlugRequestRoleMock.mockImplementation((...args) => (
      requireAcceleratorCampaignRequestRoleMock(...args)
    ));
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

  it("sends sparse-profile nudges using tenant-controller recommendations as the segment source", async () => {
    const db = createSupabaseMock(
      (state) => {
        if (state.table === "engagements" && state.action === "select") {
          return {
            data: [{
              id: "portal-sparrow",
              slug: "sparrow-labs",
              share_token: "share-sparrow",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            }],
            error: null,
          };
        }

        if (state.table === "background_jobs" && state.action === "insert") {
          const values = state.values as { scheduled_for?: string };
          return {
            data: {
              id: "job-1",
              scheduled_for: values.scheduled_for,
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
          return {
            data: buildCampaignTemplateRow(state.values),
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-1", error: null }),
    );

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([
      {
        tenantId: "tenant-1",
        portalId: "portal-sparrow",
        portalSlug: "sparrow-labs",
        founderName: "Sara Pope",
        founderEmail: "sara@sparrowlabs.example.com",
        startupName: "Sparrow Labs",
        status: "stale",
        severity: "high",
        targetWidgetId: "open_to",
        summary: "Sparrow Labs has stale networking profile signals (90 days since the last meaningful update).",
        rationale: "Last founder activity was recorded on 2026-02-12. Refresh founder positioning or current asks so search, matching, and operator follow-up stay accurate.",
        lastActivityAt: "2026-02-12T12:00:00.000Z",
        staleSince: "2026-02-12T12:00:00.000Z",
        staleDays: 90,
        generatedAt: "2026-05-12T12:00:00.000Z",
        detectedAt: "2026-05-12T12:00:00.000Z",
        metadata: {},
        lastReason: null,
        lastTriggerEventType: null,
      },
    ]);

    const { POST } = await import("@/app/api/accelerator/founder-campaigns/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/founder-campaigns?tenantSlug=bfn-uoft", {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        purpose: "stale_profile_nudge",
        audience: "segment",
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(requireAcceleratorCampaignSlugRequestRoleMock).toHaveBeenCalledWith(
      expect.any(NextRequest),
      "bfn-uoft",
    );
    expect(loadTenantPortfolioIndexMock).toHaveBeenCalledWith({
      db,
      tenantId: "tenant-1",
    });
    expect(json.campaign).toMatchObject({
      purpose: "stale_profile_nudge",
      audience: "segment",
      status: "sent",
      targetPortalIds: ["portal-sparrow"],
    });
    expect(json.targets).toEqual([
      expect.objectContaining({
        portalId: "portal-sparrow",
        founderEmail: "sara@sparrowlabs.example.com",
        targetWidgetId: "open_to",
      }),
    ]);
    expect(json.eventTypes).toEqual([
      "founder_notification_campaign_created",
      "founder_notification_campaign_sent",
      "founder_sparse_profile_nudge_requested",
    ]);
    expect(json.deliverySummary).toMatchObject({
      deliveryCount: 1,
      queuedDeliveries: 1,
      skippedDeliveries: 0,
      jobId: "job-1",
    });
    expect(findQuery(db.queries, "accelerator_founder_notification_campaigns", "upsert")).toBeTruthy();
    expect(findQuery(db.queries, "accelerator_founder_campaign_deliveries", "insert")).toBeTruthy();
    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.founder-campaign.dispatch"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_sparse_profile_nudge_requested"
    ))).toBeTruthy();
  });

  it("supports explicit portal-ready sends without rebuilding a second targeting path", async () => {
    const db = createSupabaseMock(
      (state) => {
        if (state.table === "engagements" && state.action === "select") {
          return {
            data: [{
              id: "portal-atlas",
              slug: "atlas-health",
              share_token: "share-atlas",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            }],
            error: null,
          };
        }

        if (state.table === "background_jobs" && state.action === "insert") {
          const values = state.values as { scheduled_for?: string };
          return {
            data: {
              id: "job-2",
              scheduled_for: values.scheduled_for,
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
          return {
            data: buildCampaignTemplateRow(state.values),
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-2", error: null }),
    );

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([]);

    const { POST } = await import("@/app/api/accelerator/founder-campaigns/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/founder-campaigns", {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        purpose: "portal_ready",
        audience: "specific_portals",
        targetPortalIds: ["portal-atlas"],
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.targets).toEqual([
      expect.objectContaining({
        portalId: "portal-atlas",
        founderEmail: "alicia@atlashealth.example.com",
        targetWidgetId: null,
        rationale: null,
      }),
    ]);
    expect(json.eventTypes).toEqual([
      "founder_notification_campaign_created",
      "founder_notification_campaign_sent",
      "founder_networking_portal_ready_notification_requested",
      "founder_networking_portal_ready_notification_sent",
    ]);
    expect(json.deliverySummary).toMatchObject({
      deliveryCount: 1,
      queuedDeliveries: 1,
      skippedDeliveries: 0,
      jobId: "job-2",
    });
    expect(findQuery(db.queries, "accelerator_founder_notification_campaigns", "upsert")).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_requested"
    ))).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "founder_networking_portal_ready_notification_sent"
    ))).toBeTruthy();
  });

  it("blocks reminder-purpose founder campaigns when founder reminders are disabled", async () => {
    const db = createSupabaseMock(() => ({ data: null, error: null }));

    loadAcceleratorAdminSettingsForTenantMock.mockResolvedValueOnce({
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
        founderReminders: false,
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
    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([]);

    const { POST } = await import("@/app/api/accelerator/founder-campaigns/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/founder-campaigns", {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        purpose: "update_request",
        audience: "specific_portals",
        targetPortalIds: ["portal-sparrow"],
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(403);
    expect(json).toEqual({
      error: "Founder reminder campaigns are disabled in accelerator settings",
    });
    expect(findQuery(db.queries, "accelerator_founder_notification_campaigns", "upsert")).toBeFalsy();
  });

  it("creates Discord update-request campaigns when the founder portal has a published Discord agent", async () => {
    const publishedSnapshot = buildDiscordPublishedSnapshot();
    const db = createSupabaseMock(
      (state) => {
        if (state.table === "tenant_integrations" && state.action === "select") {
          return {
            data: {
              id: "tenant-discord-1",
              tenant_id: "tenant-1",
              provider: "discord",
              is_enabled: true,
              credentials: "encrypted-credentials",
              settings: {
                connectionStatus: "connected",
                operatorUserId: "user-1",
                operatorDiscordUserId: "discord-operator-1",
                operatorDiscordUsername: "operator",
                operatorDiscordDisplayName: "Operator",
                selectedGuildId: "guild-1",
                selectedGuildName: "BFN Guild",
                installStatus: {
                  guildId: "guild-1",
                  guildName: "BFN Guild",
                  ready: true,
                  checkedAt: "2026-05-12T12:00:00.000Z",
                  error: null,
                  channelCount: 1,
                },
              },
              lifecycle_state: "connected",
              readiness_reasons: [],
            },
            error: null,
          };
        }

        if (state.table === "engagements" && state.action === "select") {
          const byEngagementId = state.filters.some((filter) => (
            filter.op === "eq"
            && filter.column === "id"
            && filter.value === "portal-sparrow"
          ));

          if (byEngagementId) {
            return {
              data: {
                id: "portal-sparrow",
                portal_template_version_id: "template-version-1",
                portal_state: publishedSnapshot,
              },
              error: null,
            };
          }

          return {
            data: [{
              id: "portal-sparrow",
              slug: "sparrow-labs",
              share_token: "share-sparrow",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            }],
            error: null,
          };
        }

        if (state.table === "background_jobs" && state.action === "insert") {
          const values = state.values as { scheduled_for?: string };
          return {
            data: {
              id: "job-discord-1",
              scheduled_for: values.scheduled_for,
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
          return {
            data: buildCampaignTemplateRow(state.values),
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-discord-1", error: null }),
    );

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator UofT",
          slug: "bfn-uoft",
          hostname: "bfn-uoft.coarray.com",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([]);

    const { POST } = await import("@/app/api/accelerator/founder-campaigns/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/founder-campaigns", {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        purpose: "update_request",
        audience: "specific_portals",
        deliveryChannel: "discord",
        targetPortalIds: ["portal-sparrow"],
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.campaign).toMatchObject({
      purpose: "update_request",
      audience: "specific_portals",
      status: "sent",
      deliveryChannel: "discord",
      targetPortalIds: ["portal-sparrow"],
    });
    expect(json.targets).toEqual([
      expect.objectContaining({
        portalId: "portal-sparrow",
        discordUserId: "discord-user-sparrow",
        discordChannelId: "channel-1",
        discordGuildId: "guild-1",
        discordDeliverable: true,
        discordValidationReason: null,
      }),
    ]);
    expect(json.eventTypes).toEqual([
      "founder_notification_campaign_created",
      "founder_notification_campaign_sent",
      "founder_bulk_update_requested",
    ]);
    expect(json.deliverySummary).toMatchObject({
      deliveryCount: 1,
      queuedDeliveries: 1,
      skippedDeliveries: 0,
      jobId: "job-discord-1",
    });

    const deliveryInsert = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "insert",
    );
    const rows = deliveryInsert?.values as Array<Record<string, unknown>>;

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      portal_id: "portal-sparrow",
      channel: "discord",
      status: "pending",
      founder_email: "sara@sparrowlabs.example.com",
    });
    expect(rows[0]?.metadata_json).toMatchObject({
      deliveryMode: "discord_agent",
      discordUserId: "discord-user-sparrow",
      discordChannelId: "channel-1",
      discordGuildId: "guild-1",
    });
  });

  it("persists questionnaire-linked portal requests and deep-links them into the founder portal request flow", async () => {
    const db = createSupabaseMock(
      (state) => {
        if (state.table === "engagements" && state.action === "select") {
          return {
            data: [{
              id: "portal-sparrow",
              slug: "sparrow-labs",
              share_token: "share-sparrow",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            }],
            error: null,
          };
        }

        if (state.table === "background_jobs" && state.action === "insert") {
          const values = state.values as { scheduled_for?: string };
          return {
            data: {
              id: "job-questionnaire-1",
              scheduled_for: values.scheduled_for,
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
          return {
            data: buildCampaignTemplateRow(state.values),
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-questionnaire-1", error: null }),
    );

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator UofT",
          slug: "bfn-uoft",
          hostname: "bfn-uoft.coarray.com",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([]);

    const { POST } = await import("@/app/api/accelerator/founder-campaigns/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/founder-campaigns", {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        purpose: "update_request",
        templateKey: "questionnaire:weekly-pulse-all-cohorts",
        audience: "specific_portals",
        deliveryChannel: "portal",
        targetPortalIds: ["portal-sparrow"],
        questionnaire: {
          id: "questionnaire-1",
          title: "Founder questionnaire",
          description: "Share the latest update.",
          questions: [
            {
              id: "traction_update",
              label: "What changed in traction?",
              helpText: "Short answer",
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
        questionnaireTemplateId: "template-questionnaire-1",
        questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.campaign).toMatchObject({
      purpose: "update_request",
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
    });

    const deliveryInsert = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "insert",
    );
    const rows = deliveryInsert?.values as Array<Record<string, unknown>>;

    expect(rows).toHaveLength(1);
    expect(rows[0]?.channel).toBe("portal");
    expect(String(rows[0]?.action_url)).toContain("panel=requests");
    expect(String(rows[0]?.action_url)).toContain("requestCampaignId=");
    expect(rows[0]?.metadata_json).toMatchObject({
      deliveryMode: "portal_request",
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
    });

    const campaignUpsert = findQuery(
      db.queries,
      "accelerator_founder_notification_campaigns",
      "upsert",
    );

    expect(campaignUpsert?.values).toMatchObject({
      metadata_json: expect.objectContaining({
        questionnaireTemplateId: "template-questionnaire-1",
        questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
        source: "questionnaire_automation",
      }),
    });
  });

  it("allows questionnaire-linked automations to notify founders by email while keeping the portal request deep link", async () => {
    const db = createSupabaseMock(
      (state) => {
        if (state.table === "engagements" && state.action === "select") {
          return {
            data: [{
              id: "portal-sparrow",
              slug: "sparrow-labs",
              share_token: "share-sparrow",
              share_token_expires_at: null,
              share_token_revoked_at: null,
            }],
            error: null,
          };
        }

        if (state.table === "background_jobs" && state.action === "insert") {
          const values = state.values as { scheduled_for?: string };
          return {
            data: {
              id: "job-questionnaire-email-1",
              scheduled_for: values.scheduled_for,
            },
            error: null,
          };
        }

        if (state.table === "accelerator_founder_campaign_templates" && state.action === "upsert") {
          return {
            data: buildCampaignTemplateRow(state.values),
            error: null,
          };
        }

        return { data: null, error: null };
      },
      () => ({ data: "evt-questionnaire-email-1", error: null }),
    );

    getDemoAdminClientMock.mockReturnValue(db);
    requireAcceleratorCampaignRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        tenant: {
          id: "tenant-1",
          name: "BFN Incubator UofT",
          slug: "bfn-uoft",
          hostname: "bfn-uoft.coarray.com",
        },
        tenantRole: "owner",
        user: {
          id: "user-1",
        },
      },
    });
    loadTenantPortfolioIndexMock.mockResolvedValue(buildMultiFounderTenantIndexFixture());
    loadPersistedStaleProfileSignalsMock.mockResolvedValue([]);

    const { POST } = await import("@/app/api/accelerator/founder-campaigns/route");
    const response = await POST(new NextRequest("http://localhost/api/accelerator/founder-campaigns", {
      method: "POST",
      body: JSON.stringify({
        action: "send",
        purpose: "update_request",
        templateKey: "questionnaire:weekly-pulse-all-cohorts",
        audience: "specific_portals",
        deliveryChannel: "email",
        targetPortalIds: ["portal-sparrow"],
        questionnaire: {
          id: "questionnaire-1",
          title: "Founder questionnaire",
          description: "Share the latest update.",
          questions: [
            {
              id: "traction_update",
              label: "What changed in traction?",
              helpText: "Short answer",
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
        questionnaireTemplateId: "template-questionnaire-1",
        questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
      }),
    }));
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.campaign).toMatchObject({
      purpose: "update_request",
      deliveryChannel: "email",
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
    });

    const deliveryInsert = findQuery(
      db.queries,
      "accelerator_founder_campaign_deliveries",
      "insert",
    );
    const rows = deliveryInsert?.values as Array<Record<string, unknown>>;

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      channel: "email",
      founder_email: "sara@sparrowlabs.example.com",
      status: "pending",
    });
    expect(String(rows[0]?.action_url)).toContain("panel=requests");
    expect(String(rows[0]?.action_url)).toContain("requestCampaignId=");
    expect(rows[0]?.metadata_json).toMatchObject({
      deliveryMode: "email",
      questionnaire: expect.objectContaining({
        id: "questionnaire-1",
      }),
    });

    const campaignUpsert = findQuery(
      db.queries,
      "accelerator_founder_notification_campaigns",
      "upsert",
    );

    expect(campaignUpsert?.values).toMatchObject({
      metadata_json: expect.objectContaining({
        questionnaireTemplateId: "template-questionnaire-1",
        questionnaireTemplateSlug: "weekly-pulse-all-cohorts",
        source: "questionnaire_automation",
        deliveryChannel: "email",
      }),
    });
  });
});
