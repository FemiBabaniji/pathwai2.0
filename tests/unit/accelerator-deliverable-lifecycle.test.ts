import { describe, expect, it } from "vitest";
import {
  assembleBfnFounderMemberDeliverableDraft,
  emitApprovedAcceleratorDeliverable,
  reviewAcceleratorDeliverableDraft,
} from "@/lib/accelerator/deliverables";

describe("accelerator deliverable lifecycle", () => {
  it("moves a BFN founder/member deliverable through approval and delivery receipts", () => {
    const draft = assembleBfnFounderMemberDeliverableDraft({
      artifactRef: "coarray://artifacts/tenant_demo_accelerator/deliverables/deliverable_001/v1.json",
      memberId: "demo_founder_004",
      primitiveRunIds: ["primitive_run_demo_founder_004"],
      sourceRefs: ["source_ref:demo_founder_004:intake"],
      summaryDraft: "Synthetic reviewed profile summary.",
    });
    const review = reviewAcceleratorDeliverableDraft({
      decision: "approved",
      draft,
      reviewReceiptId: "managed_object_receipt_approved_review",
      reviewedAt: "2026-05-20T00:01:00.000Z",
      reviewerActorId: "operator_demo_001",
    });
    const delivery = emitApprovedAcceleratorDeliverable({
      deliveredAt: "2026-05-20T00:02:00.000Z",
      deliveryTargetRef: "tenant_operations_console",
      draft,
      review,
    });

    expect(review).toMatchObject({
      decision: "approved",
      reviewReceiptId: "managed_object_receipt_approved_review",
      reviewerActorId: "operator_demo_001",
    });
    expect(delivery).toMatchObject({
      deliveryStatus: "delivered",
      artifactRef: draft.artifactRef,
      deliveryTargetRef: "tenant_operations_console",
    });
  });
});
