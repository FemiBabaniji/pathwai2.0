import { describe, expect, it } from "vitest";
import { HOSPITALITY_AUDIENCES } from "@/lib/hospitality/scope/audience";
import { resolveFleetWorkspaceRoute } from "@/lib/hospitality/fleet-workspace/selectors";

describe("fleet workspace route resolution", () => {
  it("resolves every audience slug onto the fleet workspace surface", () => {
    for (const audience of HOSPITALITY_AUDIENCES) {
      expect(resolveFleetWorkspaceRoute(audience)).toEqual({
        kind: "audience",
        audience,
      });
    }
  });

  it("moves legacy room-type slugs under room-types", () => {
    expect(resolveFleetWorkspaceRoute("sales")).toEqual({
      kind: "room_type",
      href: "/dashboard/room-types/sales",
    });
  });

  it("404s unknown fleet slugs", () => {
    expect(resolveFleetWorkspaceRoute("guests")).toEqual({ kind: "not_found" });
    expect(resolveFleetWorkspaceRoute("wat")).toEqual({ kind: "not_found" });
  });
});
