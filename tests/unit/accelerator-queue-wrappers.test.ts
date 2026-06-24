import { describe, expect, it } from "vitest";
import {
  enqueueAnalyticsHealthRefreshJob,
  enqueueAcceleratorFieldGatingApplyJob,
  enqueueAcceleratorFieldGatingRevokeJob,
  enqueueFounderCampaignDeliveryJob,
  enqueueFounderCampaignDispatchJob,
  enqueueProposalPersistenceJob,
  enqueueStaleProfileDetectJob,
  enqueueTenantIndexRefreshJob,
  enqueueTenantIndexSafetyRebuildJob,
  enqueueTenantMatchRecomputeJob,
} from "@/lib/queue/wrappers";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("accelerator queue wrappers", () => {
  it("enqueues analytics-health refresh jobs with tenant scope and optional trigger metadata", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: "job-analytics-1",
            scheduled_for: values.scheduled_for,
          },
        };
      }

      return { data: null, error: null };
    });

    await enqueueAnalyticsHealthRefreshJob(db as never, {
      tenantId: "tenant-1",
      portalId: "portal-1",
      reason: "founder_ai_enrichment_proposed",
      triggerEventType: "founder_ai_enrichment_proposed",
      idempotencyKey: "analytics:tenant-1:event-1",
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.analytics-health.refresh"
    ))?.values).toMatchObject({
      job_type: "accelerator.analytics-health.refresh",
      tenant_id: "tenant-1",
      idempotency_key: "analytics:tenant-1:event-1",
      payload: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        reason: "founder_ai_enrichment_proposed",
        triggerEventType: "founder_ai_enrichment_proposed",
      },
    });
  });

  it("enqueues tenant index refresh jobs with explicit tenant scope and idempotency", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: "job-refresh-1",
            scheduled_for: values.scheduled_for,
          },
        };
      }

      return { data: null, error: null };
    });

    await enqueueTenantIndexRefreshJob(db as never, {
      tenantId: "tenant-1",
      portalId: "portal-1",
      reason: "founder_profile_updated",
      triggerEventType: "founder_portal_updated",
      idempotencyKey: "refresh:portal-1:event-1",
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.tenant-index.refresh"
    ))?.values).toMatchObject({
      job_type: "accelerator.tenant-index.refresh",
      tenant_id: "tenant-1",
      idempotency_key: "refresh:portal-1:event-1",
      payload: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        reason: "founder_profile_updated",
        triggerEventType: "founder_portal_updated",
      },
    });
  });

  it("keeps the legacy founder campaign delivery wrapper while exposing the new dispatch wrapper", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: `job-${String(values.job_type)}`,
            scheduled_for: values.scheduled_for,
          },
        };
      }

      return { data: null, error: null };
    });

    await enqueueFounderCampaignDeliveryJob(db as never, {
      tenantId: "tenant-1",
      campaignId: "campaign-legacy",
    });

    await enqueueFounderCampaignDispatchJob(db as never, {
      tenantId: "tenant-1",
      campaignId: "campaign-dispatch",
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.founder-campaign-delivery"
    ))?.values).toMatchObject({
      job_type: "accelerator.founder-campaign-delivery",
      idempotency_key: "accelerator.founder-campaign-delivery:campaign-legacy",
      payload: {
        tenantId: "tenant-1",
        campaignId: "campaign-legacy",
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.founder-campaign.dispatch"
    ))?.values).toMatchObject({
      job_type: "accelerator.founder-campaign.dispatch",
      idempotency_key: "accelerator.founder-campaign.dispatch:campaign-dispatch",
      payload: {
        tenantId: "tenant-1",
        campaignId: "campaign-dispatch",
      },
    });
  });

  it("enqueues field-gating, proposal persistence, match recompute, stale-profile detection, and safety rebuild jobs while preserving caller-supplied idempotency", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: `job-${db.queries.length + 1}`,
            scheduled_for: values.scheduled_for,
          },
        };
      }

      return { data: null, error: null };
    });

    await enqueueAcceleratorFieldGatingApplyJob(db as never, {
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      reason: "policy tightened",
      actorId: "system-migration",
      actorType: "system",
      idempotencyKey: "field-gate:tenant-1:venture.oneLiner",
    });
    await enqueueAcceleratorFieldGatingRevokeJob(db as never, {
      tenantId: "tenant-1",
      fieldPath: "venture.oneLiner",
      portalId: "portal-2",
      reason: "founder approved publication",
      actorId: "operator-1",
      actorType: "operator",
      idempotencyKey: "field-ungate:portal-2:venture.oneLiner",
    });
    await enqueueProposalPersistenceJob(db as never, {
      tenantId: "tenant-1",
      portalId: "portal-2",
      proposalId: "proposal-7",
      reason: "founder_ai_enrichment_proposed",
      triggerEventType: "founder_ai_enrichment_proposed",
      idempotencyKey: "proposal:proposal-7:proposed",
    });
    await enqueueTenantMatchRecomputeJob(db as never, {
      tenantId: "tenant-1",
      reason: "tenant_index_refreshed",
      indexGeneratedAt: "2026-04-30T18:00:00.000Z",
      idempotencyKey: "matches:tenant-1:2026-04-30T18:00:00.000Z",
    });
    await enqueueStaleProfileDetectJob(db as never, {
      tenantId: "tenant-1",
      reason: "cron_sweep",
      idempotencyKey: "stale:tenant-1:2026-04-30T18:00:00.000Z",
    });
    await enqueueTenantIndexSafetyRebuildJob(db as never, {
      reason: "cron_safety_repair",
      forceFullRebuild: true,
      idempotencyKey: "safety:2026-04-30T18:00:00.000Z",
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.field-gating.apply"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "field-gate:tenant-1:venture.oneLiner",
      payload: {
        tenantId: "tenant-1",
        fieldPath: "venture.oneLiner",
        portalId: null,
        reason: "policy tightened",
        actorId: "system-migration",
        actorType: "system",
        maxRecords: null,
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.field-gating.revoke"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "field-ungate:portal-2:venture.oneLiner",
      payload: {
        tenantId: "tenant-1",
        fieldPath: "venture.oneLiner",
        portalId: "portal-2",
        reason: "founder approved publication",
        actorId: "operator-1",
        actorType: "operator",
        maxRecords: null,
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.proposal.persist"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "proposal:proposal-7:proposed",
      payload: {
        tenantId: "tenant-1",
        portalId: "portal-2",
        proposalId: "proposal-7",
        reason: "founder_ai_enrichment_proposed",
        triggerEventType: "founder_ai_enrichment_proposed",
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.tenant-matches.recompute"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "matches:tenant-1:2026-04-30T18:00:00.000Z",
      payload: {
        tenantId: "tenant-1",
        reason: "tenant_index_refreshed",
        indexGeneratedAt: "2026-04-30T18:00:00.000Z",
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.stale-profile.detect"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "stale:tenant-1:2026-04-30T18:00:00.000Z",
      payload: {
        tenantId: "tenant-1",
        reason: "cron_sweep",
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "accelerator.tenant-index.safety-rebuild"
    ))?.values).toMatchObject({
      tenant_id: null,
      idempotency_key: "safety:2026-04-30T18:00:00.000Z",
      payload: {
        reason: "cron_safety_repair",
        forceFullRebuild: true,
      },
    });
  });
});
