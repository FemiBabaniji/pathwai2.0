import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import { createSupabaseMock, findRpcCall } from "../helpers/supabase";

const getDemoAdminClientMock = vi.fn();
const loadPublishedPortalRuntimeByEngagementIdMock = vi.fn();
const resolveSourcePolicyMock = vi.fn();
const queueSuggestedBlockMock = vi.fn();
const approveQueueItemMock = vi.fn();
const fetchMock = vi.fn();
const answerDiscordNetworkingQuestionMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/portal/load-published-portal-runtime", () => ({
  loadPublishedPortalRuntimeByEngagementId: loadPublishedPortalRuntimeByEngagementIdMock,
}));

vi.mock("@/lib/source-policy/runtime", () => ({
  resolveSourcePolicy: resolveSourcePolicyMock,
}));

vi.mock("@/lib/engagement/ingestion", () => ({
  queueSuggestedBlock: queueSuggestedBlockMock,
  approveQueueItem: approveQueueItemMock,
}));

vi.mock("@/lib/accelerator/discord-agent/search", () => ({
  answerDiscordNetworkingQuestion: answerDiscordNetworkingQuestionMock,
}));

function buildDiscordMessagePayload(overrides?: Partial<{
  guildId: string;
  channelId: string;
  content: string;
  authorId: string;
  username: string;
  messageReference: {
    message_id?: string;
    channel_id?: string;
    guild_id?: string;
  } | null;
}>) {
  return {
    t: "MESSAGE_CREATE" as const,
    d: {
      id: "message-1",
      channel_id: overrides?.channelId ?? "channel-1",
      guild_id: overrides?.guildId ?? "guild-1",
      author: {
        id: overrides?.authorId ?? "user-1",
        username: overrides?.username ?? "jordan",
      },
      content: overrides?.content ?? "Can you summarize this update?",
      timestamp: "2026-05-03T14:00:00.000Z",
      tts: false,
      mention_everyone: false,
      mentions: [],
      ...(overrides?.messageReference
        ? {
            message_reference: overrides.messageReference,
          }
        : {}),
    },
  };
}

function buildPublishedAcceleratorSnapshot(discordOverrides?: Partial<ReturnType<typeof buildDefaultAcceleratorDiscordAgentConfig>>) {
  return {
    vertical: "accelerator" as const,
    publishedAt: "2026-05-03T14:00:00.000Z",
    template: {
      id: "template-1",
      versionId: "template-version-1",
      slug: "startup_portfolio" as const,
      ref: "startup_portfolio",
      name: "Startup Portfolio",
      version: 1,
      sections: [],
      theme: {},
      widgetFamily: {},
      labels: {},
    },
    acceleratorDataPack: {
      founder: {
        name: "Jordan Lee",
        role: "CEO",
        email: "jordan@example.com",
        phone: null,
        bio: "Former hospital operator building workflow software.",
        location: "Toronto",
        link: "https://linkedin.com/in/jordan-lee",
        imageUrl: null,
      },
      startup: {
        name: "Atlas Health",
        companyName: null,
        oneLiner: "AI workflow software for outpatient clinic operations.",
        overview: "Atlas Health helps clinics reduce admin overhead and improve follow-through.",
        problem: "Clinics still lose time to fragmented patient operations.",
        solution: "Unified workflow automation for front-desk and care follow-up teams.",
        market: "Healthtech",
        stage: "Pre-seed",
        location: "Toronto",
        founded: null,
        teamSize: "4",
        website: "https://atlashealth.example.com",
        demoUrl: null,
        logoUrl: null,
        vision: "Make clinic operations feel coordinated by default.",
        businessModel: "B2B SaaS",
        industries: ["Healthtech"],
        socialHandles: [],
        incorporated: null,
        externalFunding: null,
      },
      pitch: {
        summary: "Atlas Health is selling workflow software to clinics.",
        ask: "Warm intros to pilot-friendly clinic operators.",
        deckSummary: null,
      },
      traction: {
        summary: "Three clinic pilots are active.",
        revenueStatus: null,
        metrics: [
          {
            label: "Clinic pilots",
            value: "3",
            context: "active",
          },
        ],
      },
      program: {
        cohort: "Spring 2026",
        goals: ["Convert two pilots to paid deployments."],
        milestones: [],
        challenges: "Prove pilot-to-paid conversion with a tighter onboarding motion.",
        successDefinition: null,
        expectations: null,
      },
      networking: {
        openTo: ["Clinic operator intros"],
        supportAreas: ["Go-to-market"],
        supportQuestions: ["How should we tighten our pilot-to-paid motion?"],
        biggestHurdle: "Pilot conversion",
        mentorExpertise: ["Healthcare sales"],
        learningPreference: null,
        resourceGaps: null,
        strengths: ["Clinical workflow insight"],
        growthAreas: ["Enterprise sales"],
        expertiseOffered: [],
        peerTopics: [],
        giveHelpStyle: null,
        qualitiesSought: [],
        qualitiesContext: null,
        workingStyle: null,
        personalDevelopmentGoals: [],
        feedbackApproach: null,
        currentTools: [],
      },
      team: {
        founders: [],
        members: [],
        advisors: [],
      },
      documents: {
        deck: null,
        resources: [],
      },
      fleet: {
        id: null,
        slug: null,
        name: null,
        cohort: "Spring 2026",
        program: null,
      },
      branding: {
        tenantName: "BFN",
        accentColor: null,
        logoUrl: null,
      },
    },
    acceleratorPresentation: {},
    discordAgentConfig: {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-1",
      channelIds: ["channel-1"],
      ...discordOverrides,
    },
  };
}

