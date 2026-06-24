import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DiscordAgentOperationsPanel } from "@/components/dashboard/accelerator/discord-agent/OperationsPanel";
import { DiscordAgentSettingsPanel } from "@/components/dashboard/accelerator/discord-agent/SettingsPanel";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import {
  buildFounderDiscordAgentInspectorSummary,
  loadDiscordAgentOperatorInspector,
  type DiscordAgentOperatorSummary,
} from "@/lib/accelerator/discord-agent/inspector";
import type { PortfolioEnrichmentProposal } from "@/lib/accelerator/portfolio";
import { createSupabaseMock } from "../helpers/supabase";

function buildDiscordProposal(overrides?: Partial<PortfolioEnrichmentProposal>): PortfolioEnrichmentProposal {
  return {
    id: overrides?.id ?? "proposal-1",
    portalId: overrides?.portalId ?? "portal-1",
    widgetIds: overrides?.widgetIds ?? ["program_goals"],
    sourceSubmissionId: overrides?.sourceSubmissionId ?? "submission-1",
    summary: overrides?.summary ?? "Discord founder update proposal ready for review.",
    inputKind: overrides?.inputKind ?? "update",
    activitySummary: overrides?.activitySummary ?? "Founder replied in Discord with a new update.",
    changes: overrides?.changes ?? [{
      draftKey: "programGoals",
      canonicalPath: "program.goals",
      widgetId: "program_goals",
      previousValue: null,
      proposedValue: "Close more paid pilots",
    }],
    status: overrides?.status ?? "proposed",
    metadata: overrides?.metadata ?? {
      source: "discord_agent_campaign_reply",
      requestPurpose: "update_request",
      campaignId: "campaign-1",
    },
    createdAt: overrides?.createdAt ?? "2026-05-03T14:00:00.000Z",
    confirmedAt: overrides?.confirmedAt ?? null,
  };
}

