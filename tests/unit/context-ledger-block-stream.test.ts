import { describe, expect, it } from "vitest";
import { buildAcceleratorContextLedger } from "@/lib/accelerator/context-ledger";
import {
  buildAcceleratorContextSubmissionBlockStream,
  mergeAcceleratorPortalBlockStreamMetadata,
} from "@/lib/accelerator/portal-block-stream";

describe("context ledger block streams", () => {
  it("projects portal block stream metadata into AI ledger entries", () => {
    const submission = {
      id: "submission-1",
      portalId: "portal-1",
      actorId: "user-1",
      actorType: "founder" as const,
      kind: "text" as const,
      widgetId: "founder_snapshot" as const,
      text: "We refined our story.",
      fileRef: null,
      metadata: {},
      createdAt: "2026-05-06T12:10:00.000Z",
    };
    const proposal = {
      id: "proposal-1",
      portalId: "portal-1",
      widgetIds: ["founder_snapshot" as const],
      sourceSubmissionId: "submission-1",
      summary: "Founder snapshot update",
      inputKind: "text" as const,
      changes: [{
        draftKey: "founderBio",
        canonicalPath: "snapshot.bio",
        widgetId: "founder_snapshot" as const,
        previousValue: null,
        proposedValue: "Updated founder bio",
      }],
      status: "proposed" as const,
      metadata: {},
      createdAt: "2026-05-06T12:10:00.000Z",
    };
    const stream = buildAcceleratorContextSubmissionBlockStream({
      tenantId: "tenant-1",
      submission,
      proposal,
    });
    const ledger = buildAcceleratorContextLedger({
      portfolioState: {
        latestActivity: [],
        contextSubmissions: [{
          ...submission,
          metadata: mergeAcceleratorPortalBlockStreamMetadata(submission.metadata, stream),
        }],
        proposals: [{
          ...proposal,
          metadata: mergeAcceleratorPortalBlockStreamMetadata(proposal.metadata, stream),
        }],
        provenance: {},
        matchFeedback: [],
      },
      now: "2026-05-06T12:11:00.000Z",
    });

    expect(ledger[0]?.blockStream).toMatchObject({
      streamKind: "context_submission",
      version: 1,
      tokenCount: 2,
      headHash: expect.any(String),
    });
    expect(ledger[0]?.blockStream?.lines).toEqual([
      expect.stringContaining("founder_snapshot: We refined our story."),
      expect.stringContaining("snapshot.bio: Updated founder bio"),
    ]);
  });
});
