export type AcceleratorDeliverableLifecycleState =
  | "draft"
  | "reviewed"
  | "approved"
  | "delivered"
  | "revision_requested"
  | "superseded"
  | "archived";

export type AcceleratorDeliverableVersionStatus = AcceleratorDeliverableLifecycleState;

export type AcceleratorDeliverableDraft = {
  schema: "coarray.deliverable.draft";
  version: 1;
  deliverableKind: "bfn_founder_member_profile_summary" | string;
  title: string;
  content: Record<string, unknown>;
  sourceRefs: readonly string[];
  primitiveRunIds: readonly string[];
  artifactRef: string;
};

export type AcceleratorDeliverableReviewDecision =
  | "approved"
  | "rejected"
  | "revision_requested";

export type AcceleratorDeliverableReview = {
  schema: "coarray.deliverable.review";
  version: 1;
  reviewId: string;
  reviewerActorId: string;
  decision: AcceleratorDeliverableReviewDecision;
  reviewReceiptId: string;
  reviewedAt: string;
  notes: string | null;
};

export type AcceleratorDeliverableDeliveryReceipt = {
  schema: "coarray.deliverable.delivery_receipt";
  version: 1;
  receiptId: string;
  deliveryStatus: "delivered";
  artifactRef: string;
  deliveryTargetRef: string;
  deliveredAt: string;
};
