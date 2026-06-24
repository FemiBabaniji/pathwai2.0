import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseMock } from "../helpers/supabase";
import { runSubjectDeletion } from "@/lib/privacy/deletion";
import { runSubjectExport } from "@/lib/privacy/export";
import { recordConsent, listSubjectConsents } from "@/lib/privacy/consent";
import {
  createDataSubjectRequest,
  listDataSubjectRequests,
  updateDataSubjectRequest,
} from "@/lib/privacy/requests";

const TENANT_ID = "00000000-0000-0000-0000-000000000123";
const REQUEST_ROW = {
  id: "req-1",
  tenant_id: TENANT_ID,
  request_type: "deletion",
  subject_email: "user@example.com",
  subject_user_id: null,
  status: "pending",
  submitted_by: "user-1",
  submitted_at: "2026-04-27T20:00:00Z",
  started_at: null,
  completed_at: null,
  payload_url: null,
  scan_summary: {},
  error_message: null,
  notes: null,
};

describe("privacy: subject deletion", () => {
  it("redacts rows in each registry table scoped to tenant", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({
        data: {
          scan: [
            { table: "tenant_invitations", rowsAffected: 2, redactedFields: ["email", "metadata"] },
            { table: "tenant_membership_audit_events", rowsAffected: 2, redactedFields: ["subject_email"] },
            { table: "subject_consents", rowsAffected: 2, redactedFields: ["subject_email", "metadata"] },
          ],
          totalRowsRedacted: 6,
        },
        error: null,
      }),
    );

    const result = await runSubjectDeletion({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      subjectEmail: "User@Example.COM",
    });

    expect(result.totalRowsRedacted).toBe(2 * result.scan.length);
    expect(result.scan.every((r) => r.rowsAffected === 2)).toBe(true);
    expect(client.rpcCalls.map((call) => call.fn)).toEqual(["privacy_run_subject_deletion"]);
  });

  it("propagates database errors", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({
        data: null,
        error: { message: "permission denied" },
      }),
    );

    await expect(
      runSubjectDeletion({
        db: client as unknown as SupabaseClient,
        tenantId: TENANT_ID,
        subjectEmail: "user@example.com",
      }),
    ).rejects.toThrow(/permission denied/);
  });
});

describe("privacy: subject export", () => {
  it("collects rows from each registry table into a bundle", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({
        data: {
          bundle: {
            subjectEmail: "user@example.com",
            tenantId: TENANT_ID,
            generatedAt: "2026-04-27T20:00:00Z",
            rows: {
              tenant_invitations: [
                { id: "r1", tenant_id: TENANT_ID, table_marker: "tenant_invitations" },
                { id: "r2", tenant_id: TENANT_ID, table_marker: "tenant_invitations" },
              ],
              tenant_membership_audit_events: [
                { id: "r1", tenant_id: TENANT_ID, table_marker: "tenant_membership_audit_events" },
                { id: "r2", tenant_id: TENANT_ID, table_marker: "tenant_membership_audit_events" },
              ],
              subject_consents: [
                { id: "r1", tenant_id: TENANT_ID, table_marker: "subject_consents" },
                { id: "r2", tenant_id: TENANT_ID, table_marker: "subject_consents" },
              ],
            },
          },
          scan: [
            { table: "tenant_invitations", rowsAffected: 2 },
            { table: "tenant_membership_audit_events", rowsAffected: 2 },
            { table: "subject_consents", rowsAffected: 2 },
          ],
        },
        error: null,
      }),
    );

    const { bundle, scan } = await runSubjectExport({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      subjectEmail: "User@Example.COM",
    });

    expect(bundle.subjectEmail).toBe("user@example.com");
    expect(bundle.tenantId).toBe(TENANT_ID);
    expect(Object.keys(bundle.rows)).toHaveLength(scan.length);
    for (const tableRows of Object.values(bundle.rows)) {
      expect(tableRows).toHaveLength(2);
    }
  });

  it("returns empty bundle when no rows match", async () => {
    const client = createSupabaseMock(
      () => ({ data: null, error: null }),
      () => ({
        data: {
          bundle: {
            subjectEmail: "nobody@example.com",
            tenantId: TENANT_ID,
            generatedAt: "2026-04-27T20:00:00Z",
            rows: {
              tenant_invitations: [],
              tenant_membership_audit_events: [],
              subject_consents: [],
            },
          },
          scan: [
            { table: "tenant_invitations", rowsAffected: 0 },
            { table: "tenant_membership_audit_events", rowsAffected: 0 },
            { table: "subject_consents", rowsAffected: 0 },
          ],
        },
        error: null,
      }),
    );
    const { bundle } = await runSubjectExport({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      subjectEmail: "nobody@example.com",
    });
    for (const rows of Object.values(bundle.rows)) {
      expect(rows).toHaveLength(0);
    }
  });
});

