import { beforeEach, describe, expect, it, vi } from "vitest";
import { checkAutomationRateLimit } from "@/lib/automation-rate-limit";

type UpsertArgs = { row: Record<string, unknown>; opts: unknown };

function makeDb(initialCounts: Record<string, number>) {
  const upserts: UpsertArgs[] = [];
  return {
    upserts,
    client: {
      from(table: string) {
        return {
          select: () => ({
            eq(_col: string, _val: unknown) {
              return this;
            },
            maybeSingle: async () => {
              void table;
              const count = initialCounts[table] ?? null;
              if (count == null) return { data: null, error: null };
              return { data: { count }, error: null };
            },
          }),
          upsert: (row: Record<string, unknown>, opts: unknown) => {
            upserts.push({ row, opts });
            return Promise.resolve({ error: null });
          },
        };
      },
    },
  };
}

describe("checkAutomationRateLimit", () => {
  beforeEach(() => {
    delete process.env.AUTOMATION_RATELIMIT_BULK_REQUEST;
  });

  it("allows first request in window and records usage", async () => {
    const db = makeDb({});
    const result = await checkAutomationRateLimit({
      db: db.client as never,
      tenantId: "tenant-1",
      automationAccountId: "auto-1",
      bucket: "bulk_request",
      now: new Date("2026-04-20T00:00:00Z"),
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.remaining).toBe(9);
      expect(result.limit).toBe(10);
    }
    expect(db.upserts).toHaveLength(1);
    expect(db.upserts[0].row.count).toBe(1);
  });

  it("rejects when increment would exceed bucket", async () => {
    const db = makeDb({ automation_rate_limits: 1000 });
    const result = await checkAutomationRateLimit({
      db: db.client as never,
      tenantId: "tenant-1",
      automationAccountId: "auto-1",
      bucket: "bulk_items",
      increment: 1,
      now: new Date("2026-04-20T00:00:00Z"),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.bucket).toBe("bulk_items");
      expect(result.retryAfterSeconds).toBeGreaterThan(0);
    }
  });

  it("respects environment overrides", async () => {
    process.env.AUTOMATION_RATELIMIT_BULK_REQUEST = "2/60";
    const db = makeDb({ automation_rate_limits: 2 });
    const result = await checkAutomationRateLimit({
      db: db.client as never,
      tenantId: "tenant-1",
      automationAccountId: "auto-1",
      bucket: "bulk_request",
      now: new Date("2026-04-20T00:00:00Z"),
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.limit).toBe(2);
    }
    vi.unstubAllEnvs();
  });
});
