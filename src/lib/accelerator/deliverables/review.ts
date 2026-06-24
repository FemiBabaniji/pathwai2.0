import type {
  AcceleratorDeliverableDraft,
  AcceleratorDeliverableReview,
  AcceleratorDeliverableReviewDecision,
} from "./contracts";
import { BFN_FOUNDER_MEMBER_PROFILE_DELIVERABLE_TEMPLATE } from "./templates";
import { buildAcceleratorDeliverableReviewId } from "./receipts";

export function reviewAcceleratorDeliverableDraft(args: {
  decision: AcceleratorDeliverableReviewDecision;
  draft: AcceleratorDeliverableDraft;
  notes?: string | null;
  reviewReceiptId: string;
  reviewedAt: string;
  reviewerActorId: string;
}): AcceleratorDeliverableReview {
  const reviewerActorId = readString(args.reviewerActorId);
  if (!reviewerActorId) throw new Error("Deliverable review requires an operator actor id.");
  if (args.decision === "approved") assertDeliverableApprovalGate(args.draft);
  return {
    schema: "coarray.deliverable.review",
    version: 1,
    reviewId: buildAcceleratorDeliverableReviewId({
      artifactRef: args.draft.artifactRef,
      decision: args.decision,
      reviewReceiptId: args.reviewReceiptId,
      reviewerActorId,
    }),
    reviewerActorId,
    decision: args.decision,
    reviewReceiptId: args.reviewReceiptId,
    reviewedAt: args.reviewedAt,
    notes: readString(args.notes),
  };
}

export function assertDeliverableApprovalGate(draft: AcceleratorDeliverableDraft) {
  if (!readString(draft.artifactRef)) {
    throw new Error("Deliverable approval requires a generated artifact ref.");
  }
  if (draft.sourceRefs.length < BFN_FOUNDER_MEMBER_PROFILE_DELIVERABLE_TEMPLATE.requiredSourceRefCount) {
    throw new Error("Deliverable approval requires source refs.");
  }
  if (draft.primitiveRunIds.length < BFN_FOUNDER_MEMBER_PROFILE_DELIVERABLE_TEMPLATE.requiredPrimitiveRunCount) {
    throw new Error("Deliverable approval requires primitive run lineage.");
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
