import { describe, expect, it } from "vitest";
import { loadAuditChainRows, verifyAllAuditChains } from "@/lib/audit/chain";

describe("audit chain helpers", () => {
  it("maps audit rows returned from the database rpc", async () => {
    const client = {
      rpc: async (fn: string) => {
        expect(fn).toBe("audit_load_chain_rows");
        return {
          data: [
            {
              row_id: "event-1",
              occurred_at: "2026-04-27T00:00:00.000000Z",
              chain_position: 1,
              previous_hash: "0".repeat(64),
              row_hash: "a".repeat(64),
              row_json: {
                event_code: "phase_changed",
              },
            },
          ],
          error: null,
        };
      },
    };

    const rows = await loadAuditChainRows(client, {
      scope: "public.lifecycle_events",
      afterPosition: 0,
      limit: 10,
    });

    expect(rows).toEqual([
      {
        rowId: "event-1",
        occurredAt: "2026-04-27T00:00:00.000000Z",
        chainPosition: 1,
        previousHash: "0".repeat(64),
        rowHash: "a".repeat(64),
        rowJson: {
          event_code: "phase_changed",
        },
      },
    ]);
  });

  it("aggregates verification issues across scopes", async () => {
    const client = {
      rpc: async (_fn: string, args?: Record<string, unknown>) => ({
        data:
          args?.p_chain_scope === "public.stage_transitions"
            ? [
                {
                  row_id: "transition-2",
                  chain_position: 2,
                  mismatch_reason: "row_hash_mismatch",
                  stored_hash: "b".repeat(64),
                  expected_hash: "c".repeat(64),
                  stored_previous_hash: "a".repeat(64),
                  expected_previous_hash: "a".repeat(64),
                },
              ]
            : [],
        error: null,
      }),
    };

    const issues = await verifyAllAuditChains(client, [
      "public.lifecycle_events",
      "public.stage_transitions",
    ]);

    expect(issues).toEqual([
      {
        scope: "public.stage_transitions",
        rowId: "transition-2",
        chainPosition: 2,
        mismatchReason: "row_hash_mismatch",
        storedHash: "b".repeat(64),
        expectedHash: "c".repeat(64),
        storedPreviousHash: "a".repeat(64),
        expectedPreviousHash: "a".repeat(64),
      },
    ]);
  });
});
