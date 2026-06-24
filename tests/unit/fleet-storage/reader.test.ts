import { describe, expect, it } from "vitest";
import { createFleetOverrideReader, loadFleetOverrides } from "@/lib/hospitality/fleet-storage/reader";
import type { FleetStorageClient } from "@/lib/hospitality/fleet-storage/types";

function createReaderDb(currentRows: unknown[], historyRows: unknown[]) {
  return {
    from(table: string) {
      const filters: Record<string, unknown> = {};

      const builder = {
        select() {
          return builder;
        },
        eq(column: string, value: unknown) {
          filters[column] = value;
          return builder;
        },
        lte(column: string, value: unknown) {
          filters[column] = value;
          return builder;
        },
        order() {
          return builder;
        },
        then(onFulfilled: (value: { data: unknown[]; error: null }) => unknown) {
          if (table === "fleet_overrides") {
            return Promise.resolve(onFulfilled({ data: currentRows, error: null }));
          }

          return Promise.resolve(onFulfilled({ data: historyRows, error: null }));
        },
      };

      return builder;
    },
  } as unknown as FleetStorageClient;
}

describe("fleet override reader", () => {
  it("returns an empty map when a fleet has no overrides yet", async () => {
    const overrides = await loadFleetOverrides({
      db: createReaderDb([], []),
      tenantId: "tenant-1",
      fleetId: "fleet-1",
    });

    expect(overrides.size).toBe(0);
  });

  it("loads current fleet overrides into the editable key map", async () => {
    const overrides = await loadFleetOverrides({
      db: createReaderDb([
        {
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.stage_labels",
          value_json: {
            proposal: "Proposal ready",
          },
        },
      ], []),
      tenantId: "tenant-1",
      fleetId: "fleet-1",
    });

    expect(overrides.get("field.fleet.stage_labels")).toMatchObject({
      proposal: "Proposal ready",
    });
  });

  it("reconstructs the pinned fleet state from history rows", async () => {
    const overrides = await loadFleetOverrides({
      db: createReaderDb([], [
        {
          id: "history-2",
          session_id: "session-2",
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.stage_labels",
          after_value_json: {
            proposal: "Proposal ready",
          },
          is_deleted: false,
          recorded_at: "2026-04-26T12:00:00.000Z",
        },
        {
          id: "history-1",
          session_id: "session-1",
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.stage_labels",
          after_value_json: {
            proposal: "Older label",
          },
          is_deleted: false,
          recorded_at: "2026-04-25T12:00:00.000Z",
        },
      ]),
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      pinAt: "2026-04-26T18:00:00.000Z",
    });

    expect(overrides.get("field.fleet.stage_labels")).toMatchObject({
      proposal: "Proposal ready",
    });
  });

  it("does not resurrect deleted historical overrides from older rows", async () => {
    const overrides = await loadFleetOverrides({
      db: createReaderDb([], [
        {
          id: "history-2",
          session_id: "session-2",
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.stage_labels",
          after_value_json: null,
          is_deleted: true,
          recorded_at: "2026-04-26T12:00:00.000Z",
        },
        {
          id: "history-1",
          session_id: "session-1",
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.stage_labels",
          after_value_json: {
            proposal: "Older label",
          },
          is_deleted: false,
          recorded_at: "2026-04-25T12:00:00.000Z",
        },
      ]),
      tenantId: "tenant-1",
      fleetId: "fleet-1",
      pinAt: "2026-04-26T18:00:00.000Z",
    });

    expect(overrides.has("field.fleet.stage_labels")).toBe(false);
  });

  it("ignores unknown fleet override rows that are no longer part of the current system", async () => {
    const overrides = await loadFleetOverrides({
      db: createReaderDb([
        {
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.legacy_blob",
          value_json: {
            proposal: "Legacy label",
          },
        },
        {
          tenant_id: "tenant-1",
          fleet_id: "fleet-1",
          ownership_key: "field.fleet.stage_labels",
          value_json: {
            proposal: "Explicit label",
          },
        },
      ], []),
      tenantId: "tenant-1",
      fleetId: "fleet-1",
    });

    expect(overrides.get("field.fleet.stage_labels")).toMatchObject({
      proposal: "Explicit label",
    });
  });

  it("caches repeated current-load reads per reader instance", async () => {
    let queries = 0;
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
            queries += 1;
            return Promise.resolve(onFulfilled({
              data: [
                {
                  ownership_key: "field.fleet.next_steps",
                  value_json: { proposal: ["Email owner"] },
                },
              ],
              error: null,
            }));
          },
        };

        return builder;
      },
    } as unknown as FleetStorageClient;

    const reader = createFleetOverrideReader(db);
    const [first, second] = await Promise.all([
      reader.loadCurrent({ tenantId: "tenant-1", fleetId: "fleet-1" }),
      reader.loadCurrent({ tenantId: "tenant-1", fleetId: "fleet-1" }),
    ]);

    expect(queries).toBe(1);
    expect(first.get("field.fleet.next_steps")).toMatchObject(
      second.get("field.fleet.next_steps") as object,
    );
  });
});
