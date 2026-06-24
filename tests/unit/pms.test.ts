import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseMock } from "../helpers/supabase";
import { createStaticPmsClient } from "@/lib/pms/providers/static-pms";
import { runFullSync, syncBookings, syncListings } from "@/lib/pms/sync";
import { createConnection, listConnections } from "@/lib/pms/connections";
import { buildPmsClient, listSupportedProviders } from "@/lib/pms/registry";
import { createHmac } from "node:crypto";
import type { NormalizedBooking, NormalizedListing } from "@/lib/pms/types";

const TENANT_ID = "00000000-0000-0000-0000-000000000123";
const CONNECTION_ID = "00000000-0000-0000-0000-000000000999";

const SAMPLE_LISTING: NormalizedListing = {
  providerListingId: "L-1",
  title: "Fife Apartment",
  addressLine1: "10 Castle View",
  city: "Fife",
  region: "Scotland",
  country: "GB",
  postalCode: "KY16",
  bedrooms: 2,
  maxGuests: 4,
  baseCurrency: "GBP",
  status: "active",
  raw: { source: "test" },
};

const SAMPLE_BOOKING: NormalizedBooking = {
  providerBookingId: "B-1",
  providerListingId: "L-1",
  guestName: "World Cup Guest",
  guestEmail: "guest@example.invalid",
  checkIn: "2026-06-15",
  checkOut: "2026-06-20",
  guestsTotal: 3,
  status: "confirmed",
  totalAmountMinor: 200000,
  totalCurrency: "GBP",
  sourceChannel: "Airbnb",
  raw: { source: "test" },
};

describe("pms: registry", () => {
  it("supports hostaway and guesty", () => {
    const list = listSupportedProviders().sort();
    expect(list).toEqual(["guesty", "hostaway"]);
  });

  it("builds clients for both providers", () => {
    const hostaway = buildPmsClient({
      provider: "hostaway",
      credentials: { accountId: "acct", clientId: "cid", clientSecret: "csec" },
      webhookSecret: "secret",
    });
    expect(hostaway.provider).toBe("hostaway");

    const guesty = buildPmsClient({
      provider: "guesty",
      credentials: { clientId: "cid", clientSecret: "csec" },
      webhookSecret: "secret",
    });
    expect(guesty.provider).toBe("guesty");
  });

  it("rejects unsupported provider", () => {
    expect(() =>
      buildPmsClient({ provider: "mews" as never, credentials: {}, webhookSecret: "x" }),
    ).toThrow(/unsupported PMS provider/);
  });
});

describe("pms: webhook signature verification", () => {
  it("verifies HMAC-signed body", () => {
    const { client } = createStaticPmsClient({ webhookSecret: "secret" });
    const body = JSON.stringify({ event: "booking.created", booking_id: "B-1" });
    const sig = createHmac("sha256", "secret").update(body).digest("hex");
    expect(client.verifyWebhookSignature(sig, body)).toBe(true);
  });

  it("rejects an invalid signature", () => {
    const { client } = createStaticPmsClient({ webhookSecret: "secret" });
    expect(client.verifyWebhookSignature("00".repeat(32), "{}")).toBe(false);
  });
});

describe("pms: connection CRUD", () => {
  it("creates a connection and returns the record", async () => {
    const captured: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.action === "insert") {
        captured.push(state.values as Record<string, unknown>);
        return {
          data: {
            id: CONNECTION_ID,
            tenant_id: TENANT_ID,
            provider: "hostaway",
            display_name: "Santiago Hostaway",
            account_id: "acct-1",
            status: "active",
            last_sync_at: null,
            last_sync_status: null,
            metadata: {},
            created_at: "2026-04-27T20:00:00Z",
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    const conn = await createConnection({
      db: db as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      provider: "hostaway",
      displayName: "Santiago Hostaway",
      accountId: "acct-1",
      credentials: { accountId: "acct-1", clientId: "cid", clientSecret: "csec" },
      webhookSecret: "x".repeat(32),
    });

    expect(conn.id).toBe(CONNECTION_ID);
    expect(conn.provider).toBe("hostaway");
    expect(captured[0]?.webhook_secret).toMatch(/^x{32}$/);
  });

  it("lists connections scoped to the tenant", async () => {
    const db = createSupabaseMock(() => ({
      data: [
        {
          id: CONNECTION_ID,
          tenant_id: TENANT_ID,
          provider: "guesty",
          display_name: "Santiago Guesty",
          account_id: "acct-2",
          status: "active",
          last_sync_at: null,
          last_sync_status: null,
          metadata: {},
          created_at: "2026-04-27T20:00:00Z",
        },
      ],
      error: null,
    }));

    const list = await listConnections({
      db: db as unknown as SupabaseClient,
      tenantId: TENANT_ID,
    });
    expect(list).toHaveLength(1);
    expect(list[0]?.provider).toBe("guesty");
  });
});

describe("pms: sync", () => {
  it("upserts listings", async () => {
    const captured: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.action === "upsert") {
        captured.push(state.values as Record<string, unknown>);
        const rows = Array.isArray(state.values) ? state.values : [state.values];
        return { data: rows, count: rows.length, error: null };
      }
      return { data: null, error: null };
    });

    const { client } = createStaticPmsClient({
      provider: "hostaway",
      listings: [SAMPLE_LISTING],
      bookings: [],
    });

    const result = await syncListings({
      db: db as unknown as SupabaseClient,
      client,
      tenantId: TENANT_ID,
      connectionId: CONNECTION_ID,
    });

    expect(result.count).toBe(1);
    expect(captured).toHaveLength(1);
  });

  it("upserts bookings, resolving listing FK best-effort", async () => {
    const db = createSupabaseMock((state) => {
      if (state.action === "select" && state.table === "pms_listings") {
        return { data: { id: "listing-row-1" }, error: null };
      }
      if (state.action === "upsert" && state.table === "pms_bookings") {
        const rows = Array.isArray(state.values) ? state.values : [state.values];
        return { data: rows, count: rows.length, error: null };
      }
      return { data: null, error: null };
    });

    const { client } = createStaticPmsClient({
      provider: "hostaway",
      listings: [],
      bookings: [SAMPLE_BOOKING],
    });

    const result = await syncBookings({
      db: db as unknown as SupabaseClient,
      client,
      tenantId: TENANT_ID,
      connectionId: CONNECTION_ID,
    });

    expect(result.count).toBe(1);
  });

  it("runFullSync stamps last_sync_at and reports errors", async () => {
    const updates: Array<Record<string, unknown>> = [];
    const db = createSupabaseMock((state) => {
      if (state.action === "upsert") {
        const rows = Array.isArray(state.values) ? state.values : [state.values];
        return { data: rows, count: rows.length, error: null };
      }
      if (state.action === "select" && state.table === "pms_listings") {
        return { data: null, error: null };
      }
      if (state.action === "update") {
        updates.push(state.values as Record<string, unknown>);
        return { data: null, error: null };
      }
      return { data: null, error: null };
    });

    const { client } = createStaticPmsClient({
      provider: "guesty",
      listings: [SAMPLE_LISTING],
      bookings: [SAMPLE_BOOKING],
    });

    const result = await runFullSync({
      db: db as unknown as SupabaseClient,
      client,
      tenantId: TENANT_ID,
      connectionId: CONNECTION_ID,
    });

    expect(result.errors).toHaveLength(0);
    expect(result.listingsUpserted).toBe(1);
    expect(result.bookingsUpserted).toBe(1);
    expect(updates.some((u) => u.last_sync_status === "success")).toBe(true);
  });
});
