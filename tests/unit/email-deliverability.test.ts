import { beforeEach, describe, expect, it, vi } from "vitest";

const getDemoAdminClientMock = vi.fn();
const emailsSendMock = vi.fn();
const captureExceptionMock = vi.fn();

vi.mock("@/lib/supabase/admin", () => ({
  getDemoAdminClient: getDemoAdminClientMock,
}));

vi.mock("@/lib/observability/logger", () => ({
  getLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock("@/lib/observability/sentry", () => ({
  captureException: captureExceptionMock,
}));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: emailsSendMock };

    domains = {
      create: vi.fn(),
      get: vi.fn(),
      verify: vi.fn(),
    };

    webhooks = {
      verify: vi.fn(),
    };
  },
}));

function createMemoryDb() {
  const state = {
    email_suppressions: [] as Array<Record<string, unknown>>,
    email_suppression_audit_events: [] as Array<Record<string, unknown>>,
    email_delivery_events: [] as Array<Record<string, unknown>>,
    email_reputation_daily: [] as Array<Record<string, unknown>>,
    email_sending_domains: [] as Array<Record<string, unknown>>,
  };

  let idCounter = 1;

  function nextId(prefix: string) {
    const id = `${prefix}-${idCounter}`;
    idCounter += 1;
    return id;
  }

  function withDefaults(table: keyof typeof state, row: Record<string, unknown>) {
    const now = new Date().toISOString();
    if (table === "email_suppressions") {
      return {
        id: row.id ?? nextId("suppression"),
        suppressed_at: row.suppressed_at ?? now,
        created_at: row.created_at ?? now,
        updated_at: row.updated_at ?? now,
        is_active: row.is_active ?? true,
        metadata: row.metadata ?? {},
        bounce_count: row.bounce_count ?? 0,
        ...row,
      };
    }

    if (table === "email_suppression_audit_events") {
      return {
        id: row.id ?? nextId("audit"),
        created_at: row.created_at ?? now,
        snapshot: row.snapshot ?? {},
        ...row,
      };
    }

    if (table === "email_delivery_events") {
      return {
        id: row.id ?? nextId("event"),
        tags: row.tags ?? {},
        payload: row.payload ?? {},
        ...row,
      };
    }

    if (table === "email_reputation_daily") {
      return {
        id: row.id ?? nextId("reputation"),
        details: row.details ?? {},
        ...row,
      };
    }

    return {
      id: row.id ?? nextId("row"),
      ...row,
    };
  }

  function matches(row: Record<string, unknown>, filters: Array<{ type: "eq" | "in" | "gte"; column: string; value: unknown }>) {
    return filters.every((filter) => {
      const value = row[filter.column];
      if (filter.type === "eq") {
        return value === filter.value;
      }
      if (filter.type === "in") {
        return Array.isArray(filter.value) && filter.value.includes(value);
      }
      if (filter.type === "gte") {
        return typeof value === "string" && typeof filter.value === "string" && value >= filter.value;
      }
      return true;
    });
  }

  function buildSelect(table: keyof typeof state) {
    const filters: Array<{ type: "eq" | "in" | "gte"; column: string; value: unknown }> = [];
    let limitValue: number | null = null;
    let orderValue: { column: string; ascending: boolean } | null = null;

    const run = () => {
      let rows = state[table].filter((row) => matches(row, filters));
      if (orderValue) {
        const order = orderValue;
        rows = [...rows].sort((left, right) => {
          const leftValue = String(left[order.column] ?? "");
          const rightValue = String(right[order.column] ?? "");
          return order.ascending
            ? leftValue.localeCompare(rightValue)
            : rightValue.localeCompare(leftValue);
        });
      }
      if (typeof limitValue === "number") {
        rows = rows.slice(0, limitValue);
      }
      return rows;
    };

    const chain = {
      eq(column: string, value: unknown) {
        filters.push({ type: "eq", column, value });
        return chain;
      },
      in(column: string, value: unknown[]) {
        filters.push({ type: "in", column, value });
        return chain;
      },
      gte(column: string, value: unknown) {
        filters.push({ type: "gte", column, value });
        return chain;
      },
      order(column: string, options?: { ascending?: boolean }) {
        orderValue = { column, ascending: options?.ascending !== false };
        return chain;
      },
      limit(value: number) {
        limitValue = value;
        return chain;
      },
      async maybeSingle() {
        const rows = run();
        return { data: rows[0] ?? null, error: null };
      },
      async single() {
        const rows = run();
        return rows[0]
          ? { data: rows[0], error: null }
          : { data: null, error: { message: "Not found" } };
      },
      then(onFulfilled: (value: { data: Record<string, unknown>[]; error: null }) => unknown) {
        return Promise.resolve({ data: run(), error: null }).then(onFulfilled);
      },
    };

    return chain;
  }

  function buildInsert(table: keyof typeof state, values: Record<string, unknown> | Record<string, unknown>[]) {
    const inserted = (Array.isArray(values) ? values : [values]).map((value) => {
      const row = withDefaults(table, value);
      state[table].push(row);
      return row;
    });

    const chain = {
      select() {
        return {
          async single() {
            return { data: inserted[0] ?? null, error: null };
          },
        };
      },
      then(onFulfilled: (value: { data: Record<string, unknown>[]; error: null }) => unknown) {
        return Promise.resolve({ data: inserted, error: null }).then(onFulfilled);
      },
    };

    return chain;
  }

  function buildUpdate(table: keyof typeof state, values: Record<string, unknown>) {
    const filters: Array<{ column: string; value: unknown }> = [];

    const applyUpdate = () => {
      const rows = state[table].filter((row) => filters.every((filter) => row[filter.column] === filter.value));
      for (const row of rows) {
        Object.assign(row, values, { updated_at: new Date().toISOString() });
      }
      return rows;
    };

    const chain = {
      eq(column: string, value: unknown) {
        filters.push({ column, value });
        return chain;
      },
      select() {
        return {
          async single() {
            const rows = applyUpdate();
            return rows[0]
              ? { data: rows[0], error: null }
              : { data: null, error: { message: "Not found" } };
          },
        };
      },
      then(onFulfilled: (value: { data: Record<string, unknown>[]; error: null }) => unknown) {
        return Promise.resolve({ data: applyUpdate(), error: null }).then(onFulfilled);
      },
    };

    return chain;
  }

  const client = {
    from(tableName: string) {
      const table = tableName as keyof typeof state;
      return {
        select: () => buildSelect(table),
        insert: (values: Record<string, unknown> | Record<string, unknown>[]) => buildInsert(table, values),
        update: (values: Record<string, unknown>) => buildUpdate(table, values),
        async upsert(values: Record<string, unknown> | Record<string, unknown>[]) {
          const rows = Array.isArray(values) ? values : [values];
          for (const row of rows) {
            const existing = state[table].find((candidate) => (
              candidate.provider === row.provider
              && candidate.event_type === row.event_type
              && candidate.provider_message_id === row.provider_message_id
              && candidate.recipient_email === row.recipient_email
            ));

            if (existing) {
              Object.assign(existing, row);
            } else {
              state[table].push(withDefaults(table, row));
            }
          }

          return { data: rows, error: null };
        },
      };
    },
  };

  return { client, state };
}

