import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAutomationAuthMock = vi.fn();
const requireIdempotencyKeyMock = vi.fn();
const enforceAutomationRateLimitMock = vi.fn();
const claimBatchMock = vi.fn();
const runBatchMock = vi.fn();
const finalizeBatchStatusMock = vi.fn();
const newClaimTokenMock = vi.fn();

vi.mock("@/lib/automation-auth", () => ({
  requireAutomationAuth: requireAutomationAuthMock,
}));

vi.mock("@/lib/automation-idempotency", () => ({
  requireIdempotencyKey: requireIdempotencyKeyMock,
  hashIdempotencyRequest: vi.fn(() => "request-hash"),
  buildAutomationIdempotencyConflictResponse: vi.fn(() => Response.json({ ok: false }, { status: 409 })),
}));

vi.mock("@/lib/automation-rate-limit", () => ({
  enforceAutomationRateLimit: enforceAutomationRateLimitMock,
}));

vi.mock("@/lib/automation/batch-runner", () => ({
  claimBatch: claimBatchMock,
  finalizeBatchStatus: finalizeBatchStatusMock,
  newClaimToken: newClaimTokenMock,
  runBatch: runBatchMock,
}));

function makeSupabaseStub(options: {
  idempotencyLookup?: { id: string; status: string; request_hash: string | null; mode: string } | null;
  batchInsert?: { data?: { id: string } | null; error?: { code?: string; message?: string } | null };
  snapshotBatch?: Record<string, unknown>;
  snapshotItems?: Array<Record<string, unknown>>;
  itemsInsertError?: { message: string } | null;
}) {
  const ops: Array<{ table: string; action: string; values?: unknown; filters: Array<[string, unknown]> }> = [];
  const snapshotBatch = options.snapshotBatch ?? {
    id: "batch-1",
    status: "succeeded",
    mode: "sync",
    source: "bulk_api",
    source_ref: null,
    total_items: 2,
    succeeded_items: 2,
    failed_items: 0,
    skipped_items: 0,
    failure_policy: "continue",
    created_at: "2026-04-20T00:00:00Z",
    completed_at: "2026-04-20T00:00:01Z",
  };
  const snapshotItems = options.snapshotItems ?? [];

  const itemsInsertError = options.itemsInsertError ?? null;

  function builder(table: string) {
    const state: { action: string; values?: unknown; filters: Array<[string, unknown]> } = {
      action: "select",
      filters: [],
    };
    const api = {} as Record<string, unknown>;

    api.select = () => api;
    api.insert = (values: unknown) => {
      state.action = "insert";
      state.values = values;
      return api;
    };
    api.update = (values: unknown) => {
      state.action = "update";
      state.values = values;
      return api;
    };
    api.delete = () => {
      state.action = "delete";
      return api;
    };
    api.eq = (column: string, value: unknown) => {
      state.filters.push([column, value]);
      return api;
    };
    api.in = (column: string, value: unknown) => {
      state.filters.push([`${column}:in`, value]);
      return api;
    };
    api.or = () => api;
    api.order = () => api;
    api.limit = () => api;

    const resolve = () => {
      ops.push({ table, action: state.action, values: state.values, filters: state.filters });

      if (table === "automation_batches" && state.action === "select") {
        const hasIdempotencyFilter = state.filters.some(([col]) => col === "idempotency_key");
        if (hasIdempotencyFilter) {
          return options.idempotencyLookup
            ? { data: options.idempotencyLookup, error: null }
            : { data: null, error: null };
        }
        return { data: snapshotBatch, error: null };
      }

      if (table === "automation_batches" && state.action === "insert") {
        return options.batchInsert ?? { data: { id: "batch-1" }, error: null };
      }

      if (table === "automation_batch_items" && state.action === "insert") {
        return { data: null, error: itemsInsertError };
      }

      if (table === "automation_batches" && state.action === "update") {
        return { data: snapshotBatch, error: null };
      }

      if (table === "automation_batch_items" && state.action === "select") {
        return { data: snapshotItems, error: null };
      }

      return { data: null, error: null };
    };

    api.single = () => resolve();
    api.maybeSingle = () => resolve();
    api.then = (resolved: (v: unknown) => unknown) => Promise.resolve(resolve()).then(resolved);

    return api;
  }

  return {
    ops,
    client: {
      from: (table: string) => builder(table),
    },
  };
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();

  requireIdempotencyKeyMock.mockReturnValue("idem-bulk-1");
  enforceAutomationRateLimitMock.mockResolvedValue({ ok: true, headers: {} });
  newClaimTokenMock.mockReturnValue("claim-token-1");
  claimBatchMock.mockResolvedValue({ batch: { id: "batch-1" }, token: "claim-token-1" });
  runBatchMock.mockResolvedValue({
    processed: 2,
    succeeded: 2,
    failed: 0,
    skipped: 0,
    aborted: false,
    results: [],
  });
  finalizeBatchStatusMock.mockResolvedValue(null);
});

