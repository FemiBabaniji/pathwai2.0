import { describe, expect, it, vi } from "vitest";
import { loadOperatorWorkspacePortalsAndEvents } from "@/lib/accelerator/operator-workspace/load-helpers";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

vi.mock("@/lib/accelerator/portal-state-access", () => ({
  loadPortalStateForViewer: ({ portalState }: { portalState: unknown }) => portalState,
}));

describe("operator workspace load helpers", () => {
  it("loads founder help request events and normalizes them into operator activity", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [{
            id: "portal-1",
            slug: "atlas-health",
            name: "Atlas Health",
            updated_at: "2026-05-13T10:00:00.000Z",
            portal_state: { founder: { name: "Jordan Lee" } },
            portal_state_gated: null,
            share_token: null,
            share_token_expires_at: null,
            share_token_revoked_at: null,
          }],
          error: null,
        };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return {
          data: [{
            engagement_id: "portal-1",
            event_type: "founder_requested_help",
            created_at: "2026-05-13T11:00:00.000Z",
            payload: {
              requestTitle: "Need introductions",
              requestDescription: "Warm intros to Toronto fintech angels.",
            },
          }],
          error: null,
        };
      }

      return { data: [], error: null };
    });

    const result = await loadOperatorWorkspacePortalsAndEvents({
      db: db as never,
      tenantId: "tenant-1",
    });

    expect(findQuery(db.queries, "engagement_events", "select", (query) => query.filters.some((filter) => (
      filter.op === "in"
      && filter.column === "event_type"
      && Array.isArray(filter.value)
      && (filter.value as unknown[]).includes("founder_requested_help")
    )))).toBeTruthy();

    expect(result.normalizedEvents).toEqual([{
      portalId: "portal-1",
      eventType: "founder_context_submitted",
      createdAt: "2026-05-13T11:00:00.000Z",
      payload: {
        requestTitle: "Need introductions",
        requestDescription: "Warm intros to Toronto fintech angels.",
        originalEventType: "founder_requested_help",
        summary: "Need introductions",
      },
    }]);
  });
});
