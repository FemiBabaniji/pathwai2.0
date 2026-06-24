"use client";

export {
  DEFAULT_ACCELERATOR_NOTIFICATION_DELIVERY_ROUTE as DEFAULT_ACCELERATOR_REQUEST_BLOCK_TRANSPORT,
  deliverAcceleratorNotificationBlock as dispatchAcceleratorSingleBlockRequest,
} from "@/lib/accelerator/notifications/notification-block-delivery";
export type {
  AcceleratorNotificationDeliveryRoute as AcceleratorRequestBlockTransport,
} from "@/lib/accelerator/notifications/notification-block-delivery";