describe("POST /api/automation/v1/rooms/bulk", () => {
  it("rejects empty items array", async () => {
    const stub = makeSupabaseStub({});
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: stub.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/bulk/route");
    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms/bulk", {
      method: "POST",
      body: JSON.stringify({ items: [] }),
    }));

    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("VALIDATION_ERROR");
  });

  it("enforces bulk_request rate limit", async () => {
    const stub = makeSupabaseStub({});
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: stub.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    enforceAutomationRateLimitMock.mockResolvedValueOnce({
      ok: false,
      response: new Response(JSON.stringify({ ok: false, error: { code: "RATE_LIMITED" } }), {
        status: 429,
        headers: { "content-type": "application/json" },
      }),
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/bulk/route");
    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms/bulk", {
      method: "POST",
      body: JSON.stringify({
        default: { templateRef: "hospitality-corporate-v1" },
        items: [{ name: "Lead A" }],
      }),
    }));

    expect(response.status).toBe(429);
  });

  it("runs sync batch for small payloads and returns 200 snapshot", async () => {
    const stub = makeSupabaseStub({
      idempotencyLookup: null,
      snapshotBatch: {
        id: "batch-1",
        status: "succeeded",
        mode: "sync",
        source: "bulk_api",
        source_ref: "exec-1",
        total_items: 2,
        succeeded_items: 2,
        failed_items: 0,
        skipped_items: 0,
        failure_policy: "continue",
        created_at: "2026-04-20T00:00:00Z",
        completed_at: "2026-04-20T00:00:01Z",
      },
      snapshotItems: [
        {
          sequence: 0,
          client_ref: "lead_a",
          status: "ok",
          engagement_id: "eng-a",
          response_json: { room: { id: "eng-a", slug: "lead-a" }, client: null, template: null, warning: null },
        },
        {
          sequence: 1,
          client_ref: "lead_b",
          status: "ok",
          engagement_id: "eng-b",
          response_json: { room: { id: "eng-b", slug: "lead-b" }, client: null, template: null, warning: null },
        },
      ],
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: stub.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/bulk/route");
    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms/bulk", {
      method: "POST",
      body: JSON.stringify({
        source: "intake",
        source_ref: "exec-1",
        default: { templateRef: "hospitality-corporate-v1" },
        items: [
          { client_ref: "lead_a", name: "Lead A" },
          { client_ref: "lead_b", name: "Lead B" },
        ],
      }),
    }));

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.data.batch.status).toBe("succeeded");
    expect(json.data.batch.mode).toBe("sync");
    expect(json.data.items).toHaveLength(2);
    expect(claimBatchMock).toHaveBeenCalled();
    expect(runBatchMock).toHaveBeenCalled();
    expect(finalizeBatchStatusMock).toHaveBeenCalledWith(stub.client, "batch-1");
  });

  it("returns 202 async response for batches over threshold", async () => {
    const items = Array.from({ length: 15 }, (_, i) => ({ client_ref: `lead_${i}`, name: `Lead ${i}` }));
    const stub = makeSupabaseStub({
      snapshotBatch: {
        id: "batch-1",
        status: "pending",
        mode: "async",
        source: "bulk_api",
        source_ref: null,
        total_items: 15,
        succeeded_items: 0,
        failed_items: 0,
        skipped_items: 0,
        failure_policy: "continue",
        created_at: "2026-04-20T00:00:00Z",
        completed_at: null,
      },
      snapshotItems: [],
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: stub.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/bulk/route");
    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms/bulk", {
      method: "POST",
      body: JSON.stringify({
        default: { templateRef: "hospitality-corporate-v1" },
        items,
      }),
    }));

    expect(response.status).toBe(202);
    expect(runBatchMock).not.toHaveBeenCalled();
    const json = await response.json();
    expect(json.data.batch.mode).toBe("async");
    expect(json.data.batch.status).toBe("pending");
  });

  it("replays on matching idempotency key", async () => {
    const stub = makeSupabaseStub({
      idempotencyLookup: { id: "batch-existing", status: "succeeded", request_hash: "request-hash", mode: "sync" },
      snapshotBatch: {
        id: "batch-existing",
        status: "succeeded",
        mode: "sync",
        source: "bulk_api",
        source_ref: null,
        total_items: 1,
        succeeded_items: 1,
        failed_items: 0,
        skipped_items: 0,
        failure_policy: "continue",
        created_at: "2026-04-20T00:00:00Z",
        completed_at: "2026-04-20T00:00:01Z",
      },
      snapshotItems: [],
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: stub.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/bulk/route");
    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms/bulk", {
      method: "POST",
      body: JSON.stringify({
        default: { templateRef: "hospitality-corporate-v1" },
        items: [{ client_ref: "lead_a", name: "Lead A" }],
      }),
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-idempotent-replay")).toBe("1");
    expect(claimBatchMock).not.toHaveBeenCalled();
    expect(runBatchMock).not.toHaveBeenCalled();
  });

  it("returns 409 on idempotency key reuse with different payload", async () => {
    const stub = makeSupabaseStub({
      idempotencyLookup: { id: "batch-existing", status: "succeeded", request_hash: "different-hash", mode: "sync" },
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: stub.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    const { POST } = await import("@/app/api/automation/v1/rooms/bulk/route");
    const response = await POST(new NextRequest("http://localhost/api/automation/v1/rooms/bulk", {
      method: "POST",
      body: JSON.stringify({
        default: { templateRef: "hospitality-corporate-v1" },
        items: [{ client_ref: "lead_a", name: "Lead A" }],
      }),
    }));

    expect(response.status).toBe(409);
  });
});
