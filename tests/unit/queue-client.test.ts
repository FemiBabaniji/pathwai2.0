import { afterEach, describe, expect, it, vi } from "vitest";
import { queueCronDefinitions } from "@/jobs";
import {
  enqueueJob,
  retryOrDeadLetterQueueJob,
  seedQueueCronJobs,
} from "@/lib/queue/client";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("queue client", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("retries a failed job with exponential backoff before max attempts", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-27T10:00:00.000Z"));

    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "update") {
        return { data: [{ id: "job-1" }] };
      }

      return { data: null };
    });

    const outcome = await retryOrDeadLetterQueueJob(
      db as never,
      { id: "job-1", attempts: 1, maxAttempts: 4 },
      "boom",
    );

    expect(outcome).toEqual({
      status: "retried",
      scheduledFor: "2026-04-27T10:01:00.000Z",
    });

    const query = findQuery(
      db.queries,
      "background_jobs",
      "update",
      (candidate) => (candidate.values as { status?: string }).status === "pending",
    );

    expect(query?.values).toMatchObject({
      status: "pending",
      error_message: "boom",
      scheduled_for: "2026-04-27T10:01:00.000Z",
      result: {
        lastFailure: expect.objectContaining({
          errorMessage: "boom",
          retryable: true,
        }),
        nextRetryScheduledFor: "2026-04-27T10:01:00.000Z",
      },
    });
  });

  it("dead-letters a job after the final attempt", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-27T10:00:00.000Z"));

    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "update") {
        return { data: [{ id: "job-2" }] };
      }

      return { data: null };
    });

    const outcome = await retryOrDeadLetterQueueJob(
      db as never,
      { id: "job-2", attempts: 4, maxAttempts: 4 },
      "still broken",
    );

    expect(outcome).toEqual({
      status: "dead_lettered",
      scheduledFor: null,
    });

    const query = findQuery(
      db.queries,
      "background_jobs",
      "update",
      (candidate) => (candidate.values as { status?: string }).status === "dead_letter",
    );

    expect(query?.values).toMatchObject({
      status: "dead_letter",
      error_message: "still broken",
      result: {
        lastFailure: expect.objectContaining({
          errorMessage: "still broken",
          retryable: false,
        }),
      },
    });
  });

  it("force-dead-letters permanent failures without spending retry budget", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-04-27T10:00:00.000Z"));

    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "update") {
        return { data: [{ id: "job-3" }] };
      }

      return { data: null };
    });

    const outcome = await retryOrDeadLetterQueueJob(
      db as never,
      { id: "job-3", attempts: 1, maxAttempts: 4 },
      "missing tenant",
      {
        forceDeadLetter: true,
        errorCode: "missing_tenant_id",
        diagnostics: { runtimeFamily: "immigration" },
      },
    );

    expect(outcome).toEqual({
      status: "dead_lettered",
      scheduledFor: null,
    });

    const query = findQuery(
      db.queries,
      "background_jobs",
      "update",
      (candidate) => (candidate.values as { status?: string }).status === "dead_letter",
    );

    expect(query?.values).toMatchObject({
      status: "dead_letter",
      error_message: "missing tenant",
      result: {
        lastFailure: expect.objectContaining({
          errorMessage: "missing tenant",
          errorCode: "missing_tenant_id",
          retryable: false,
          diagnostics: {
            runtimeFamily: "immigration",
          },
        }),
      },
    });
  });

  it("enqueues cron-backed runtime jobs once per minute slot", async () => {
    const seenKeys = new Set<string>();

    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as { idempotency_key?: string; scheduled_for?: string };
        const idempotencyKey = values.idempotency_key ?? null;

        if (idempotencyKey && seenKeys.has(idempotencyKey)) {
          return { error: { code: "23505", message: "duplicate key value violates unique constraint" } };
        }

        if (idempotencyKey) {
          seenKeys.add(idempotencyKey);
        }

        return {
          data: {
            id: `job-${seenKeys.size}`,
            scheduled_for: values.scheduled_for,
          },
        };
      }

      return { data: null };
    });

    const now = new Date("2026-04-27T10:03:45.000Z");
    const firstSeeded = await seedQueueCronJobs(db as never, queueCronDefinitions, now);
    const secondSeeded = await seedQueueCronJobs(db as never, queueCronDefinitions, now);

    expect(firstSeeded).toBe(queueCronDefinitions.length);
    expect(secondSeeded).toBe(0);

    const inserts = db.queries.filter((query) => (
      query.table === "background_jobs"
      && query.action === "insert"
    ));

    const automationEventsInsert = inserts.find((query) => (
      (query.values as { job_type?: string }).job_type === "automation-events.runtime"
    ));
    const liveDealRoomInsert = inserts.find((query) => (
      (query.values as { job_type?: string }).job_type === "live-deal-room.runtime"
    ));

    expect(automationEventsInsert?.values).toMatchObject({
      job_type: "automation-events.runtime",
      idempotency_key: "cron:automation-events.runtime:2026-04-27T10:03:00.000Z",
      scheduled_for: "2026-04-27T10:03:00.000Z",
    });
    expect(liveDealRoomInsert?.values).toMatchObject({
      job_type: "live-deal-room.runtime",
      idempotency_key: "cron:live-deal-room.runtime:2026-04-27T10:03:00.000Z",
      scheduled_for: "2026-04-27T10:03:00.000Z",
    });
  });

  it("treats duplicate idempotency keys as durable enqueue no-ops", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        return { error: { code: "23505", message: "duplicate key value violates unique constraint" } };
      }

      return { data: null };
    });

    const result = await enqueueJob(
      db as never,
      "automation-events.runtime",
      {
        maxEvents: 250,
        maxDeliveries: 25,
        sinceHours: 24,
      },
      {
        idempotencyKey: "manual:job-1",
      },
    );

    expect(result.duplicate).toBe(true);
    expect(result.jobId).toBeNull();
  });
});
