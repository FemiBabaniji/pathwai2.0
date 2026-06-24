import { describe, expect, it } from "vitest";
import {
  assembleBfnFounderMemberDeliverableDraft,
  reviewAcceleratorDeliverableDraft,
} from "@/lib/accelerator/deliverables";

describe("accelerator deliverable review gates", () => {
  it("rejects approval without source refs, primitive runs, and artifact refs", () => {
    const draft = assembleBfnFounderMemberDeliverableDraft({
      artifactRef: "",
      memberId: "demo_founder_004",
      primitiveRunIds: [],
      sourceRefs: [],
      summaryDraft: "Synthetic reviewed profile summary.",
    });

    expect(() => reviewAcceleratorDeliverableDraft({
      decision: "approved",
      draft,
      reviewReceiptId: "managed_object_receipt_review",
      reviewedAt: "2026-05-20T00:00:00.000Z",
      reviewerActorId: "operator_demo_001",
    })).toThrow("generated artifact ref");
  });

  it("requires an operator actor for any review decision", () => {
    const draft = assembleBfnFounderMemberDeliverableDraft({
      artifactRef: "coarray://artifacts/tenant_demo_accelerator/deliverables/deliverable_001/v1.json",
      memberId: "demo_founder_004",
      primitiveRunIds: ["primitive_run_demo_founder_004"],
      sourceRefs: ["source_ref:demo_founder_004:intake"],
      summaryDraft: "Synthetic reviewed profile summary.",
    });

    expect(() => reviewAcceleratorDeliverableDraft({
      decision: "revision_requested",
      draft,
      reviewReceiptId: "managed_object_receipt_review",
      reviewedAt: "2026-05-20T00:00:00.000Z",
      reviewerActorId: "",
    })).toThrow("operator actor id");
  });
});