function buildTenantDiscordConnectionRow() {
  return {
    id: "tenant-discord-1",
    tenant_id: "tenant-1",
    provider: "discord",
    is_enabled: true,
    credentials: "encrypted",
    settings: {
      connectionStatus: "connected",
      operatorUserId: "operator-1",
      operatorDiscordUserId: "discord-operator-1",
      operatorDiscordUsername: "femi4978",
      operatorDiscordDisplayName: "femi4978",
      operatorDiscordAvatarUrl: null,
      operatorConnectedAt: "2026-05-03T13:00:00.000Z",
      selectedGuildId: "guild-1",
      selectedGuildName: "BFN Founder Agent Test",
      installStatus: {
        guildId: "guild-1",
        guildName: "BFN Founder Agent Test",
        ready: true,
        checkedAt: "2026-05-03T13:05:00.000Z",
        error: null,
        channelCount: 1,
      },
    },
    lifecycle_state: "installed",
    readiness_reasons: [],
  };
}

function resolveTenantDiscordConnectionQuery(state: {
  table?: string;
  action?: string;
  filters?: Array<{ op?: string; column?: string; value?: unknown }>;
}) {
  if (state.table === "tenant_integrations" && state.action === "select") {
    const usesInFilter = (state.filters ?? []).some((filter) => filter.op === "in");
    return {
      data: usesInFilter
        ? [buildTenantDiscordConnectionRow()]
        : buildTenantDiscordConnectionRow(),
    };
  }

  if (state.table === "engagements" && state.action === "select") {
    const usesInFilter = (state.filters ?? []).some((filter) => filter.op === "in" && filter.column === "id");
    if (usesInFilter) {
      return {
        data: [{
          id: "eng-1",
          tenant_id: "tenant-1",
        }],
      };
    }
  }

  return null;
}

