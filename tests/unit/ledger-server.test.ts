import { describe, expect, it, vi } from "vitest";
import { recordSlotValue } from "@/lib/ledger/server";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("ledger server compatibility", () => {
  it("falls back to direct slot inserts when the ledger RPC is not executable", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: {
            tenant_id: "tenant-1",
          },
          error: null,
        };
      }

      if (state.table === "engagement_slot_values" && state.action === "insert") {
        return {
          data: {
            id: "slot-1",
            status: "active",
          },
          error: null,
        };
      }

      return { data: null, error: null };
    });
    db.rpc = vi.fn().mockResolvedValue({
      data: null,
      error: {
        message: "permission denied for function ledger_record_slot_value",
      },
    });

    const result = await recordSlotValue(db as never, {
      engagementId: "eng-1",
      slotKey: "owner.name",
      valueJson: { value: "Fife Owner" },
      valueSummary: "Fife Owner",
      sourceType: "api",
      sourceRef: "owner_intake",
    });

    expect(result).toMatchObject({
      slot_value_id: "slot-1",
      status: "active",
      superseded_value_id: null,
    });
    expect(findQuery(db.queries, "engagement_slot_values", "insert")).toBeTruthy();
  });
});
