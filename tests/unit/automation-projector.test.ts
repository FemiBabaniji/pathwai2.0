import { describe, expect, it } from "vitest";
import { queueAutomationDeliveriesForEngagementEvent } from "@/lib/automation-events/projector";

type Upsert = { rows: unknown; opts: unknown };

function makeDb(options: {
  engagement: { id: string; tenant_id: string | null; slug: string | null; name: string | null; phase: string | null };
  subscriptions: Array<{ id: string; tenant_id: string; created_at: string; events: string[] }>;
  upserts: Upsert[];
}) {
  return {
    from(table: string) {
      const api: Record<string, unknown> = {};
      api.select = () => api;
      api.eq = () => api;
      api.in = () => api;

      if (table === "engagements") {
        api.then = (resolved: (v: unknown) => unknown) =>
          Promise.resolve({ data: [options.engagement], error: null }).then(resolved);
      } else if (table === "automation_webhook_subscriptions") {
        const rows = options.subscriptions.map((s) => ({
          id: s.id,
          tenant_id: s.tenant_id,
          automation_account_id: "auto-1",
          target_url: "https://example.com",
          secret_encrypted: "enc",
          events: s.events,
          status: "active",
          last_success_at: null,
          last_error: null,
          created_at: s.created_at,
          updated_at: s.created_at,
        }));
        api.then = (resolved: (v: unknown) => unknown) =>
          Promise.resolve({ data: rows, error: null }).then(resolved);
      } else if (table === "automation_webhook_deliveries") {
        api.upsert = (rows: unknown, opts: unknown) => {
          options.upserts.push({ rows, opts });
          return Promise.resolve({ error: null });
        };
      }
      return api;
    },
  } as never;
}

describe("projector: new event types", () => {
  it("maps stage_suggestion_promoted to room.stage.promoted and enqueues matching subscriptions", async () => {
    const upserts: Upsert[] = [];
    const db = makeDb({
      engagement: { id: "eng-1", tenant_id: "tenant-1", slug: "room-a", name: "Room A", phase: "proposal" },
      subscriptions: [{ id: "sub-1", tenant_id: "tenant-1", created_at: "2026-04-19T00:00:00Z", events: ["room.stage.promoted"] }],
      upserts,
    });

    const result = await queueAutomationDeliveriesForEngagementEvent(db, {
      id: "evt-1",
      engagement_id: "eng-1",
      event_type: "stage_suggestion_promoted",
      payload: {
        signalId: "sig-1",
        fromPhase: "qualification",
        toPhase: "proposal",
        reason: "high buyer intent",
      },
      sequence: 42,
      created_at: "2026-04-20T00:00:00Z",
    });

    expect(result.eventType).toBe("room.stage.promoted");
    expect(result.queuedDeliveries).toBe(1);
    expect(upserts).toHaveLength(1);
    const rows = upserts[0].rows as Array<Record<string, unknown>>;
    expect(rows[0].event_type).toBe("room.stage.promoted");
  });

  it("projects portal_viewed only when isFirstView is true", async () => {
    const upserts: Upsert[] = [];
    const db = makeDb({
      engagement: { id: "eng-1", tenant_id: "tenant-1", slug: "room-a", name: "Room A", phase: "proposal" },
      subscriptions: [{ id: "sub-1", tenant_id: "tenant-1", created_at: "2026-04-19T00:00:00Z", events: ["room.portal.accessed"] }],
      upserts,
    });

    const firstView = await queueAutomationDeliveriesForEngagementEvent(db, {
      id: "evt-first",
      engagement_id: "eng-1",
      event_type: "portal_viewed",
      payload: { viewerToken: "abc12345", isFirstView: true },
      sequence: 1,
      created_at: "2026-04-20T00:00:00Z",
    });
    expect(firstView.eventType).toBe("room.portal.accessed");
    expect(firstView.queuedDeliveries).toBe(1);

    upserts.length = 0;

    const repeatView = await queueAutomationDeliveriesForEngagementEvent(db, {
      id: "evt-again",
      engagement_id: "eng-1",
      event_type: "portal_viewed",
      payload: { viewerToken: "abc12345", isFirstView: false },
      sequence: 2,
      created_at: "2026-04-20T00:01:00Z",
    });
    expect(repeatView.queuedDeliveries).toBe(0);
    expect(repeatView.eventType).toBeNull();
    expect(upserts).toHaveLength(0);
  });
});
