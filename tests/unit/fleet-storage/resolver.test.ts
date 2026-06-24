import { describe, expect, it } from "vitest";
import { resolveLayeredWithFleetOverrides } from "@/lib/hospitality/scope/resolver";
import type { FleetStorageClient } from "@/lib/hospitality/fleet-storage/types";

describe("fleet override resolver", () => {
  it("applies persisted fleet overrides between template and portal layers", async () => {
    const db = {
      from() {
        const builder = {
          select() {
            return builder;
          },
          eq() {
            return builder;
          },
          then(onFulfilled: (value: { data: unknown[]; error: null }) => unknown) {
            return Promise.resolve(onFulfilled({
              data: [
                {
                  ownership_key: "field.fleet.stage_labels",
                  value_json: {
                    proposal: "Proposal ready",
                  },
                },
              ],
              error: null,
            }));
          },
        };

        return builder;
      },
    } as unknown as FleetStorageClient;

    const result = await resolveLayeredWithFleetOverrides<{
      policy: Record<string, string>;
    }>({
      db,
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      ownershipKeyByField: {
        policy: "field.fleet.stage_labels",
      },
      layers: {
        template: {
          policy: {
            value: { proposal: "Template policy" },
            scope: "template",
            locked: false,
            derived: false,
          },
        },
      },
    });

    expect(result.value.policy).toMatchObject({ proposal: "Proposal ready" });
    expect(result.provenance.policy?.scope).toBe("fleet");
  });

  it("keeps an explicit fleet layer value over the persisted fallback", async () => {
    const db = {
      from() {
        const builder = {
          select() {
            return builder;
          },
          eq() {
            return builder;
          },
          then(onFulfilled: (value: { data: unknown[]; error: null }) => unknown) {
            return Promise.resolve(onFulfilled({
              data: [
                {
                  ownership_key: "field.fleet.stage_labels",
                  value_json: {
                    proposal: "Persisted policy",
                  },
                },
              ],
              error: null,
            }));
          },
        };

        return builder;
      },
    } as unknown as FleetStorageClient;

    const result = await resolveLayeredWithFleetOverrides<{
      policy: Record<string, string>;
    }>({
      db,
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      ownershipKeyByField: {
        policy: "field.fleet.stage_labels",
      },
      layers: {
        fleet: {
          policy: {
            value: { proposal: "Draft fleet policy" },
            scope: "fleet",
            locked: false,
            derived: false,
          },
        },
      },
    });

    expect(result.value.policy).toMatchObject({ proposal: "Draft fleet policy" });
  });
});
