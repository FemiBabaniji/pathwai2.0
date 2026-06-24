import type { PortalWorkspaceStructure } from "./types";
import type { PortalWorkspaceStructureKey } from "./workspace-schema";

export const PORTAL_WORKSPACE_STRUCTURES = {
  founder_portfolio_editorial_v1: {
    key: "founder_portfolio_editorial_v1",
    label: "Founder Portfolio Editorial",
    slotOrder: ["hero", "metrics", "main_left", "main_right", "network", "footer"],
    header: {
      identityMode: "tenant_brand_and_subject",
      actions: ["assistant", "share", "messages", "requests"],
    },
    drillBehavior: "single_panel",
    supportsAuthenticatedShell: true,
  },
  generic_founder_portfolio_v1: {
    key: "generic_founder_portfolio_v1",
    label: "Founder Portfolio Generic",
    slotOrder: ["hero", "metrics", "main_left", "main_right", "network", "footer"],
    header: {
      identityMode: "tenant_brand_and_subject",
      actions: ["assistant", "share", "messages", "requests"],
    },
    drillBehavior: "single_panel",
    supportsAuthenticatedShell: true,
  },
  immigration_reference_stack_v1: {
    key: "immigration_reference_stack_v1",
    label: "Immigration Reference Stack",
    slotOrder: ["topbar", "hero", "canvas"],
    header: {
      identityMode: "tenant_brand_and_subject",
      actions: ["assistant", "share", "messages", "requests"],
    },
    drillBehavior: "stacked_sidebar",
    supportsAuthenticatedShell: true,
  },
} as const satisfies Record<PortalWorkspaceStructureKey, PortalWorkspaceStructure>;

export function getPortalWorkspaceStructure(key: PortalWorkspaceStructureKey | string | null | undefined) {
  if (!key) {
    return null;
  }

  return PORTAL_WORKSPACE_STRUCTURES[key as keyof typeof PORTAL_WORKSPACE_STRUCTURES] ?? null;
}
