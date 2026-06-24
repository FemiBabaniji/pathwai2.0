import { describe, expect, it } from "vitest";
import {
  buildAutomationLastTriggeredAtByDedupeKey,
  dispatchOperatorAutomationRequests,
  filterAutomationRequestsForRollout,
  loadPersistedOperatorAutomationRequests,
  updateOperatorAutomationRequestStatus,
} from "@/lib/accelerator/rollout-experiments";
import type {
  OperatorAutomationEvaluationRequest,
  OperatorAutomationRequest,
  TenantRolloutEvaluation,
} from "@/lib/accelerator/rollout-experiments";
import type { TenantPortfolioIndex } from "@/lib/accelerator/tenant-controller";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

const index: TenantPortfolioIndex = {
  tenant: {
    id: "tenant-1",
    slug: "tenant-one",
    name: "Tenant One",
    hostname: null,
  },
  generatedAt: "2026-04-30T12:00:00.000Z",
  source: "controller_projection",
  recordCount: 1,
  records: [
    {
      tenantId: "tenant-1",
      portalId: "portal-1",
      portalSlug: "alpha",
      packetId: null,
      founderClaimed: true,
      founderName: "Ari",
      founderEmail: "ari@example.com",
      startupName: "Alpha Health",
      founderRole: null,
      founderLocation: "Toronto",
      founderBio: null,
      headline: "Alpha headline",
      revenueStatus: null,
      industries: [],
      cohort: null,
      goals: [],
      openTo: [],
      supportAreas: [],
      supportQuestions: [],
      mentorExpertise: [],
      expertiseOffered: [],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      qualitiesSought: [],
      currentTools: [],
      links: [],
      stage: null,
      status: "published",
      updatedAt: "2026-04-28T12:00:00.000Z",
      publishedAt: "2026-04-28T12:00:00.000Z",
      lastActivityAt: "2026-04-28T12:00:00.000Z",
      readinessScore: 52,
      readinessLabel: "Developing",
    },
  ],
};

