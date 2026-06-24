import { describe, expect, it } from "vitest";
import {
  buildAcceleratorContextSubmissionBlockStream,
  buildAcceleratorDocumentBlockStream,
  buildAcceleratorPortalBlockStreamPacket,
  buildAcceleratorProfileMutationBlockStream,
  mergeAcceleratorPortalBlockStreamMetadata,
  readAcceleratorPortalBlockStreamKnowledgeLines,
  readAcceleratorPortalBlockStreamPacketFromMetadata,
} from "@/lib/accelerator/portal-block-stream";

describe("accelerator portal block stream", () => {
  it("creates a versioned chain of portal block tokens", () => {
    const packet = buildAcceleratorPortalBlockStreamPacket({
      streamId: "stream-1",
      streamKind: "profile_mutation",
      portalId: "portal-1",
      tenantId: "tenant-1",
      source: "founder_portal_update",
      generatedAt: "2026-05-06T12:10:00.000Z",
      tokens: [
        {
          kind: "profile_patch",
          blockId: "founderBio",
          label: "snapshot.bio",
          value: "Updated founder bio",
          ref: "snapshot.bio",
        },
        {
          kind: "profile_patch",
          blockId: "startupOneLiner",
          label: "venture.oneLiner",
          value: "Care navigation for underserved patients.",
          ref: "venture.oneLiner",
        },
      ],
    });

    expect(packet).toMatchObject({
      schema: "accelerator.portal.block_stream",
      version: 1,
      streamKind: "profile_mutation",
      headHash: expect.any(String),
    });
    expect(packet.tokens[0]?.previousHash).toBeNull();
    expect(packet.tokens[1]?.previousHash).toBe(packet.tokens[0]?.stateHash);
    expect(packet.blockString).toContain("pblk:v1:0001:profile_patch:founderBio");
  });

  it("stores and reopens streams from metadata for AI knowledge", () => {
    const stream = buildAcceleratorProfileMutationBlockStream({
      portalId: "portal-1",
      tenantId: "tenant-1",
      source: "founder_portal_update",
      widgetId: "founder_snapshot",
      updates: {
        founderBio: "Updated founder bio",
      },
      changedCanonicalPaths: ["snapshot.bio"],
      summary: "Founder updated Founder snapshot.",
      generatedAt: "2026-05-06T12:10:00.000Z",
    });
    const metadata = mergeAcceleratorPortalBlockStreamMetadata({ source: "test" }, stream);

    expect(readAcceleratorPortalBlockStreamPacketFromMetadata(metadata)).toMatchObject({
      streamKind: "profile_mutation",
    });
    expect(readAcceleratorPortalBlockStreamKnowledgeLines(metadata)).toEqual([
      expect.stringContaining("snapshot.bio: Updated founder bio"),
    ]);
  });

  it("models context submissions with proposal changes as block tokens", () => {
    const stream = buildAcceleratorContextSubmissionBlockStream({
      tenantId: "tenant-1",
      submission: {
        id: "submission-1",
        portalId: "portal-1",
        actorId: "user-1",
        actorType: "founder",
        kind: "text",
        widgetId: "founder_snapshot",
        text: "We refined our story.",
        fileRef: null,
        metadata: {},
        createdAt: "2026-05-06T12:10:00.000Z",
      },
      proposal: {
        id: "proposal-1",
        portalId: "portal-1",
        widgetIds: ["founder_snapshot"],
        sourceSubmissionId: "submission-1",
        summary: "Founder snapshot update",
        inputKind: "text",
        changes: [{
          draftKey: "founderBio",
          canonicalPath: "snapshot.bio",
          widgetId: "founder_snapshot",
          previousValue: null,
          proposedValue: "Updated founder bio",
        }],
        status: "proposed",
        metadata: {},
        createdAt: "2026-05-06T12:10:00.000Z",
      },
    });

    expect(stream.tokens.map((token) => token.kind)).toEqual(["context_submission", "proposal_change"]);
    expect(stream.tokens[1]).toMatchObject({
      label: "snapshot.bio",
      parentRef: "submission-1",
    });
  });

  it("models document workspace ingestion as a portal block stream", () => {
    const stream = buildAcceleratorDocumentBlockStream({
      portalId: "portal-1",
      tenantId: "tenant-1",
      action: "uploaded",
      fileName: "sora-seed-deck.pdf",
      fileRef: "/api/t/portal/sora/founder-profile/document-access?path=deck.pdf",
      storagePath: "engagements/portal-1/documents/deck.pdf",
      documentClassification: "pitch_deck",
      portalGroup: "pitch_investor",
      contentType: "application/pdf",
      contentHash: "hash-1",
      contextId: "context-1",
      generatedAt: "2026-05-06T12:10:00.000Z",
    });

    expect(stream).toMatchObject({
      streamKind: "document_ingestion",
      source: "founder_portal_update",
      tokens: [
        expect.objectContaining({
          kind: "document_asset",
          label: "sora-seed-deck.pdf",
          value: "uploaded",
          metadata: expect.objectContaining({
            documentClassification: "pitch_deck",
            contextId: "context-1",
          }),
        }),
      ],
    });
    expect(stream.blockString).toContain("pblk:v1:0001:document_asset");
  });
});
