import type { AcceleratorPortalObjectClass, AcceleratorSourceKind } from "@/lib/accelerator/object-system";
import type { PortalBlueprintKind } from "@/lib/accelerator/portal-builder";

export const ACCELERATOR_CLIENT_PORTAL_SOLUTION_TYPE = "client_portal" as const;
export const ACCELERATOR_CLIENT_PORTAL_OBJECT_CLASS = "client" as const satisfies AcceleratorPortalObjectClass;
export const ACCELERATOR_PORTAL_SOLUTION_TYPES = [
  "client_portal",
  "member_portal",
  "network_portal",
] as const satisfies readonly PortalBlueprintKind[];

export const DEFAULT_CLIENT_SOURCE_KINDS: readonly AcceleratorSourceKind[] = [];