function buildRolloutEvaluation(): TenantRolloutEvaluation {
  return {
    tenantId: "tenant-1",
    rolloutState: "enabled",
    features: {
      founder_context_agent: {
        key: "founder_context_agent",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
      founder_ai_search: {
        key: "founder_ai_search",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
      founder_intro_recommendations: {
        key: "founder_intro_recommendations",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
      mentor_matching: {
        key: "mentor_matching",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
      operator_recommendation_panel: {
        key: "operator_recommendation_panel",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
      proposal_review_v2: {
        key: "proposal_review_v2",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
      network_health_dashboard: {
        key: "network_health_dashboard",
        enabled: true,
        rolloutState: "enabled",
        source: "default",
        reason: "enabled",
      },
    },
    experimentControls: [],
    updatedAt: "2026-04-30T12:00:00.000Z",
  };
}

describe("accelerator rollout runtime", () => {
  it("returns an empty automation request list when the rollout request table is missing locally", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_rollout_automation_requests" && state.action === "select") {
        return {
          data: null,
          error: {
            message: "Could not find the table 'public.accelerator_rollout_automation_requests' in the schema cache",
          },
        };
      }

      return { data: null, error: null };
    });

    const requests = await loadPersistedOperatorAutomationRequests({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(requests).toEqual([]);
    expect(findQuery(db.queries, "accelerator_rollout_automation_requests", "select")).toBeTruthy();
  });

  it("loads persisted automation requests with extended lifecycle statuses", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_rollout_automation_requests" && state.action === "select") {
        return {
          data: [
            {
              id: "request-acknowledged",
              tenant_id: "tenant-1",
              rule_id: "rule-acknowledged",
              trigger: "onboarding_step_incomplete",
              action: "create_operator_task",
              audience: "operator",
              portal_id: null,
              target_widget_id: null,
              summary: "Workspace onboarding is still incomplete.",
              rationale: "Operator onboarding follow-up is still open.",
              dedupe_key: "rule-acknowledged:tenant:tenant-1",
              experiment_key: null,
              status: "acknowledged",
              campaign_id: null,
              trigger_count: 1,
              last_triggered_at: "2026-04-30T12:00:00.000Z",
              metadata_json: {},
              created_at: "2026-04-30T12:00:00.000Z",
              updated_at: "2026-04-30T12:00:00.000Z",
            },
            {
              id: "request-completed",
              tenant_id: "tenant-1",
              rule_id: "rule-completed",
              trigger: "proposal_pending_too_long",
              action: "create_operator_task",
              audience: "operator",
              portal_id: "portal-1",
              target_widget_id: null,
              summary: "Proposal follow-up completed.",
              rationale: "Operator handled the proposal follow-up.",
              dedupe_key: "rule-completed:portal:portal-1",
              experiment_key: null,
              status: "completed",
              campaign_id: null,
              trigger_count: 1,
              last_triggered_at: "2026-04-30T11:00:00.000Z",
              metadata_json: {},
              created_at: "2026-04-30T11:00:00.000Z",
              updated_at: "2026-04-30T11:30:00.000Z",
            },
            {
              id: "request-dismissed",
              tenant_id: "tenant-1",
              rule_id: "rule-dismissed",
              trigger: "profile_became_stale",
              action: "request_context_update",
              audience: "founder",
              portal_id: "portal-1",
              target_widget_id: "latest_activity",
              summary: "Stale profile follow-up dismissed.",
              rationale: "No founder outreach is needed.",
              dedupe_key: "rule-dismissed:portal:portal-1",
              experiment_key: "stale_profile_nudge_copy",
              status: "dismissed",
              campaign_id: null,
              trigger_count: 1,
              last_triggered_at: "2026-04-30T10:00:00.000Z",
              metadata_json: {},
              created_at: "2026-04-30T10:00:00.000Z",
              updated_at: "2026-04-30T10:30:00.000Z",
            },
          ],
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const requests = await loadPersistedOperatorAutomationRequests({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(requests.map((request) => request.status)).toEqual([
      "acknowledged",
      "completed",
      "dismissed",
    ]);
  });

  it("builds a cooldown map from persisted automation requests", () => {
    const requests: OperatorAutomationRequest[] = [
      {
        id: "request-1",
        tenantId: "tenant-1",
        ruleId: "rule-1",
        trigger: "profile_became_stale",
        action: "request_context_update",
        audience: "founder",
        portalId: "portal-1",
        targetWidgetId: "latest_activity",
        summary: "Stale profile follow-up",
        rationale: "Profile is stale.",
        dedupeKey: "rule-1:portal:portal-1",
        experimentKey: "stale_profile_nudge_copy",
        status: "acknowledged",
        campaignId: null,
        triggerCount: 1,
        lastTriggeredAt: "2026-04-30T12:00:00.000Z",
        metadata: {},
        createdAt: "2026-04-30T12:00:00.000Z",
        updatedAt: "2026-04-30T12:00:00.000Z",
      },
    ];

    const map = buildAutomationLastTriggeredAtByDedupeKey(requests);

    expect(map.get("rule-1:portal:portal-1")).toBe("2026-04-30T12:00:00.000Z");
  });

  it("updates automation requests with operator resolution audit history", async () => {
    const automationRows = new Map<string, Record<string, unknown>>([
      ["request-1", {
        id: "request-1",
        tenant_id: "tenant-1",
        rule_id: "rule-1",
        trigger: "onboarding_step_incomplete",
        action: "create_operator_task",
        audience: "operator",
        portal_id: null,
        target_widget_id: null,
        summary: "Workspace onboarding is still incomplete.",
        rationale: "Operator onboarding follow-up is still open.",
        dedupe_key: "rule-1:tenant:tenant-1",
        experiment_key: null,
        status: "acknowledged",
        campaign_id: null,
        trigger_count: 1,
        last_triggered_at: "2026-04-30T12:00:00.000Z",
        metadata_json: {
          source: "rollout_automation",
          operatorResolution: {
            status: "acknowledged",
            previousStatus: "requested",
            actorUserId: "operator-0",
            note: "Initial follow-up acknowledged.",
            updatedAt: "2026-04-30T12:05:00.000Z",
          },
          operatorResolutionHistory: [
            {
              status: "acknowledged",
              previousStatus: "requested",
              actorUserId: "operator-0",
              note: "Initial follow-up acknowledged.",
              updatedAt: "2026-04-30T12:05:00.000Z",
            },
          ],
        },
        created_at: "2026-04-30T12:00:00.000Z",
        updated_at: "2026-04-30T12:00:00.000Z",
      }],
    ]);

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_rollout_automation_requests" && state.action === "select") {
        const requestId = state.filters.find((filter) => filter.op === "eq" && filter.column === "id")?.value as string;
        return {
          data: automationRows.get(requestId) ?? null,
          error: null,
        };
      }

      if (state.table === "accelerator_rollout_automation_requests" && state.action === "update") {
        const requestId = state.filters.find((filter) => filter.op === "eq" && filter.column === "id")?.value as string;
        const existing = automationRows.get(requestId) ?? null;
        if (!existing) {
          return { data: null, error: null };
        }
        const values = state.values as Record<string, unknown>;
        const row = {
          ...existing,
          ...values,
          updated_at: "2026-04-30T12:15:00.000Z",
        };
        automationRows.set(requestId, row);
        return { data: row, error: null };
      }

      return { data: null, error: null };
    });

    const updated = await updateOperatorAutomationRequestStatus({
      db: db as never,
      tenantId: "tenant-1",
      requestId: "request-1",
      status: "completed",
      actorUserId: "operator-1",
      note: "Onboarding follow-up handled in the workspace.",
      now: new Date("2026-04-30T12:15:00.000Z"),
    });

    expect(updated).toMatchObject({
      id: "request-1",
      status: "completed",
    });
    expect(updated.metadata).toMatchObject({
      source: "rollout_automation",
      operatorResolution: {
        status: "completed",
        previousStatus: "acknowledged",
        actorUserId: "operator-1",
        note: "Onboarding follow-up handled in the workspace.",
        updatedAt: "2026-04-30T12:15:00.000Z",
      },
    });
    expect(updated.metadata.operatorResolutionHistory).toEqual([
      {
        status: "acknowledged",
        previousStatus: "requested",
        actorUserId: "operator-0",
        note: "Initial follow-up acknowledged.",
        updatedAt: "2026-04-30T12:05:00.000Z",
      },
      {
        status: "completed",
        previousStatus: "acknowledged",
        actorUserId: "operator-1",
        note: "Onboarding follow-up handled in the workspace.",
        updatedAt: "2026-04-30T12:15:00.000Z",
      },
    ]);
    expect(findQuery(db.queries, "accelerator_rollout_automation_requests", "update")).toBeTruthy();
  });

  it("filters rollout automation requests when the required feature is paused", () => {
    const rollout = buildRolloutEvaluation();
    const requests: OperatorAutomationEvaluationRequest[] = [
      {
        ruleId: "rule-1",
        trigger: "profile_became_stale",
        action: "request_context_update",
        audience: "founder",
        portalId: "portal-1",
        targetWidgetId: "latest_activity",
        summary: "Context update request",
        rationale: "Needs more context.",
        dedupeKey: "rule-1:portal:portal-1",
        experimentKey: "stale_profile_nudge_copy",
      },
      {
        ruleId: "rule-2",
        trigger: "proposal_pending_too_long",
        action: "create_operator_task",
        audience: "operator",
        portalId: "portal-1",
        targetWidgetId: null,
        summary: "Proposal follow-up",
        rationale: "Proposal is waiting.",
        dedupeKey: "rule-2:portal:portal-1",
        experimentKey: null,
      },
    ];

    const disabledContextAgent = filterAutomationRequestsForRollout({
      rollout: {
        ...rollout,
        features: {
          ...rollout.features,
          founder_context_agent: {
            ...rollout.features.founder_context_agent,
            enabled: false,
            source: "tenant_pause",
            reason: "paused for rollout",
          },
        },
      },
      requests,
    });
    const pausedTenant = filterAutomationRequestsForRollout({
      rollout: {
        ...rollout,
        rolloutState: "paused",
      },
      requests,
    });

    expect(disabledContextAgent).toHaveLength(1);
    expect(disabledContextAgent[0]?.ruleId).toBe("rule-2");
    expect(pausedTenant).toHaveLength(0);
  });

  it("persists automation requests, drafts founder campaigns safely, and records operator-task events", async () => {
    const automationRows = new Map<string, Record<string, unknown>>();
    const campaignRows = new Map<string, Record<string, unknown>>();
    let automationIdCounter = 0;

    const db = createSupabaseMock((state) => {
      if (state.table === "accelerator_rollout_automation_requests" && state.action === "upsert") {
        const values = state.values as Record<string, unknown>;
        const dedupeKey = String(values.dedupe_key);
        const existing = automationRows.get(dedupeKey) ?? null;
        const row = {
          id: existing?.id ?? `request-${++automationIdCounter}`,
          tenant_id: values.tenant_id,
          rule_id: values.rule_id,
          trigger: values.trigger,
          action: values.action,
          audience: values.audience,
          portal_id: values.portal_id ?? null,
          target_widget_id: values.target_widget_id ?? null,
          summary: values.summary,
          rationale: values.rationale,
          dedupe_key: values.dedupe_key,
          experiment_key: values.experiment_key ?? null,
          status: values.status ?? "requested",
          campaign_id: existing?.campaign_id ?? null,
          trigger_count: typeof existing?.trigger_count === "number" ? Number(existing.trigger_count) + 1 : 1,
          last_triggered_at: values.last_triggered_at,
          metadata_json: values.metadata_json ?? {},
          created_at: existing?.created_at ?? "2026-04-30T12:00:00.000Z",
          updated_at: "2026-04-30T12:00:00.000Z",
        };
        automationRows.set(dedupeKey, row);
        return { data: row, error: null };
      }

      if (state.table === "accelerator_rollout_automation_requests" && state.action === "update") {
        const dedupeKey = state.filters.find((filter) => filter.op === "eq" && filter.column === "dedupe_key")?.value as string;
        const existing = automationRows.get(dedupeKey);
        if (!existing) {
          return { data: null, error: null };
        }
        const values = state.values as Record<string, unknown>;
        const row = {
          ...existing,
          ...values,
          updated_at: "2026-04-30T12:05:00.000Z",
        };
        automationRows.set(dedupeKey, row);
        return { data: row, error: null };
      }

      if (state.table === "accelerator_founder_notification_campaigns" && state.action === "upsert") {
        const values = state.values as Record<string, unknown>;
        const row = {
          id: values.id,
          tenant_id: values.tenant_id,
          audience: values.audience,
          purpose: values.purpose,
          status: values.status,
          target_portal_ids: values.target_portal_ids,
          subject: values.subject,
          body: values.body,
          scheduled_at: values.scheduled_at ?? null,
          sent_at: values.sent_at ?? null,
          target_count: values.target_count ?? 1,
          delivery_summary_json: values.delivery_summary_json ?? {},
          metadata_json: values.metadata_json ?? {},
          created_by: values.created_by ?? null,
          created_at: "2026-04-30T12:05:00.000Z",
          updated_at: "2026-04-30T12:05:00.000Z",
        };
        campaignRows.set(String(values.id), row);
        return { data: row, error: null };
      }

      return { data: null, error: null };
    }, (rpcState) => {
      if (rpcState.fn === "insert_engagement_event") {
        return { data: `event-${Math.random()}`, error: null };
      }
      return { data: null, error: null };
    });

    const result = await dispatchOperatorAutomationRequests({
      db: db as never,
      index,
      requests: [
        {
          ruleId: "rule-stale",
          trigger: "profile_became_stale",
          action: "request_context_update",
          audience: "founder",
          portalId: "portal-1",
          targetWidgetId: "latest_activity",
          summary: "Stale profile follow-up",
          rationale: "Profile needs a founder update.",
          dedupeKey: "rule-stale:portal:portal-1",
          experimentKey: "stale_profile_nudge_copy",
        },
        {
          ruleId: "rule-task",
          trigger: "proposal_pending_too_long",
          action: "create_operator_task",
          audience: "operator",
          portalId: "portal-1",
          targetWidgetId: null,
          summary: "Proposal follow-up",
          rationale: "Proposal has been pending for too long.",
          dedupeKey: "rule-task:portal:portal-1",
          experimentKey: null,
        },
      ],
      now: new Date("2026-04-30T12:05:00.000Z"),
    });

    expect(result.draftedCampaignCount).toBe(1);
    expect(result.operatorTaskCount).toBe(1);
    expect(result.requests.find((request) => request.ruleId === "rule-stale")?.status).toBe("campaign_drafted");
    expect(findQuery(db.queries, "accelerator_founder_notification_campaigns", "upsert")).toBeTruthy();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event", (call) => (
      (call.args as Record<string, unknown>).p_event_type === "accelerator_rollout_operator_task_requested"
    ))).toBeTruthy();
    expect(campaignRows.size).toBe(1);
  });
});