describe("discord webhook route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    vi.doUnmock("@/lib/accelerator/founder-portal-session");
    vi.doUnmock("@/lib/accelerator/update-packet/service");
    vi.doUnmock("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission");
    delete process.env.DISCORD_PUBLIC_KEY;
    delete process.env.DISCORD_BOT_ID;
    delete process.env.DISCORD_BOT_TOKEN;
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    vi.stubGlobal("fetch", fetchMock);
    fetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({}),
      text: async () => "",
    });

    resolveSourcePolicyMock.mockReturnValue({
      accepted: true,
      shouldAutoIngest: false,
      summary: "summary",
      suggestedRoom: "research",
      suggestedBlock: { type: "text", content: "summary" },
      policyVersion: "policy-v1",
      explanation: "accepted",
      matchedRules: [],
      publicationScope: "internal",
    });

    queueSuggestedBlockMock.mockResolvedValue({
      success: true,
      item: { id: "queue-1", status: "pending" },
    });

    approveQueueItemMock.mockResolvedValue({ success: true });
    answerDiscordNetworkingQuestionMock.mockResolvedValue({
      kind: "directory_search",
      answer: "I found 1 relevant founder match.",
      resultCount: 1,
      matchedPortalIds: ["portal-beacon"],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    });
  });

  it("resolves the published portal config before queueing a Discord message", async () => {
    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            tenant_id: "tenant-1",
          },
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload()),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(loadPublishedPortalRuntimeByEngagementIdMock).toHaveBeenCalledWith({
      db: supabase,
      engagementId: "eng-1",
    });
    expect(queueSuggestedBlockMock).toHaveBeenCalledWith(supabase, expect.objectContaining({
      engagementId: "eng-1",
      integrationId: "integration-1",
      sourceType: "discord",
    }));
  });

  it("fails safely when the published Discord agent config is disabled", async () => {
    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot({
          enabled: false,
        }),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload()),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
  });

  it("fails safely when the published config is incomplete for the incoming channel", async () => {
    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot({
          channelIds: [],
        }),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload()),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
  });

  it("returns a read-only Discord founder summary reply instead of queueing ingestion", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "bfn give me a quick summary of this founder",
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://discord.com/api/v10/channels/channel-1/messages");
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({
      Authorization: "Bot discord-bot-token",
      "Content-Type": "application/json",
    });
    expect(JSON.parse(String(init.body))).toMatchObject({
      content: expect.stringContaining("Jordan Lee"),
      message_reference: {
        message_id: "message-1",
        fail_if_not_exists: false,
      },
      allowed_mentions: {
        parse: [],
      },
    });
  });

  it("returns an inline read-only response for a supported Discord slash command", async () => {
    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot({
          replyMode: "mention_and_slash",
        }),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify({
        type: 2,
        id: "interaction-1",
        application_id: "app-1",
        guild_id: "guild-1",
        channel_id: "channel-1",
        member: {
          user: {
            id: "user-1",
            username: "jordan",
          },
        },
        data: {
          name: "bfn",
          options: [
            {
              name: "question",
              value: "What should this startup focus on next?",
            },
          ],
        },
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      type: 4,
      data: {
        content: expect.stringContaining("Focus:"),
        allowed_mentions: {
          parse: [],
        },
      },
    });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("opens a native Discord modal for short founder questionnaires", async () => {
    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: {
            id: "delivery-1",
            tenant_id: "tenant-1",
            portal_id: "eng-1",
            campaign_id: "campaign-1",
            campaign_purpose: "update_request",
            channel: "discord",
            notification_key: "founder-campaign:campaign-1:eng-1:discord",
            founder_name: "Jordan Lee",
            startup_name: "Atlas Health",
            portal_slug: "atlas-health",
            target_widget_id: "program_goals",
            rationale: "Profile freshness dropped.",
            action_url: "https://bfn-uoft.coarray.com/portal/atlas-health?panel=requests&requestCampaignId=campaign-1",
            subject: "BFN update request",
            body_text: "Reply here with your latest founder update.",
            provider_message_id: "discord-msg-out-1",
            metadata_json: {
              discordUserId: "user-1",
              discordChannelId: "channel-1",
              discordGuildId: "guild-1",
              questionnaire: {
                id: "questionnaire-1",
                title: "Founder questionnaire",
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
            },
          },
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify({
        type: 3,
        id: "interaction-open-1",
        application_id: "app-1",
        guild_id: "guild-1",
        channel_id: "channel-1",
        message: {
          id: "discord-msg-out-1",
        },
        member: {
          user: {
            id: "user-1",
            username: "jordan",
          },
        },
        data: {
          custom_id: "founder_questionnaire_open:delivery-1",
        },
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      type: 9,
      data: {
        custom_id: "founder_questionnaire_submit:delivery-1",
        title: "Founder questionnaire",
      },
    });
  });

  it("saves modal-submitted questionnaire answers through the shared founder questionnaire dispatcher", async () => {
    const portalContext = {
      portal: {
        id: "eng-1",
        tenant_id: "tenant-1",
        name: "Atlas Health Portal",
        portal_state: buildPublishedAcceleratorSnapshot(),
      },
      claimState: {
        founderClaimed: true,
        claimantParticipantId: "participant-1",
        claimantUserId: "user-1",
        claimantEmail: "jordan@example.com",
      },
      snapshot: buildPublishedAcceleratorSnapshot(),
    };
    const loadAcceleratorPortalContextMock = vi.fn().mockResolvedValue(portalContext);
    const loadFounderPortalActivitySnapshotMock = vi.fn().mockResolvedValue({
      requestInbox: [{
        id: "request-1",
        campaignId: "campaign-1",
        questionnaireId: "questionnaire-1",
      }],
    });
    const dispatchFounderQuestionnaireSubmissionMock = vi.fn().mockResolvedValue({
      response: {
        id: "response-1",
      },
      profile: null,
      portalState: buildPublishedAcceleratorSnapshot(),
      updatedAt: "2026-05-03T15:00:00.000Z",
      eventId: "evt-questionnaire-1",
    });

    vi.doMock("@/lib/accelerator/update-packet/service", async () => {
      const actual = await vi.importActual<typeof import("@/lib/accelerator/update-packet/service")>("@/lib/accelerator/update-packet/service");
      return {
        ...actual,
        loadAcceleratorPortalContext: loadAcceleratorPortalContextMock,
      };
    });
    vi.doMock("@/lib/accelerator/founder-portal-session", async () => {
      const actual = await vi.importActual<typeof import("@/lib/accelerator/founder-portal-session")>("@/lib/accelerator/founder-portal-session");
      return {
        ...actual,
        loadFounderPortalActivitySnapshot: loadFounderPortalActivitySnapshotMock,
      };
    });
    vi.doMock("@/lib/accelerator/portfolio/dispatch-founder-questionnaire-submission", () => ({
      dispatchFounderQuestionnaireSubmission: dispatchFounderQuestionnaireSubmissionMock,
    }));

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: {
            id: "delivery-1",
            tenant_id: "tenant-1",
            portal_id: "eng-1",
            campaign_id: "campaign-1",
            campaign_purpose: "update_request",
            channel: "discord",
            notification_key: "founder-campaign:campaign-1:eng-1:discord",
            founder_name: "Jordan Lee",
            startup_name: "Atlas Health",
            portal_slug: "atlas-health",
            target_widget_id: "program_goals",
            rationale: "Profile freshness dropped.",
            action_url: "https://bfn-uoft.coarray.com/portal/atlas-health?panel=requests&requestCampaignId=campaign-1",
            subject: "BFN update request",
            body_text: "Reply here with your latest founder update.",
            provider_message_id: "discord-msg-out-1",
            metadata_json: {
              discordUserId: "user-1",
              discordChannelId: "channel-1",
              discordGuildId: "guild-1",
              questionnaire: {
                id: "questionnaire-1",
                title: "Founder questionnaire",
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
            },
          },
        };
      }

      return { data: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify({
        type: 5,
        id: "interaction-submit-1",
        application_id: "app-1",
        guild_id: "guild-1",
        channel_id: "channel-1",
        message: {
          id: "discord-msg-out-1",
        },
        member: {
          user: {
            id: "user-1",
            username: "jordan",
          },
        },
        data: {
          custom_id: "founder_questionnaire_submit:delivery-1",
          components: [
            {
              type: 1,
              components: [
                {
                  type: 4,
                  custom_id: "traction_update",
                  value: "We signed three paid pilots.",
                },
              ],
            },
          ],
        },
      }),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      type: 4,
      data: {
        content: expect.stringContaining("saved those questionnaire answers"),
      },
    });
    expect(loadAcceleratorPortalContextMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      portalId: "eng-1",
    }));
    expect(loadFounderPortalActivitySnapshotMock).toHaveBeenCalledWith(expect.objectContaining({
      context: portalContext,
      portalId: "eng-1",
    }));
    expect(dispatchFounderQuestionnaireSubmissionMock).toHaveBeenCalledWith(expect.objectContaining({
      request: expect.objectContaining({
        id: "request-1",
        campaignId: "campaign-1",
      }),
      context: portalContext,
      answers: {
        traction_update: "We signed three paid pilots.",
      },
      submissionChannel: "discord",
    }));
  });

  it("returns a safe fallback for ambiguous self-style Discord questions", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      return {
        data: [{
          id: "integration-1",
          engagement_id: "eng-1",
          auto_ingest: false,
          settings: {
            discordGuildId: "guild-1",
            discordChannelIds: ["channel-1"],
          },
        }],
      };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "bfn what should I focus on next?",
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("self-style questions need a clearer profile reference"),
    });
  });

  it("returns a Discord directory-search reply instead of queueing ingestion", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";
    answerDiscordNetworkingQuestionMock.mockResolvedValue({
      kind: "directory_search",
      answer: "I found 1 relevant founder match for \"search the directory for fundraising founders\":\n1. Bianca Reed — Beacon Care",
      resultCount: 1,
      matchedPortalIds: ["portal-beacon"],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    });

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      return {
        data: [{
          id: "integration-1",
          engagement_id: "eng-1",
          auto_ingest: false,
          settings: {
            discordGuildId: "guild-1",
            discordChannelIds: ["channel-1"],
          },
        }],
      };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "bfn search the directory for fundraising founders",
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(answerDiscordNetworkingQuestionMock).toHaveBeenCalledWith(expect.objectContaining({
      query: "search the directory for fundraising founders",
    }));
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("Bianca Reed"),
    });
  });

  it("returns a controller-backed founder-match reply for intro questions", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";
    answerDiscordNetworkingQuestionMock.mockResolvedValue({
      kind: "founder_match",
      answer: "Best founder matches for Atlas Health right now:\n1. Bianca Reed — Beacon Care",
      resultCount: 1,
      matchedPortalIds: ["portal-beacon"],
      mode: "rules",
      provider: null,
      model: null,
      auditId: null,
    });

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      return {
        data: [{
          id: "integration-1",
          engagement_id: "eng-1",
          auto_ingest: false,
          settings: {
            discordGuildId: "guild-1",
            discordChannelIds: ["channel-1"],
          },
        }],
      };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "bfn who should we meet about fundraising?",
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(answerDiscordNetworkingQuestionMock).toHaveBeenCalledWith(expect.objectContaining({
      query: "who should we meet about fundraising?",
    }));
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("Best founder matches for Atlas Health"),
    });
  });

  it("creates a structured founder-update proposal from a Discord campaign reply", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: {
            id: "delivery-1",
            tenant_id: "tenant-1",
            portal_id: "eng-1",
            campaign_id: "campaign-1",
            campaign_purpose: "update_request",
            channel: "discord",
            notification_key: "founder-campaign:campaign-1:eng-1:discord",
            founder_name: "Jordan Lee",
            startup_name: "Atlas Health",
            portal_slug: "atlas-health",
            target_widget_id: "program_goals",
            rationale: "Profile freshness dropped.",
            subject: "BFN update request",
            body_text: "Reply here with your latest founder update.",
            provider_message_id: "discord-msg-out-1",
            metadata_json: {
              discordUserId: "user-1",
              discordChannelId: "channel-1",
              discordGuildId: "guild-1",
            },
          },
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            client_id: null,
            fleet_id: null,
            name: "Atlas Health Portal",
            phase: "active",
            portal_template_version_id: null,
            portal_state: buildPublishedAcceleratorSnapshot(),
          },
        };
      }

      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [] };
      }

      return { data: null };
    }, (rpcState) => {
      if (rpcState.fn === "accelerator_apply_portal_mutation") {
        return {
          data: {
            eventIds: ["evt-context-1", "evt-proposal-1"],
            jobs: [],
          },
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: [
          "Goal: Close two paid pilots by July",
          "Milestone: One clinic just converted to paid",
          "Who I want to meet: Clinic operators in Canada",
        ].join("\n"),
        messageReference: {
          message_id: "discord-msg-out-1",
          channel_id: "channel-1",
          guild_id: "guild-1",
        },
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();

    const mutation = findRpcCall(supabase.rpcCalls, "accelerator_apply_portal_mutation");
    expect(mutation).toBeTruthy();
    expect(mutation?.args).toMatchObject({
      p_engagement_id: "eng-1",
      p_tenant_id: "tenant-1",
    });
    expect((mutation?.args as { p_events: Array<Record<string, unknown>> }).p_events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventType: "founder_context_submitted",
          payload: expect.objectContaining({
            metadata: expect.objectContaining({
              campaignId: "campaign-1",
              requestPurpose: "update_request",
              discordReply: expect.objectContaining({
                sourceMessageId: "message-1",
                replyToMessageId: "discord-msg-out-1",
                sourceUserId: "user-1",
              }),
            }),
          }),
        }),
        expect.objectContaining({
          eventType: "founder_ai_enrichment_proposed",
          payload: expect.objectContaining({
            changes: expect.arrayContaining([
              expect.objectContaining({
                draftKey: "programGoals",
                proposedValue: "Close two paid pilots by July",
              }),
              expect.objectContaining({
                draftKey: "programMilestones",
                proposedValue: "One clinic just converted to paid",
              }),
              expect.objectContaining({
                draftKey: "openToSelections",
                proposedValue: "Clinic operators in Canada",
              }),
            ]),
            metadata: expect.objectContaining({
              campaignId: "campaign-1",
            }),
          }),
        }),
      ]),
    );
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (rpcCall) => (
      (rpcCall.args as { p_event_type?: string }).p_event_type === "discord_agent_campaign_reply_proposal_created"
    ))).toBeTruthy();

    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("reviewable update"),
      message_reference: {
        message_id: "message-1",
        fail_if_not_exists: false,
      },
    });
  });

  it("saves questionnaire answers directly when a Discord campaign reply matches the structured questionnaire format", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: {
            id: "delivery-1",
            tenant_id: "tenant-1",
            portal_id: "eng-1",
            campaign_id: "campaign-1",
            campaign_purpose: "update_request",
            channel: "discord",
            notification_key: "founder-campaign:campaign-1:eng-1:discord",
            founder_name: "Jordan Lee",
            startup_name: "Atlas Health",
            portal_slug: "atlas-health",
            target_widget_id: "program_goals",
            rationale: "Profile freshness dropped.",
            action_url: "https://bfn-uoft.coarray.com/portal/atlas-health?panel=requests&requestCampaignId=campaign-1",
            subject: "BFN update request",
            body_text: "Reply here with your latest founder update.",
            provider_message_id: "discord-msg-out-1",
            metadata_json: {
              discordUserId: "user-1",
              discordChannelId: "channel-1",
              discordGuildId: "guild-1",
              questionnaire: {
                id: "questionnaire-1",
                title: "Founder questionnaire",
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
                  {
                    id: "asks",
                    label: "Who do you want to meet?",
                    helpText: null,
                    type: "multi_select",
                    required: false,
                    options: [
                      { id: "investors", label: "Investors" },
                      { id: "customers", label: "Customers" },
                    ],
                    saveTarget: {
                      kind: "custom_questionnaire_field",
                      fieldKey: "asks",
                    },
                  },
                ],
              },
            },
          },
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            client_id: null,
            fleet_id: null,
            name: "Atlas Health Portal",
            phase: "active",
            portal_template_version_id: null,
            portal_state: buildPublishedAcceleratorSnapshot(),
          },
        };
      }

      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [] };
      }

      return { data: null };
    }, (rpcState) => {
      if (rpcState.fn === "accelerator_apply_portal_mutation") {
        return {
          data: {
            eventIds: ["evt-questionnaire-1"],
            jobs: [],
          },
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: [
          "What changed in traction?: We signed three paid pilots.",
          "Who do you want to meet?: Customers",
        ].join("\n"),
        messageReference: {
          message_id: "discord-msg-out-1",
          channel_id: "channel-1",
          guild_id: "guild-1",
        },
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });

    const mutation = findRpcCall(supabase.rpcCalls, "accelerator_apply_portal_mutation");
    expect(mutation?.args).toMatchObject({
      p_engagement_id: "eng-1",
      p_tenant_id: "tenant-1",
    });
    expect((mutation?.args as { p_events: Array<Record<string, unknown>> }).p_events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          eventType: "founder_questionnaire_submitted",
          payload: expect.objectContaining({
            campaignId: "campaign-1",
            questionnaireId: "questionnaire-1",
            submissionChannel: "discord",
            answers: expect.objectContaining({
              traction_update: "We signed three paid pilots.",
              asks: ["customers"],
            }),
          }),
        }),
      ]),
    );

    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("saved those questionnaire answers"),
    });
  });

  it("treats questionnaire replies as duplicates when the matching Discord source message already exists in submission event history", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: {
            id: "delivery-1",
            tenant_id: "tenant-1",
            portal_id: "eng-1",
            campaign_id: "campaign-1",
            campaign_purpose: "update_request",
            channel: "discord",
            notification_key: "founder-campaign:campaign-1:eng-1:discord",
            founder_name: "Jordan Lee",
            startup_name: "Atlas Health",
            portal_slug: "atlas-health",
            target_widget_id: "program_goals",
            rationale: "Profile freshness dropped.",
            action_url: "https://bfn-uoft.coarray.com/portal/atlas-health?panel=requests&requestCampaignId=campaign-1",
            subject: "BFN update request",
            body_text: "Reply here with your latest founder update.",
            provider_message_id: "discord-msg-out-1",
            metadata_json: {
              discordUserId: "user-1",
              discordChannelId: "channel-1",
              discordGuildId: "guild-1",
              questionnaire: {
                id: "questionnaire-1",
                title: "Founder questionnaire",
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
            },
          },
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            client_id: null,
            fleet_id: null,
            name: "Atlas Health Portal",
            phase: "active",
            portal_template_version_id: null,
            portal_state: buildPublishedAcceleratorSnapshot({
              enabled: true,
            }),
          },
        };
      }

      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [] };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "evt-questionnaire-duplicate",
              event_type: "founder_questionnaire_submitted",
              created_at: "2026-05-03T15:30:00.000Z",
              payload: {
                responseId: "response-existing",
                campaignId: "campaign-1",
                questionnaireId: "questionnaire-1",
                metadata: {
                  discordReply: {
                    sourceMessageId: "message-1",
                  },
                },
              },
            },
          ],
        };
      }

      return { data: null };
    }, (rpcState) => {
      if (rpcState.fn === "accelerator_apply_portal_mutation") {
        return {
          data: {
            eventIds: [],
            jobs: [],
          },
        };
      }

      return { data: null, error: null };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "What changed in traction?: We signed three paid pilots.",
        messageReference: {
          message_id: "discord-msg-out-1",
          channel_id: "channel-1",
          guild_id: "guild-1",
        },
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(findRpcCall(supabase.rpcCalls, "accelerator_apply_portal_mutation")).toBeFalsy();
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("already captured"),
    });
  }, 10000);

  it("asks for clarification instead of storing a vague Discord campaign reply", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      if (state.table === "engagement_integrations" && state.action === "select") {
        return {
          data: [{
            id: "integration-1",
            engagement_id: "eng-1",
            auto_ingest: false,
            settings: {
              discordGuildId: "guild-1",
              discordChannelIds: ["channel-1"],
            },
          }],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: {
            id: "delivery-1",
            tenant_id: "tenant-1",
            portal_id: "eng-1",
            campaign_id: "campaign-1",
            campaign_purpose: "update_request",
            channel: "discord",
            notification_key: "founder-campaign:campaign-1:eng-1:discord",
            founder_name: "Jordan Lee",
            startup_name: "Atlas Health",
            portal_slug: "atlas-health",
            target_widget_id: "program_goals",
            rationale: "Profile freshness dropped.",
            subject: "BFN update request",
            body_text: "Reply here with your latest founder update.",
            provider_message_id: "discord-msg-out-1",
            metadata_json: {
              discordUserId: "user-1",
              discordChannelId: "channel-1",
              discordGuildId: "guild-1",
            },
          },
        };
      }

      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            client_id: null,
            fleet_id: null,
            name: "Atlas Health Portal",
            phase: "active",
            portal_template_version_id: null,
            portal_state: buildPublishedAcceleratorSnapshot(),
          },
        };
      }

      if (state.table === "engagement_participants" && state.action === "select") {
        return { data: [] };
      }

      return { data: null };
    }, () => ({ data: null, error: null }));

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot(),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "thanks!",
        messageReference: {
          message_id: "discord-msg-out-1",
          channel_id: "channel-1",
          guild_id: "guild-1",
        },
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(findRpcCall(supabase.rpcCalls, "accelerator_apply_portal_mutation")).toBeFalsy();
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (rpcCall) => (
      (rpcCall.args as { p_event_type?: string }).p_event_type === "discord_agent_campaign_reply_clarification_requested"
    ))).toBeTruthy();
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("need a little more detail"),
    });
  });

  it("blocks private contact-detail requests in Discord replies", async () => {
    process.env.DISCORD_BOT_TOKEN = "discord-bot-token";

    const supabase = createSupabaseMock((state) => {
      const tenantConnection = resolveTenantDiscordConnectionQuery(state);
      if (tenantConnection) return tenantConnection;

      return {
        data: [{
          id: "integration-1",
          engagement_id: "eng-1",
          auto_ingest: false,
          settings: {
            discordGuildId: "guild-1",
            discordChannelIds: ["channel-1"],
          },
        }],
      };
    });

    getDemoAdminClientMock.mockReturnValue(supabase);
    loadPublishedPortalRuntimeByEngagementIdMock.mockResolvedValue({
      data: {
        publishedSnapshot: buildPublishedAcceleratorSnapshot({
          identityResolution: {
            ...buildDefaultAcceleratorDiscordAgentConfig().identityResolution,
            allowFounderNameMatch: true,
          },
        }),
      },
      error: null,
    });

    const { POST } = await import("@/app/api/webhooks/discord/route");
    const response = await POST(new NextRequest("http://localhost/api/webhooks/discord", {
      method: "POST",
      body: JSON.stringify(buildDiscordMessagePayload({
        content: "bfn what's Jordan Lee's email?",
      })),
    }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true });
    expect(queueSuggestedBlockMock).not.toHaveBeenCalled();
    expect(findRpcCall(supabase.rpcCalls, "insert_engagement_event", (rpcCall) => (
      (rpcCall.args as { p_event_type?: string }).p_event_type === "discord_agent_answer_blocked"
    ))).toBeTruthy();
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      content: expect.stringContaining("can't share private contact or scheduling details"),
    });
  });
});
