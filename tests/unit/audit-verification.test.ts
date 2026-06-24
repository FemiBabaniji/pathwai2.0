import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { buildAuditArchiveDocument, serializeAuditArchiveDocument } from "@/lib/audit/archival";
import { runAuditVerification } from "@/lib/audit/verification";

function makeVerificationDb(args: {
  chainIssues?: Record<string, Array<Record<string, unknown>>>;
  rowsByScope: Record<string, Array<Record<string, unknown>>>;
  archiveBatches: Array<Record<string, unknown>>;
}) {
  const alertInserts: Array<Record<string, unknown>> = [];

  const client = {
    rpc: async (fn: string, params?: Record<string, unknown>) => {
      if (fn === "audit_verify_chain_scope") {
        const scope = String(params?.p_chain_scope);
        return {
          data: args.chainIssues?.[scope] ?? [],
          error: null,
        };
      }

      if (fn === "audit_load_chain_rows") {
        const scope = String(params?.p_chain_scope);
        const afterPosition = Number(params?.p_after_position ?? 0);
        const limit = Number(params?.p_limit ?? 1000);
        const rows = (args.rowsByScope[scope] ?? [])
          .filter((row) => Number(row.chain_position) > afterPosition)
          .slice(0, limit);
        return {
          data: rows,
          error: null,
        };
      }

      return {
        data: [],
        error: null,
      };
    },
    from(table: string) {
      if (table === "audit_archive_batches") {
        return {
          select: () => ({
            order() {
              return this;
            },
            limit() {
              return Promise.resolve({
                data: args.archiveBatches,
                error: null,
              });
            },
          }),
        };
      }

      if (table === "audit_verification_alerts") {
        return {
          insert: async (rows: Record<string, unknown>[]) => {
            alertInserts.push(...rows);
            return { error: null };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };

  return {
    alertInserts,
    client,
  };
}

describe("runAuditVerification", () => {
  it("records chain and archive mismatch alerts", async () => {
    const liveRows = [
      {
        row_id: "event-1",
        occurred_at: "2026-04-27T00:00:00.000000Z",
        chain_position: 1,
        previous_hash: "0".repeat(64),
        row_hash: "a".repeat(64),
        row_json: { event_code: "created" },
      },
      {
        row_id: "event-2",
        occurred_at: "2026-04-27T00:05:00.000000Z",
        chain_position: 2,
        previous_hash: "a".repeat(64),
        row_hash: "b".repeat(64),
        row_json: { event_code: "advanced" },
      },
    ];
    const archivedBody = serializeAuditArchiveDocument(buildAuditArchiveDocument({
      scope: "public.lifecycle_events",
      exportedAt: "2026-04-27T12:00:00.000Z",
      rows: [
        {
          rowId: "event-1",
          occurredAt: "2026-04-27T00:00:00.000000Z",
          chainPosition: 1,
          previousHash: "0".repeat(64),
          rowHash: "a".repeat(64),
          rowJson: { event_code: "created" },
        },
        {
          rowId: "event-2",
          occurredAt: "2026-04-27T00:05:00.000000Z",
          chainPosition: 2,
          previousHash: "a".repeat(64),
          rowHash: "b".repeat(64),
          rowJson: { event_code: "stale_value" },
        },
      ],
    }));
    const archivedPayloadSha256 = createHash("sha256").update(archivedBody).digest("hex");
    const db = makeVerificationDb({
      chainIssues: {
        "public.lifecycle_events": [
          {
            row_id: "event-2",
            chain_position: 2,
            mismatch_reason: "row_hash_mismatch",
            stored_hash: "b".repeat(64),
            expected_hash: "c".repeat(64),
            stored_previous_hash: "a".repeat(64),
            expected_previous_hash: "a".repeat(64),
          },
        ],
      },
      rowsByScope: {
        "public.lifecycle_events": liveRows,
      },
      archiveBatches: [
        {
          id: "batch-1",
          chain_scope: "public.lifecycle_events",
          object_key: "audit/public/lifecycle_events/2026/04/27/1-2-abc.json",
          object_version_id: "version-1",
          row_count: 2,
          chain_position_start: 1,
          chain_position_end: 2,
          payload_sha256: archivedPayloadSha256,
        },
      ],
    });
    const storage = {
      bucketName: "audit-bucket",
      async getObject() {
        return {
          body: archivedBody,
          versionId: "version-1",
        };
      },
      async putObject() {
        throw new Error("not used");
      },
    };

    const result = await runAuditVerification(db.client as never, {
      scopes: ["public.lifecycle_events"],
      maxBatches: 10,
      storage,
    });

    expect(result).toMatchObject({
      checkedScopes: 1,
      checkedBatches: 1,
      chainIssues: 1,
      archiveIssues: 1,
      alertsRecorded: 2,
      passed: false,
    });
    expect(db.alertInserts.map((row) => row.alert_type)).toEqual([
      "row_hash_mismatch",
      "archive_payload_mismatch",
    ]);
  });
});
