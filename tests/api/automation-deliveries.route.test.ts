import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireAutomationAuthMock = vi.fn();

vi.mock("@/lib/automation-auth", () => ({
  requireAutomationAuth: requireAutomationAuthMock,
  decryptAutomationWebhookSecret: vi.fn(() => "decrypted-secret"),
}));

type Row = Record<string, unknown>;

function makeDb(options: {
  selectRows?: Row[];
  singleRow?: Row | null;
  updatedRow?: Row;
}) {
  const filters: Array<Record<string, unknown>> = [];
  const captured: { action?: string; values?: unknown } = {};
  return {
    filters,
    captured,
    client: {
      from(_table: string) {
        void _table;
        const state: {
          action: string;
          values?: unknown;
          filters: Record<string, unknown>;
        } = { action: "select", filters: {} };

        const api: Record<string, unknown> = {};
        api.select = () => api;
        api.update = (values: unknown) => {
          state.action = "update";
          state.values = values;
          captured.action = "update";
          captured.values = values;
          return api;
        };
        api.eq = (col: string, val: unknown) => {
          state.filters[col] = val;
          return api;
        };
        api.gte = (col: string, val: unknown) => {
          state.filters[`gte_${col}`] = val;
          return api;
        };
        api.lt = (col: string, val: unknown) => {
          state.filters[`lt_${col}`] = val;
          return api;
        };
        api.order = () => api;
        api.limit = () => api;
        api.maybeSingle = async () => {
          filters.push(state.filters);
          if (state.action === "update") {
            return { data: options.updatedRow ?? null, error: null };
          }
          return { data: options.singleRow ?? null, error: null };
        };
        api.single = api.maybeSingle;
        api.then = (resolved: (v: { data: unknown; error: unknown }) => unknown) => {
          filters.push(state.filters);
          if (state.action === "update") {
            return Promise.resolve({ data: options.updatedRow ?? null, error: null }).then(resolved);
          }
          return Promise.resolve({ data: options.selectRows ?? [], error: null }).then(resolved);
        };
        return api;
      },
    },
  };
}

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
});

describe("GET /api/automation/v1/deliveries", () => {
  it("returns deliveries with pagination", async () => {
    const db = makeDb({
      selectRows: [
        {
          id: "d1",
          subscription_id: "sub-1",
          room_id: "room-1",
          event_id: "evt-1",
          event_type: "room.created",
          room_sequence: 1,
          status: "delivered",
          attempt_count: 1,
          next_attempt_at: null,
          last_response_code: 200,
          last_error: null,
          delivered_at: "2026-04-20T00:00:01Z",
          created_at: "2026-04-20T00:00:00Z",
          updated_at: "2026-04-20T00:00:01Z",
        },
      ],
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: {
        db: db.client,
        tenantId: "tenant-1",
        automationAccountId: "auto-1",
        automationApiKeyId: "key-1",
        actingUserId: "user-1",
      },
    });

    const { GET } = await import("@/app/api/automation/v1/deliveries/route");
    const response = await GET(new NextRequest("http://localhost/api/automation/v1/deliveries?status=delivered&limit=10"));

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.data.deliveries).toHaveLength(1);
    expect(json.data.deliveries[0].status).toBe("delivered");
    expect(json.data.pagination.limit).toBe(10);
  });

  it("rejects invalid status filter", async () => {
    const db = makeDb({});
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db: db.client, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { GET } = await import("@/app/api/automation/v1/deliveries/route");
    const response = await GET(new NextRequest("http://localhost/api/automation/v1/deliveries?status=bogus"));
    expect(response.status).toBe(400);
  });

  it("rejects invalid eventType filter", async () => {
    const db = makeDb({});
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db: db.client, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { GET } = await import("@/app/api/automation/v1/deliveries/route");
    const response = await GET(new NextRequest("http://localhost/api/automation/v1/deliveries?eventType=not.a.real.event"));
    expect(response.status).toBe(400);
  });
});

describe("POST /api/automation/v1/deliveries/[id]/replay", () => {
  it("resets a dead-lettered delivery to pending", async () => {
    const db = makeDb({
      singleRow: { id: "d1", status: "dead_letter" },
      updatedRow: {
        id: "d1",
        subscription_id: "sub-1",
        status: "pending",
        attempt_count: 0,
      },
    });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db: db.client, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { POST } = await import("@/app/api/automation/v1/deliveries/[deliveryId]/replay/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/deliveries/d1/replay", { method: "POST" }),
      { params: Promise.resolve({ deliveryId: "d1" }) },
    );

    expect(response.status).toBe(200);
    const json = await response.json();
    expect(json.data.delivery.status).toBe("pending");
    expect(db.captured.action).toBe("update");
    expect((db.captured.values as Record<string, unknown>).status).toBe("pending");
    expect((db.captured.values as Record<string, unknown>).attempt_count).toBe(0);
  });

  it("returns 409 if delivery is already pending", async () => {
    const db = makeDb({ singleRow: { id: "d1", status: "pending" } });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db: db.client, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { POST } = await import("@/app/api/automation/v1/deliveries/[deliveryId]/replay/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/deliveries/d1/replay", { method: "POST" }),
      { params: Promise.resolve({ deliveryId: "d1" }) },
    );

    expect(response.status).toBe(409);
  });

  it("returns 404 if delivery not found", async () => {
    const db = makeDb({ singleRow: null });
    requireAutomationAuthMock.mockResolvedValue({
      success: true,
      context: { db: db.client, tenantId: "tenant-1", automationAccountId: "auto-1", automationApiKeyId: "key-1", actingUserId: "user-1" },
    });

    const { POST } = await import("@/app/api/automation/v1/deliveries/[deliveryId]/replay/route");
    const response = await POST(
      new NextRequest("http://localhost/api/automation/v1/deliveries/missing/replay", { method: "POST" }),
      { params: Promise.resolve({ deliveryId: "missing" }) },
    );

    expect(response.status).toBe(404);
  });
});
