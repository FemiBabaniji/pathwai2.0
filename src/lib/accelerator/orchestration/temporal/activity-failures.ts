import { ApplicationFailure } from "@temporalio/activity";

export type AcceleratorTemporalApplicationFailureType =
  | "AuthorizationFailed"
  | "OperatorReviewRequired"
  | "StaleContract"
  | "ValidationFailed";

export function activityFailure(
  type: AcceleratorTemporalApplicationFailureType,
  message: string,
  details?: readonly unknown[],
) {
  return ApplicationFailure.create({
    details: details ? [...details] : undefined,
    message,
    type,
  });
}

export function throwActivityFailure(
  type: AcceleratorTemporalApplicationFailureType,
  message: string,
  details?: readonly unknown[],
): never {
  throw activityFailure(type, message, details);
}

export function portalProvisioningActivityFailure(error: unknown) {
  const message = error instanceof Error ? error.message : String(error ?? "Portal provisioning activity failed.");
  if (message.toLowerCase().includes("contract")) {
    return activityFailure("StaleContract", message);
  }
  if (message.toLowerCase().includes("selected-user")) {
    return activityFailure("ValidationFailed", message);
  }
  return error;
}
