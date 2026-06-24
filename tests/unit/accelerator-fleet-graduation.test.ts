import { describe, expect, it } from "vitest";
import { graduateAcceleratorPortalToAlumni } from "@/lib/accelerator/fleet-workspace/graduate";
import { createSupabaseMock, findQuery, findRpcCall } from "../helpers/supabase";

describe("accelerator fleet graduation", () => {
  it("moves an active portal into the alumni fleet and records an engagement event", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            name: "Northline Robotics",
            slug: "northline",
            fleet_id: "fleet-portfolio",
            phase: "active",
          },
          error: null,
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        const slugFilter = state.filters.find((filter) => filter.column === "slug");
        if (slugFilter?.value === "alumni") {
          return {
            data: {
              id: "fleet-alumni",
              slug: "alumni",
              name: "Alumni",
            },
            error: null,
          };
        }

        return {
          data: {
            id: "fleet-portfolio",
            slug: "portfolio",
            name: "Portfolio",
          },
          error: null,
        };
      }

      if (state.table === "engagements" && state.action === "update") {
        return { data: state.values, error: null };
      }

      return { data: null, error: null };
    });

    const result = await graduateAcceleratorPortalToAlumni({
      actorUserId: "user-1",
      db: db as never,
      portalId: "eng-1",
      tenantId: "tenant-1",
    });

    expect(result).toMatchObject({
      portalId: "eng-1",
      portalName: "Northline Robotics",
      previousFleetId: "fleet-portfolio",
      alumniFleetId: "fleet-alumni",
      alumniFleetName: "Alumni",
      alreadyInAlumni: false,
    });

    expect(
      findQuery(db.queries, "engagements", "update", (query) => (
        query.filters.some((filter) => filter.column === "tenant_id" && filter.value === "tenant-1")
        && query.filters.some((filter) => filter.column === "id" && filter.value === "eng-1")
      ))?.values,
    ).toEqual({
      fleet_id: "fleet-alumni",
    });

    expect(findRpcCall(db.rpcCalls, "insert_engagement_event")).toMatchObject({
      args: expect.objectContaining({
        p_engagement_id: "eng-1",
        p_event_type: "accelerator_portal_graduated_to_alumni",
        p_actor_id: "user-1",
        p_payload: expect.objectContaining({
          previousFleetId: "fleet-portfolio",
          previousFleetSlug: "portfolio",
          nextFleetId: "fleet-alumni",
          nextFleetSlug: "alumni",
        }),
      }),
    });
  });

  it("returns an idempotent result when the portal is already in alumni", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            name: "Northline Robotics",
            slug: "northline",
            fleet_id: "fleet-alumni",
            phase: "active",
          },
          error: null,
        };
      }

      if (state.table === "fleets" && state.action === "select") {
        return {
          data: {
            id: "fleet-alumni",
            slug: "alumni",
            name: "Alumni",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });

    const result = await graduateAcceleratorPortalToAlumni({
      actorUserId: "user-1",
      db: db as never,
      portalId: "eng-1",
      tenantId: "tenant-1",
    });

    expect(result).toMatchObject({
      portalId: "eng-1",
      previousFleetId: "fleet-alumni",
      alumniFleetId: "fleet-alumni",
      alreadyInAlumni: true,
    });
    expect(findQuery(db.queries, "engagements", "update")).toBeUndefined();
    expect(findRpcCall(db.rpcCalls, "insert_engagement_event")).toBeUndefined();
  });
});