describe("email deliverability", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.RESEND_API_KEY = "re_test";
  });

  it("suppresses hard bounces and aborts subsequent sends before the provider call", async () => {
    const { client, state } = createMemoryDb();
    getDemoAdminClientMock.mockReturnValue(client);
    emailsSendMock.mockResolvedValue({ data: { id: "provider-msg-1" }, error: null });

    const { processResendWebhookEvent } = await import("@/lib/email/bounces");
    const { sendManagedEmail } = await import("@/lib/email/client");

    await processResendWebhookEvent(client as never, {
      type: "email.bounced",
      created_at: "2026-04-27T12:00:00.000Z",
      data: {
        email_id: "provider-msg-1",
        created_at: "2026-04-27T11:59:00.000Z",
        from: "Acme <noreply@mailer.acme.test>",
        to: ["bounce@example.com"],
        subject: "Hello",
        tags: {
          tenant_id: "tenant-1",
        },
        bounce: {
          type: "Permanent",
          subType: "General",
          message: "Recipient does not exist",
        },
      },
    } as never);

    expect(state.email_suppressions).toHaveLength(1);
    expect(state.email_suppression_audit_events).toHaveLength(1);

    const result = await sendManagedEmail({
      tenantId: "tenant-1",
      from: "Acme <noreply@mailer.acme.test>",
      to: "bounce@example.com",
      subject: "Follow-up",
      html: "<p>hello</p>",
    });

    expect(result).toMatchObject({
      success: false,
      suppressedRecipients: ["bounce@example.com"],
    });
    expect(emailsSendMock).not.toHaveBeenCalled();
  });

  it("fails email delivery when Resend is not configured unless dry-run is explicitly enabled", async () => {
    delete process.env.RESEND_API_KEY;
    delete process.env.ALLOW_EMAIL_DRY_RUN;

    const { sendManagedEmail } = await import("@/lib/email/client");
    const result = await sendManagedEmail({
      to: "founder@example.com",
      subject: "Campaign",
      html: "<p>Hello</p>",
    });

    expect(result).toMatchObject({
      success: false,
      error: "RESEND_API_KEY is not configured",
    });
    expect(emailsSendMock).not.toHaveBeenCalled();
  });

  it("keeps the old dry-run path available behind an explicit env flag", async () => {
    delete process.env.RESEND_API_KEY;
    process.env.ALLOW_EMAIL_DRY_RUN = "true";

    const { sendManagedEmail } = await import("@/lib/email/client");
    const result = await sendManagedEmail({
      to: "founder@example.com",
      subject: "Campaign",
      html: "<p>Hello</p>",
    });

    expect(result).toMatchObject({
      success: true,
      providerMessageId: null,
      dryRun: true,
    });
    expect(emailsSendMock).not.toHaveBeenCalled();
  });

  it("writes audit rows when a suppression is removed", async () => {
    const { client, state } = createMemoryDb();
    const { addEmailSuppression, removeEmailSuppression } = await import("@/lib/email/suppression");

    const suppression = await addEmailSuppression(client as never, {
      tenantId: "tenant-1",
      email: "client@example.com",
      reason: "manual",
      actorUserId: "user-1",
      justification: "Manual hold",
    });

    await removeEmailSuppression(client as never, {
      tenantId: "tenant-1",
      suppressionId: suppression.id,
      actorUserId: "user-1",
      justification: "Mailbox corrected",
    });

    expect(state.email_suppression_audit_events.map((row) => row.action)).toEqual([
      "added",
      "removed",
    ]);
  });

  it("alerts engineering when reputation drops below threshold", async () => {
    const { client, state } = createMemoryDb();
    state.email_delivery_events.push(
      {
        tenant_id: "tenant-1",
        event_type: "email.sent",
        provider_message_id: "m-1",
        recipient_email: "a@example.com",
        event_created_at: "2026-04-27T10:00:00.000Z",
      },
      {
        tenant_id: "tenant-1",
        event_type: "email.sent",
        provider_message_id: "m-2",
        recipient_email: "b@example.com",
        event_created_at: "2026-04-27T10:01:00.000Z",
      },
      {
        tenant_id: "tenant-1",
        event_type: "email.bounced",
        provider_message_id: "m-1",
        recipient_email: "a@example.com",
        event_created_at: "2026-04-27T10:02:00.000Z",
      },
    );

    const { runEmailReputationCheck } = await import("@/lib/email/reputation");
    const result = await runEmailReputationCheck(client as never, {
      now: new Date("2026-04-27T12:00:00.000Z"),
      lookbackHours: 24,
    });

    expect(result.alertsTriggered).toBe(1);
    expect(captureExceptionMock).toHaveBeenCalledTimes(1);
    expect(state.email_reputation_daily).toHaveLength(1);
  });
});
