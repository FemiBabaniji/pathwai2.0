import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";

export function buildAcceleratorDeliverableId(seed: Record<string, unknown>) {
  return `deliverable_${hashAcceleratorPrimitiveValue(seed).slice(0, 32)}`;
}

export function buildAcceleratorDeliverableVersionId(seed: Record<string, unknown>) {
  return `deliverable_version_${hashAcceleratorPrimitiveValue(seed).slice(0, 32)}`;
}

export function buildAcceleratorDeliverableReviewId(seed: Record<string, unknown>) {
  return `deliverable_review_${hashAcceleratorPrimitiveValue(seed).slice(0, 32)}`;
}

export function buildAcceleratorDeliverableDeliveryReceiptId(seed: Record<string, unknown>) {
  return `deliverable_receipt_${hashAcceleratorPrimitiveValue(seed).slice(0, 32)}`;
}
