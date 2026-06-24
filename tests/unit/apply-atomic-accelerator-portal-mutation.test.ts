import { describe, expect, it, vi } from "vitest";
import {
  applyAtomicAcceleratorPortalMutation,
  buildAcceleratorPortalStateRevision,
} from "@/lib/accelerator/portfolio";
import { createSupabaseMock } from "../helpers/supabase";

describe("apply atomic accelerator portal mutation", () => {
  it("calls the transactional rpc and returns normalized event and job results", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: {
        eventIds: ["evt-1", "evt-2"],
        jobs: [
          {
            jobType: "accelerator.proposal.persist",
            jobId: "job-1",
            duplicate: false,
            idempotencyKey: "idempotency-1",
          },
        ],
      },
      error: null,
    });
    const db = createSupabaseMock(() => ({ data: null, error: null }), (call) => rpc(call.fn, call.args));

    const result = await applyAtomicAcceleratorPortalMutation({
      db: db as never,
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalName: "Sora Health",
      portalState: { vertical: "accelerator" },
      expectedRevision: "portal-state:previous",
      events: [
        {
          eventType: "founder_context_submitted",
          payload: { submissionId: "submission-1" },
          actorId: "user-1",
          actorType: "user",
        },
      ],
      backgroundJobs: [
        {
          jobType: "accelerator.proposal.persist",
          payload: {
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: "proposal-1",
          },
          tenantId: "tenant-1",
          idempotencyKey: "idempotency-1",
        },
      ],
    });

    expect(rpc).toHaveBeenCalledWith("accelerator_apply_portal_mutation", {
      p_engagement_id: "portal-1",
      p_tenant_id: "tenant-1",
      p_portal_name: "Sora Health",
      p_portal_state: { vertical: "accelerator" },
      p_events: [
        {
          eventType: "founder_context_submitted",
          payload: {
            submissionId: "submission-1",
            primitiveRevision: {
              previousRevision: "portal-state:previous",
              expectedRevision: "portal-state:previous",
              expectedHeadHash: null,
              nextRevision: buildAcceleratorPortalStateRevision({ vertical: "accelerator" }),
              primitiveRunId: expect.any(String),
              mergeSemantics: "reject_stale",
            },
          },
          actorId: "user-1",
          actorType: "user",
          automationAccountId: null,
        },
      ],
      p_background_jobs: [
        {
          jobType: "accelerator.proposal.persist",
          payload: expect.objectContaining({
            tenantId: "tenant-1",
            portalId: "portal-1",
            proposalId: "proposal-1",
            _primitiveQueue: expect.objectContaining({
              schema: "accelerator.primitive_queue_payload",
              version: 1,
              primitiveId: "accelerator.mutate.portal_state",
              primitiveRunId: expect.any(String),
              releaseId: expect.any(String),
              inputHash: expect.any(String),
              idempotencyKey: expect.any(String),
              policyDecisionId: expect.any(String),
            }),
          }),
          tenantId: "tenant-1",
          idempotencyKey: "idempotency-1",
          queueName: "default",
          scheduledFor: null,
          maxAttempts: null,
          primitiveRunId: expect.any(String),
          workflowRunId: null,
          releaseId: expect.any(String),
          inputHash: expect.any(String),
          payloadVersion: 1,
        },
      ],
      p_expected_revision: "portal-state:previous",
      p_expected_head_hash: null,
      p_next_revision: buildAcceleratorPortalStateRevision({ vertical: "accelerator" }),
      p_primitive_run_id: expect.any(String),
      p_merge_semantics: "reject_stale",
    });
    expect(result).toEqual({
      eventIds: ["evt-1", "evt-2"],
      jobs: [
        {
          jobType: "accelerator.proposal.persist",
          jobId: "job-1",
          duplicate: false,
          idempotencyKey: "idempotency-1",
        },
      ],
    });
  });

  it("throws when the transactional rpc returns an error", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { message: "rpc exploded" },
    });
    const db = createSupabaseMock(() => ({ data: null, error: null }), (call) => rpc(call.fn, call.args));

    await expect(applyAtomicAcceleratorPortalMutation({
      db: db as never,
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalState: {},
      events: [],
    })).rejects.toThrow("rpc exploded");
  });

  it("passes gated portal state only when explicitly provided", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: {
        eventIds: [],
        jobs: [],
      },
      error: null,
    });
    const db = createSupabaseMock(() => ({ data: null, error: null }), (call) => rpc(call.fn, call.args));

    await applyAtomicAcceleratorPortalMutation({
      db: db as never,
      engagementId: "portal-1",
      tenantId: "tenant-1",
      portalState: { vertical: "accelerator" },
      portalStateGated: {
        "contact.email": "naomi@example.com",
      },
      events: [],
    });

    expect(rpc).toHaveBeenCalledWith("accelerator_apply_portal_mutation", expect.objectContaining({
      p_portal_state_gated: {
        "contact.email": "naomi@example.com",
      },
      p_replace_portal_state_gated: true,
    }));
  });

  it("builds deterministic portal state revisions for stale-write checks", () => {
    expect(buildAcceleratorPortalStateRevision({ b: 2, a: 1 }))
      .toBe(buildAcceleratorPortalStateRevision({ a: 1, b: 2 }));
  });
});
