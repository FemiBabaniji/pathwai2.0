import { describe, expect, it } from "vitest";
import {
  loadEngagementFleetConfigPin,
  readFleetConfigPinAt,
  setEngagementFleetConfigPin,
} from "@/lib/hospitality/fleet-storage/version-pin";
import type { FleetStorageClient } from "@/lib/hospitality/fleet-storage/types";
import { createSupabaseMock, findQuery } from "../../helpers/supabase";

describe("fleet config version pin", () => {
  it("reads a nullable pin timestamp safely", () => {
    expect(readFleetConfigPinAt({ fleet_config_pin_at: "2026-04-26T12:00:00.000Z" })).toBe(
      "2026-04-26T12:00:00.000Z",
    );
    expect(readFleetConfigPinAt({ fleet_config_pin_at: null })).toBeNull();
  });

  it("loads the pin row for an engagement", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-1",
            fleet_config_pin_at: "2026-04-26T12:00:00.000Z",
          },
        };
      }

      return { data: null };
    });

    const result = await loadEngagementFleetConfigPin({
      db: db as unknown as FleetStorageClient,
      tenantId: "tenant-1",
      engagementId: "eng-1",
    });

    expect(result?.fleet_config_pin_at).toBe("2026-04-26T12:00:00.000Z");
  });

  it("updates the engagement pin timestamp", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "update") {
        return {
          data: {
            id: "eng-1",
            tenant_id: "tenant-1",
            fleet_id: "fleet-1",
            fleet_config_pin_at: (state.values as { fleet_config_pin_at?: string | null }).fleet_config_pin_at ?? null,
          },
        };
      }

      return { data: null };
    });

    await setEngagementFleetConfigPin({
      db: db as unknown as FleetStorageClient,
      tenantId: "tenant-1",
      engagementId: "eng-1",
      pinAt: "2026-04-26T14:00:00.000Z",
    });

    expect(findQuery(db.queries, "engagements", "update")?.values).toMatchObject({
      fleet_config_pin_at: "2026-04-26T14:00:00.000Z",
    });
  });
});
