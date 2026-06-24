import { describe, expect, it } from "vitest";
import {
  buildFounderDocumentReplayIdempotencyKey,
  buildFounderDocumentReplayPayload,
  evaluateImmigrationDocumentLatencyBudget,
  readFounderDocumentPortalSlugFromFileRef,
  resolveFounderDocumentJobRuntimeFamily,
  summarizeImmigrationDocumentOperations,
} from "@/lib/immigration/document-operations";

describe("immigration document operations", () => {
  it("resolves founder-family runtime and portal slug from canonical document file refs", () => {
    const fileRef = "/api/i/portal/maple-pathway/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf";

    expect(resolveFounderDocumentJobRuntimeFamily({
      fileRef,
      runtimeFamily: null,
    })).toBe("immigration");
    expect(readFounderDocumentPortalSlugFromFileRef(fileRef)).toBe("maple-pathway");
  });

  it("builds replay payloads and idempotency keys that preserve runtime identity", () => {
    const replayPayload = buildFounderDocumentReplayPayload({
      jobId: "job-1",
      replayReason: "support_replay",
      payload: {
        tenantId: "tenant-1",
        portalId: "portal-1",
        fileRef: "/api/i/portal/maple-pathway/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
        label: "Passport",
      },
    });

    expect(replayPayload).toMatchObject({
      runtimeFamily: "immigration",
      replayOfJobId: "job-1",
      replayReason: "support_replay",
    });
    expect(buildFounderDocumentReplayIdempotencyKey({
      jobId: "job-1",
      portalId: "portal-1",
      runtimeFamily: "immigration",
    })).toBe("accelerator.document-context.process:replay:immigration:portal-1:job-1");
  });

  it("flags latency breaches and summarizes replayable document operations for support", () => {
    expect(evaluateImmigrationDocumentLatencyBudget({
      operation: "access",
      durationMs: 2_200,
    })).toEqual({
      budgetMs: 1_500,
      status: "breached",
    });

    const summary = summarizeImmigrationDocumentOperations({
      auditRows: [
        {
          portal_id: "portal-1",
          event_kind: "access_denied",
          reason: "retention_missing",
          resource_id: "passport.pdf",
          created_at: "2026-05-07T12:00:00.000Z",
          metadata_json: {
            budgetStatus: "within_budget",
          },
        },
        {
          portal_id: "portal-1",
          event_kind: "process_failed",
          reason: "Embedding generation failed.",
          resource_id: "passport.pdf",
          created_at: "2026-05-07T12:01:00.000Z",
          metadata_json: {
            budgetStatus: "breached",
          },
        },
      ],
      jobs: [
        {
          id: "job-1",
          status: "dead_letter",
          error_message: "Embedding generation failed.",
          attempts: 4,
          max_attempts: 4,
          updated_at: "2026-05-07T12:02:00.000Z",
          payload: {
            portalId: "portal-1",
            fileRef: "/api/i/portal/maple-pathway/founder-profile/document-access?path=engagements%2Fportal-1%2Fdocuments%2Fpassport.pdf",
            label: "Passport",
            runtimeFamily: "immigration",
          },
        },
      ],
    });

    expect(summary.summary).toEqual({
      accessDenied: 1,
      policyDenials: 1,
      processingFailures: 1,
      latencyBreaches: 1,
      deadLetterJobs: 1,
      replayableJobs: 1,
    });
    expect(summary.replayableJobs).toEqual([
      expect.objectContaining({
        jobId: "job-1",
        runtimeFamily: "immigration",
        portalId: "portal-1",
      }),
    ]);
  });
});
