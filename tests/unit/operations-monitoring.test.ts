import { describe, expect, it } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

describe("workspace operations monitoring", () => {
  it("counts unpublished portals from runtime-aware summaries instead of blob-shape heuristics", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "engagements" && state.action === "select") {
        return {
          data: [
            {
              id: "eng-hospitality",
              tenant_id: "tenant-hospitality",
              name: "Hospitality Room",
              phase: "proposal",
              updated_at: "2026-05-06T12:00:00.000Z",
              portal_state: {
                runtimeFamily: "hospitality",
                publishedAt: "2026-05-05T12:00:00.000Z",
                draft: { currentStage: "discovery" },
                published: { currentStage: "decision" },
              },
            },
            {
              id: "eng-accelerator-draft",
              tenant_id: "tenant-accelerator",
              name: "Draft Founder",
              phase: "intake",
              updated_at: "2026-05-06T12:00:00.000Z",
              portal_state: {
                runtimeFamily: "accelerator",
                publishedAt: null,
              },
            },
            {
              id: "eng-immigration-live",
              tenant_id: "tenant-immigration",
              name: "Immigration Live",
              phase: "active",
              updated_at: "2026-05-06T12:00:00.000Z",
              portal_state: {
                runtimeFamily: "immigration",
                publishedAt: "2026-05-04T12:00:00.000Z",
              },
            },
          ],
          error: null,
        };
      }

      if (state.table === "engagement_integrations" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "ingestion_queue" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "background_jobs" && state.action === "select") {
        return {
          data: [
            {
              id: "job-1",
              job_type: "accelerator.document-context.process",
              status: "dead_letter",
              error_message: "Embedding generation failed.",
              attempts: 4,
              max_attempts: 4,
              locked_at: null,
              scheduled_for: "2026-05-06T11:00:00.000Z",
              created_at: "2026-05-06T10:59:00.000Z",
              updated_at: "2026-05-06T11:02:00.000Z",
              payload: {
                portalId: "eng-immigration-live",
                fileRef: "/api/i/portal/maple/founder-profile/document-access?path=engagements%2Feng-immigration-live%2Fdocuments%2Fpassport.pdf",
                label: "Passport",
                runtimeFamily: "immigration",
              },
            },
          ],
          error: null,
        };
      }

      if (state.table === "webhook_events" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "engagement_events" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "operation_runs" && state.action === "select") {
        return { data: [], error: null };
      }

      if (state.table === "portal_document_audit_events" && state.action === "select") {
        return {
          data: [
            {
              portal_id: "eng-immigration-live",
              event_kind: "access_denied",
              reason: "retention_missing",
              resource_id: "passport.pdf",
              created_at: "2026-05-06T12:10:00.000Z",
              metadata_json: {
                budgetStatus: "within_budget",
              },
            },
            {
              portal_id: "eng-immigration-live",
              event_kind: "process_failed",
              reason: "Embedding generation failed.",
              resource_id: "passport.pdf",
              created_at: "2026-05-06T12:12:00.000Z",
              metadata_json: {
                budgetStatus: "breached",
              },
            },
          ],
          error: null,
        };
      }

      if (state.table === "tenants" && state.action === "select") {
        return {
          data: [
            {
              id: "tenant-hospitality",
              slug: "hotel-alpha",
              metadata: {
                provisioningType: "hospitality",
                vertical: "hospitality",
              },
              settings: {},
            },
            {
              id: "tenant-accelerator",
              slug: "bfn-uoft",
              metadata: {
                provisioningType: "accelerator",
                vertical: "accelerator",
              },
              settings: {},
            },
            {
              id: "tenant-immigration",
              slug: "global-bridge",
              metadata: {
                provisioningType: "immigration_workspace",
                vertical: "immigration",
              },
              settings: {},
            },
          ],
          error: null,
        };
      }

      if (state.table === "portal_instances" && state.action === "select") {
        return {
          data: [{ engagement_id: "eng-hospitality" }],
          error: null,
        };
      }

      return { data: [], error: null };
    });

    const { buildWorkspaceOperationsReport } = await import("@/lib/operations/monitoring");
    const report = await buildWorkspaceOperationsReport(db as never, "owner-1");

    expect(report.summary.unpublishedPortals).toBe(2);
    expect(report.summary.failedJobs).toBe(1);
    expect(report.immigrationDocuments.summary).toEqual({
      accessDenied: 1,
      policyDenials: 1,
      processingFailures: 1,
      latencyBreaches: 1,
      deadLetterJobs: 1,
      replayableJobs: 1,
    });
  });
});
