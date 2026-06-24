import type {
  AcceleratorDeliverableDeliveryReceipt,
  AcceleratorDeliverableDraft,
  AcceleratorDeliverableReview,
} from "./contracts";
import { buildAcceleratorDeliverableDeliveryReceiptId } from "./receipts";

export function emitApprovedAcceleratorDeliverable(args: {
  deliveredAt: string;
  deliveryTargetRef: string;
  draft: AcceleratorDeliverableDraft;
  review: AcceleratorDeliverableReview;
}): AcceleratorDeliverableDeliveryReceipt {
  if (args.review.decision !== "approved") {
    throw new Error("Deliverable emission requires an approved operator review.");
  }
  const deliveryTargetRef = readString(args.deliveryTargetRef);
  if (!deliveryTargetRef) throw new Error("Deliverable emission requires a delivery target ref.");
  return {
    schema: "coarray.deliverable.delivery_receipt",
    version: 1,
    receiptId: buildAcceleratorDeliverableDeliveryReceiptId({
      artifactRef: args.draft.artifactRef,
      deliveryTargetRef,
      reviewReceiptId: args.review.reviewReceiptId,
    }),
    deliveryStatus: "delivered",
    artifactRef: args.draft.artifactRef,
    deliveryTargetRef,
    deliveredAt: args.deliveredAt,
  };
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