describe("privacy: consent", () => {
  it("upserts a granted consent", async () => {
    const client = createSupabaseMock((state) => {
      if (state.action === "upsert") {
        return {
          data: {
            id: "c1",
            tenant_id: TENANT_ID,
            subject_email: "user@example.com",
            purpose: "marketing",
            granted: true,
            granted_at: "2026-04-27T20:00:00Z",
            revoked_at: null,
            source: "portal",
            metadata: {},
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    const consent = await recordConsent({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      subjectEmail: "User@example.com",
      purpose: "marketing",
      granted: true,
      source: "portal",
    });

    expect(consent.granted).toBe(true);
    expect(consent.purpose).toBe("marketing");
    expect(client.queries.some((q) => q.action === "upsert" && q.table === "subject_consents")).toBe(true);
  });

  it("lists consents for a subject scoped to tenant", async () => {
    const client = createSupabaseMock(() => ({
      data: [
        {
          id: "c1",
          tenant_id: TENANT_ID,
          subject_email: "user@example.com",
          purpose: "marketing",
          granted: true,
          granted_at: "2026-04-27T20:00:00Z",
          revoked_at: null,
          source: "portal",
          metadata: {},
        },
      ],
      error: null,
    }));

    const consents = await listSubjectConsents({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      subjectEmail: "user@example.com",
    });

    expect(consents).toHaveLength(1);
    expect(consents[0]?.granted).toBe(true);
  });
});

describe("privacy: data subject requests CRUD", () => {
  it("creates a deletion request", async () => {
    const client = createSupabaseMock(() => ({ data: REQUEST_ROW, error: null }));
    const created = await createDataSubjectRequest({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
      requestType: "deletion",
      subjectEmail: "User@Example.com",
      submittedBy: "user-1",
    });
    expect(created.id).toBe("req-1");
    expect(created.requestType).toBe("deletion");
    expect(created.status).toBe("pending");
  });

  it("transitions status to completed and stamps completed_at", async () => {
    let lastUpdate: Record<string, unknown> | null = null;
    const client = createSupabaseMock((state) => {
      if (state.action === "update") {
        lastUpdate = state.values as Record<string, unknown>;
        return {
          data: { ...REQUEST_ROW, status: "completed", completed_at: "2026-04-27T20:05:00Z" },
          error: null,
        };
      }
      return { data: null, error: null };
    });

    const updated = await updateDataSubjectRequest({
      db: client as unknown as SupabaseClient,
      id: "req-1",
      status: "completed",
      payloadUrl: "https://example.invalid/bundle.json",
      scanSummary: { totalRowsRedacted: 0 },
    });

    expect(updated.status).toBe("completed");
    expect(lastUpdate).not.toBeNull();
    expect(lastUpdate!.status).toBe("completed");
    expect(typeof lastUpdate!.completed_at).toBe("string");
    expect(lastUpdate!.payload_url).toBe("https://example.invalid/bundle.json");
  });

  it("lists requests for a tenant", async () => {
    const client = createSupabaseMock(() => ({ data: [REQUEST_ROW], error: null }));
    const requests = await listDataSubjectRequests({
      db: client as unknown as SupabaseClient,
      tenantId: TENANT_ID,
    });
    expect(requests).toHaveLength(1);
    expect(requests[0]?.id).toBe("req-1");
  });
});
