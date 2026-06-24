import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

const requireTenantRequestRoleMock = vi.fn();

vi.mock("@/lib/tenant/auth", () => ({
  requireTenantRequestRole: requireTenantRequestRoleMock,
}));

describe("fleet config route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
  });

  it("returns current overrides and audit rows for a fleet", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-1",
            tenant_id: "tenant-1",
          },
        };
      }

      if (state.table === "fleet_overrides" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-1",
              ownership_key: "field.fleet.stage_labels",
              value_json: {
                proposal: "Proposal ready",
              },
            },
          ],
        };
      }

      if (state.table === "fleet_override_audit_events" && state.action === "select") {
        return {
          data: [
            {
              id: "audit-1",
              session_id: "session-1",
              tenant_id: "tenant-1",
              fleet_id: "fleet-1",
              event_code: "fleet_config_change",
              diff_json: [
                {
                  ownershipKey: "field.fleet.stage_labels",
                  before: null,
                  after: { proposal: "Proposal ready" },
                },
              ],
              actor_id: "user-1",
              created_at: "2026-04-26T12:00:00.000Z",
            },
          ],
        };
      }

      return { data: null };
    });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        tenant: { id: "tenant-1" },
        supabase,
      },
    });

    const { GET } = await import("@/app/api/fleet-config/route");
    const response = await GET(
      new NextRequest("http://localhost/api/fleet-config?fleetId=fleet-1"),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      fleetId: "fleet-1",
      overrides: {
        "field.fleet.stage_labels": {
          proposal: "Proposal ready",
        },
      },
      audit: [
        expect.objectContaining({
          sessionId: "session-1",
          eventCode: "fleet_config_change",
        }),
      ],
    });
  });

  it("writes a single override through the route PATCH contract", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-1",
            tenant_id: "tenant-1",
          },
        };
      }

      if (state.table === "fleet_overrides" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-1",
              ownership_key: "field.fleet.next_steps",
              value_json: {
                proposal: ["Review proposal"],
              },
            },
          ],
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({
      data: {
        sessionId: "session-1",
        auditEventId: "audit-1",
      },
      error: null,
    });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        tenant: { id: "tenant-1" },
        supabase,
      },
    });

    const { PATCH } = await import("@/app/api/fleet-config/route");
    const response = await PATCH(new NextRequest("http://localhost/api/fleet-config", {
      method: "PATCH",
      body: JSON.stringify({
        fleetId: "fleet-1",
        ownershipKey: "field.fleet.next_steps",
        value: {
          proposal: ["Review proposal"],
        },
      }),
    }));

    expect(response.status).toBe(200);
    expect(supabase.rpc).toHaveBeenCalledWith("apply_fleet_override_session", expect.objectContaining({
      p_fleet_id: "fleet-1",
      p_tenant_id: "tenant-1",
      p_changes: [
        expect.objectContaining({
          ownershipKey: "field.fleet.next_steps",
        }),
      ],
    }));
    expect(findQuery(supabase.queries, "fleet_overrides", "select")).toBeTruthy();
  });

  it("writes per-key lifecycle changes through the route POST contract", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-1",
            tenant_id: "tenant-1",
          },
        };
      }

      if (state.table === "fleet_overrides" && state.action === "select") {
        return {
          data: [
            {
              tenant_id: "tenant-1",
              fleet_id: "fleet-1",
              ownership_key: "field.fleet.stage_labels",
              value_json: {
                proposal: "Proposal ready",
              },
            },
          ],
        };
      }

      return { data: null };
    });
    supabase.rpc = vi.fn().mockResolvedValue({
      data: {
        sessionId: "session-2",
        auditEventId: "audit-2",
      },
      error: null,
    });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        tenant: { id: "tenant-1" },
        supabase,
      },
    });

    const { POST } = await import("@/app/api/fleet-config/route");
    const response = await POST(new NextRequest("http://localhost/api/fleet-config", {
      method: "POST",
      body: JSON.stringify({
        fleetId: "fleet-1",
        changes: [
          {
            ownershipKey: "field.fleet.stage_labels",
            value: {
              proposal: "Proposal ready",
            },
          },
          {
            ownershipKey: "field.fleet.next_steps",
            clear: true,
          },
        ],
      }),
    }));

    expect(response.status).toBe(200);
    expect(supabase.rpc).toHaveBeenCalledWith("apply_fleet_override_session", expect.objectContaining({
      p_changes: [
        expect.objectContaining({ ownershipKey: "field.fleet.stage_labels" }),
        expect.objectContaining({ ownershipKey: "field.fleet.next_steps", clear: true }),
      ],
    }));
  });

  it("rejects non-fleet ownership keys through the route", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-1",
            tenant_id: "tenant-1",
          },
        };
      }

      return { data: null };
    });

    requireTenantRequestRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        tenant: { id: "tenant-1" },
        supabase,
      },
    });

    const { PATCH } = await import("@/app/api/fleet-config/route");
    const response = await PATCH(new NextRequest("http://localhost/api/fleet-config", {
      method: "PATCH",
      body: JSON.stringify({
        fleetId: "fleet-1",
        ownershipKey: "field.portal.document_groups",
        value: {},
      }),
    }));

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      key: "field.portal.document_groups",
    });
  });
});