describe("discord agent inspector", () => {
  it("summarizes founder-side draft/live Discord state with pending review", () => {
    const draftConfig = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-draft",
      channelIds: ["channel-a"],
    };
    const publishedConfig = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-live",
      channelIds: ["channel-1"],
      capabilities: {
        ...buildDefaultAcceleratorDiscordAgentConfig().capabilities,
        networkingSearch: true,
        startupHelp: true,
        updateRequestHandling: true,
      },
    };
    const proposal = buildDiscordProposal();

    const summary = buildFounderDiscordAgentInspectorSummary({
      draftConfig,
      publishedConfig,
      dirty: true,
      persistenceScope: "local_browser",
      requestInbox: [{
        id: "request-1",
        campaignId: "campaign-1",
        questionnaireId: null,
        purpose: "update_request",
        title: "Share your latest startup update",
        description: "Reply in Discord with traction and asks.",
        status: "review_needed",
        createdAt: "2026-05-03T13:00:00.000Z",
        dueAt: null,
        targetWidgetId: "program_goals",
        suggestedKind: "update",
        suggestedVisibilityScope: "publishable_to_portal",
        requestEventType: "founder_bulk_update_requested",
        rationale: null,
        submissionId: "submission-1",
        proposalId: "proposal-1",
        questionnaire: null,
        latestQuestionnaireDraft: null,
        latestQuestionnaireResponse: null,
      }],
      pendingProposal: proposal,
      changeTimeline: [],
    });

    expect(summary.status).toBe("draft");
    expect(summary.statusLabel).toBe("Draft");
    expect(summary.pendingReviewCount).toBe(1);
    expect(summary.liveCapabilities).toEqual(expect.arrayContaining([
      "directory search",
      "startup help",
      "update requests",
    ]));
    expect(summary.items[0]).toMatchObject({
      title: "Discord update draft ready for review",
      statusLabel: "Draft ready",
    });
  });

  it("loads operator-side Discord observability from real portal, delivery, event, and proposal sources", async () => {
    const liveConfig = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: "guild-1",
      channelIds: ["channel-1"],
      linkedDiscordUserId: "discord-user-1",
      commandRegistration: {
        ...buildDefaultAcceleratorDiscordAgentConfig().commandRegistration,
        status: "registered",
        guildId: "guild-1",
        registeredAt: "2026-05-03T13:30:00.000Z",
      },
      liveReadiness: {
        ...buildDefaultAcceleratorDiscordAgentConfig().liveReadiness,
        operatorConnectionReady: true,
        founderLinkReady: true,
        botCredentialsReady: true,
        commandRegistrationReady: true,
        liveReady: true,
      },
    };
    const needsAttentionConfig = {
      ...buildDefaultAcceleratorDiscordAgentConfig(),
      enabled: true,
      guildId: null,
      channelIds: [],
    };
    const proposed = buildDiscordProposal({
      id: "proposal-pending",
      portalId: "portal-live",
      status: "proposed",
    });
    const confirmed = buildDiscordProposal({
      id: "proposal-confirmed",
      portalId: "portal-live",
      status: "confirmed",
      confirmedAt: "2026-05-03T15:10:00.000Z",
      summary: "Discord-origin update approved.",
    });

    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "portal-live",
              slug: "atlas-health",
              name: "Atlas Health",
              portal_state: {
                discordAgentConfig: liveConfig,
              },
            },
            {
              id: "portal-needs-attention",
              slug: "sparrow-labs",
              name: "Sparrow Labs",
              portal_state: {
                discordAgentConfig: needsAttentionConfig,
              },
            },
          ],
        };
      }

      if (state.table === "accelerator_founder_campaign_deliveries" && state.action === "select") {
        return {
          data: [
            {
              id: "delivery-1",
              portal_id: "portal-live",
              campaign_id: "campaign-1",
              campaign_purpose: "update_request",
              founder_name: "Jordan Lee",
              startup_name: "Atlas Health",
              portal_slug: "atlas-health",
              subject: "Need your latest update",
              status: "sent",
              scheduled_for: "2026-05-03T12:00:00.000Z",
              sent_at: "2026-05-03T12:05:00.000Z",
              processed_at: "2026-05-03T12:05:00.000Z",
              error_message: null,
            },
            {
              id: "delivery-2",
              portal_id: "portal-needs-attention",
              campaign_id: "campaign-2",
              campaign_purpose: "context_refresh",
              founder_name: "Sara Pope",
              startup_name: "Sparrow Labs",
              portal_slug: "sparrow-labs",
              subject: "Need a refresh",
              status: "failed",
              scheduled_for: "2026-05-03T11:00:00.000Z",
              sent_at: null,
              processed_at: "2026-05-03T11:10:00.000Z",
              error_message: "Discord channel no longer matches the published setup.",
            },
          ],
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [
            {
              id: "evt-1",
              engagement_id: "portal-live",
              event_type: "discord_agent_answered",
              created_at: "2026-05-03T15:20:00.000Z",
              payload: {
                summary: "Answered a Discord directory search request.",
                scope: "general_directory_question",
              },
            },
            {
              id: "evt-2",
              engagement_id: "portal-needs-attention",
              event_type: "discord_agent_answer_blocked",
              created_at: "2026-05-03T15:18:00.000Z",
              payload: {
                summary: "Blocked a Discord founder-summary request for identity reasons.",
                attentionCategory: "identity",
              },
            },
            {
              id: "evt-3",
              engagement_id: "portal-live",
              event_type: "discord_agent_campaign_reply_clarification_requested",
              created_at: "2026-05-03T15:15:00.000Z",
              payload: {
                summary: "Asked Atlas Health for a clearer Discord founder update.",
                attentionCategory: "parse",
              },
            },
          ],
        };
      }

      return { data: [] };
    });

    const summary = await loadDiscordAgentOperatorInspector({
      db: db as never,
      tenantId: "tenant-1",
      founderDetails: [
        {
          portalId: "portal-live",
          portalSlug: "atlas-health",
          startupName: "Atlas Health",
          founderName: "Jordan Lee",
          proposals: [proposed, confirmed],
        },
        {
          portalId: "portal-needs-attention",
          portalSlug: "sparrow-labs",
          startupName: "Sparrow Labs",
          founderName: "Sara Pope",
          proposals: [],
        },
      ],
    });

    expect(summary.livePortalCount).toBe(1);
    expect(summary.needsAttentionCount).toBe(1);
    expect(summary.failedDeliveryCount).toBe(1);
    expect(summary.identityAttentionCount).toBe(1);
    expect(summary.clarificationCount).toBe(1);
    expect(summary.pendingReviewCount).toBe(1);
    expect(summary.pendingReviews[0]).toMatchObject({
      proposalId: "proposal-pending",
      startupName: "Atlas Health",
    });
    expect(summary.recentActivity[0]).toMatchObject({
      title: "Discord answer sent",
    });
  });

  it("renders campaign and settings inspector panels from the operator summary", () => {
    const summary: DiscordAgentOperatorSummary = {
      livePortalCount: 2,
      needsAttentionCount: 1,
      notConnectedCount: 3,
      pendingReviewCount: 1,
      failedDeliveryCount: 1,
      identityAttentionCount: 1,
      clarificationCount: 1,
      connections: [{
        portalId: "portal-1",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
        founderName: "Jordan Lee",
        status: "live",
        statusLabel: "Live",
        statusTone: "success",
        guildId: "guild-1",
        channelCount: 1,
        liveCapabilities: ["directory search", "update requests"],
        updateRequestEnabled: true,
        founderLinked: true,
        linkedDiscordUserId: "discord-user-1",
        liveReady: true,
        commandRegistrationStatus: "registered",
      }],
      pendingReviews: [{
        proposalId: "proposal-1",
        portalId: "portal-1",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
        founderName: "Jordan Lee",
        createdAt: "2026-05-03T14:00:00.000Z",
        summary: "Discord founder update proposal ready for review.",
        widgetLabels: ["Program goals"],
        requestPurpose: "update_request",
        campaignId: "campaign-1",
      }],
      recentActivity: [{
        id: "activity-1",
        at: "2026-05-03T15:00:00.000Z",
        title: "Discord answer sent",
        summary: "Answered a Discord directory search request.",
        tone: "success",
        portalId: "portal-1",
        portalSlug: "atlas-health",
        startupName: "Atlas Health",
        founderName: "Jordan Lee",
        eventType: "discord_agent_answered",
      }],
    };

    const operationsHtml = renderToStaticMarkup(createElement(DiscordAgentOperationsPanel, {
      summary,
    }));
    const settingsHtml = renderToStaticMarkup(createElement(DiscordAgentSettingsPanel, {
      summary,
    }));

    expect(operationsHtml).toContain("Discord operations");
    expect(operationsHtml).toContain("Pending Discord review");
    expect(operationsHtml).toContain("Recent bot behavior");
    expect(settingsHtml).toContain("Discord");
    expect(settingsHtml).toContain("View connection roster");
    expect(settingsHtml).toContain("Pending proposals");
  });
});
