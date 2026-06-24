import { describe, expect, it, vi } from "vitest";
import { runAuditArchive } from "@/lib/audit/archival";

type CursorRow = {
  chain_scope: string;
  archived_through_position: number;
  archived_through_hash?: string | null;
};

function makeArchiveDb(args: {
  cursors?: Record<string, CursorRow | null>;
  rowsByScope: Record<string, Array<Record<string, unknown>>>;
}) {
  const batchInserts: Record<string, unknown>[] = [];
  const cursorUpserts: Record<string, unknown>[] = [];

  const client = {
    rpc: async (fn: string, params?: Record<string, unknown>) => {
      if (fn !== "audit_load_chain_rows") {
        return { data: [], error: null };
      }

      const scope = String(params?.p_chain_scope);
      const afterPosition = Number(params?.p_after_position ?? 0);
      const limit = Number(params?.p_limit ?? 1000);
      const rows = (args.rowsByScope[scope] ?? [])
        .filter((row) => Number(row.chain_position) > afterPosition)
        .slice(0, limit);

      return { data: rows, error: null };
    },
    from(table: string) {
      if (table === "audit_archive_cursors") {
        return {
          select: () => ({
            eq(_column: string, value: unknown) {
              const scope = String(value);
              return {
                maybeSingle: async () => ({
                  data: args.cursors?.[scope] ?? null,
                  error: null,
                }),
              };
            },
          }),
          upsert: async (row: Record<string, unknown>) => {
            cursorUpserts.push(row);
            return { error: null };
          },
        };
      }

      if (table === "audit_archive_batches") {
        return {
          insert: async (row: Record<string, unknown>) => {
            batchInserts.push(row);
            return { error: null };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };

  return {
    batchInserts,
    cursorUpserts,
    client,
  };
}

describe("runAuditArchive", () => {
  it("uploads immutable batches and advances the archive cursor", async () => {
    const db = makeArchiveDb({
      rowsByScope: {
        "public.lifecycle_events": [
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
        ],
      },
    });
    const storage = {
      bucketName: "audit-bucket",
      putObject: vi.fn(async (upload: {
        objectKey: string;
        retainUntil: string;
      }) => ({
        objectKey: upload.objectKey,
        versionId: "version-1",
        etag: "etag-1",
        retainUntil: upload.retainUntil,
      })),
      getObject: vi.fn(),
    };

    const result = await runAuditArchive(db.client as never, {
      scopes: ["public.lifecycle_events"],
      now: new Date("2026-04-27T12:00:00Z"),
      batchSize: 50,
      storage,
    });

    expect(result).toMatchObject({
      processedScopes: 1,
      archivedScopes: 1,
      rowsArchived: 2,
      batchesCreated: 1,
      errors: [],
    });
    expect(storage.putObject).toHaveBeenCalledWith(expect.objectContaining({
      objectKey: expect.stringContaining("audit/public/lifecycle_events/2026/04/27/1-2-"),
      contentType: "application/json",
    }));
    expect(db.batchInserts).toHaveLength(1);
    expect(db.batchInserts[0]).toMatchObject({
      chain_scope: "public.lifecycle_events",
      bucket_name: "audit-bucket",
      row_count: 2,
      chain_position_start: 1,
      chain_position_end: 2,
      object_version_id: "version-1",
    });
    expect(db.cursorUpserts).toHaveLength(1);
    expect(db.cursorUpserts[0]).toMatchObject({
      chain_scope: "public.lifecycle_events",
      archived_through_position: 2,
      archived_through_hash: "b".repeat(64),
    });
  });
});
