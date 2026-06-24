import type {
  AcceleratorDirectoryAccessPolicy,
  AcceleratorShellPresetKey as AcceleratorCanonicalShellPresetKey,
  AcceleratorWidgetSetKey,
  AcceleratorWorkspaceStructureKey,
  ResolvedAcceleratorTenantProductConfig,
} from "./schema";
import type { AcceleratorDocumentsFilterCapabilityPresetKey } from "./document-filter-capabilities";
import {
  normalizeAcceleratorShellPresetKey,
  normalizeAcceleratorWidgetSetKey,
} from "./compatibility-keys";
import {
  normalizeFounderPortalShellRendererKey as normalizeShellRendererKeyValue,
  type FounderPortalShellRendererCompatibilityKey,
  type FounderPortalShellRendererKey,
} from "./shell-renderer-keys";
import { isImmigrationWorkspaceAcceleratorPresetKey } from "./tenant-presets";

export type {
  FounderPortalShellRendererCompatibilityKey,
  FounderPortalShellRendererKey,
} from "./shell-renderer-keys";

export type FounderPortalSurfaceConfigInput = Pick<
  Partial<ResolvedAcceleratorTenantProductConfig>,
  | "presetKey"
  | "shellPresetKey"
  | "shellRendererKey"
  | "workspaceStructureKey"
  | "widgetSetKey"
  | "documentsFilterCapabilityPresetKey"
  | "directoryAccessPolicy"
> & {
  // Compatibility hint for legacy founder surfaces that only persisted runtime family.
  runtimeFamily?: "accelerator" | "immigration" | null;
};

export type FounderPortalSurfaceContract = {
  runtimeFamily: "accelerator" | "immigration";
  shellRendererKey: FounderPortalShellRendererKey;
  workspaceStructureKey: AcceleratorWorkspaceStructureKey;
  widgetSetKey: AcceleratorWidgetSetKey;
  editingProviderRequired: boolean;
  documentsFilterCapabilityPresetKey: AcceleratorDocumentsFilterCapabilityPresetKey;
  directoryAccessPolicy: AcceleratorDirectoryAccessPolicy;
  supportsSharedPortalHolderAccess: boolean;
};

const IMMIGRATION_RUNTIME_WIDGET_SET_KEYS = new Set<string>([
  "immigration_workspace_portfolio_v1",
  "immigration_workspace_matter_v2",
]);

const IMMIGRATION_WORKSPACE_WIDGET_SET_KEYS = new Set<string>([
  "immigration_workspace_matter_v2",
]);

function isImmigrationRuntimeWidgetSetKey(
  value: string | null | undefined,
) {
  return typeof value === "string" && IMMIGRATION_RUNTIME_WIDGET_SET_KEYS.has(value);
}

function isImmigrationWorkspaceWidgetSetKey(
  value: string | null | undefined,
) {
  return typeof value === "string" && IMMIGRATION_WORKSPACE_WIDGET_SET_KEYS.has(value);
}

function resolveRuntimeFamily(config: FounderPortalSurfaceConfigInput | null | undefined) {
  if (
    config?.runtimeFamily === "immigration"
    || isImmigrationWorkspaceAcceleratorPresetKey(config?.presetKey ?? null)
    || config?.workspaceStructureKey === "immigration_reference_stack_v1"
    || isImmigrationRuntimeWidgetSetKey(config?.widgetSetKey ?? null)
  ) {
    return "immigration" as const;
  }

  return "accelerator" as const;
}

function resolveShellRendererKey(
  config: FounderPortalSurfaceConfigInput | null | undefined,
): FounderPortalShellRendererKey {
  const explicitShellRendererKey = normalizeShellRendererKeyValue(
    config?.shellRendererKey ?? null,
  );
  if (explicitShellRendererKey) {
    return explicitShellRendererKey;
  }

  const shellPresetKey = normalizeAcceleratorShellPresetKey(config?.shellPresetKey ?? null);
  const widgetSetKey = normalizeAcceleratorWidgetSetKey(config?.widgetSetKey ?? null);

  if (
    config?.workspaceStructureKey === "immigration_reference_stack_v1"
    || isImmigrationWorkspaceWidgetSetKey(widgetSetKey ?? config?.widgetSetKey ?? null)
  ) {
    return "immigration_workspace";
  }

  if (
    shellPresetKey === "accelerator_editorial_shell"
    || config?.workspaceStructureKey === "founder_portfolio_editorial_v1"
    || widgetSetKey === "accelerator_portfolio_editorial_v1"
    || widgetSetKey === "immigration_workspace_portfolio_v1"
  ) {
    return "accelerator_editorial_portfolio";
  }

  if (
    shellPresetKey === "shared_founder_portfolio_shell"
    || config?.workspaceStructureKey === "generic_founder_portfolio_v1"
    || widgetSetKey === "accelerator_portfolio_v1"
  ) {
    return "accelerator_shared_portfolio";
  }

  return "accelerator_shared_portfolio";
}

function resolveWorkspaceStructureKey(
  shellRendererKey: FounderPortalShellRendererKey,
  config: FounderPortalSurfaceConfigInput | null | undefined,
): AcceleratorWorkspaceStructureKey {
  if (config?.workspaceStructureKey) {
    return config.workspaceStructureKey;
  }

  switch (shellRendererKey) {
    case "immigration_workspace":
      return "immigration_reference_stack_v1";
    case "accelerator_shared_portfolio":
      return "generic_founder_portfolio_v1";
    case "accelerator_editorial_portfolio":
    default:
      return "founder_portfolio_editorial_v1";
  }
}

function resolveWidgetSetKey(args: {
  config: FounderPortalSurfaceConfigInput | null | undefined;
  runtimeFamily: FounderPortalSurfaceContract["runtimeFamily"];
  shellRendererKey: FounderPortalShellRendererKey;
}): AcceleratorWidgetSetKey {
  if (args.config?.widgetSetKey) {
    return args.config.widgetSetKey;
  }

  if (args.shellRendererKey === "immigration_workspace") {
    return "immigration_workspace_matter_v2";
  }

  if (args.shellRendererKey === "accelerator_shared_portfolio") {
    return "accelerator_portfolio_v1";
  }

  return args.runtimeFamily === "immigration"
    ? "immigration_workspace_portfolio_v1"
    : "accelerator_portfolio_editorial_v1";
}

function resolveDocumentsFilterCapabilityPresetKey(args: {
  config: FounderPortalSurfaceConfigInput | null | undefined;
  runtimeFamily: FounderPortalSurfaceContract["runtimeFamily"];
}): AcceleratorDocumentsFilterCapabilityPresetKey {
  if (args.config?.documentsFilterCapabilityPresetKey) {
    return args.config.documentsFilterCapabilityPresetKey;
  }

  return args.runtimeFamily === "immigration"
    ? "immigration_workspace_default_v1"
    : "founder_portfolio_default_v1";
}

function resolveDirectoryAccessPolicy(args: {
  config: FounderPortalSurfaceConfigInput | null | undefined;
  runtimeFamily: FounderPortalSurfaceContract["runtimeFamily"];
  shellRendererKey: FounderPortalShellRendererKey;
}): AcceleratorDirectoryAccessPolicy {
  if (args.config?.directoryAccessPolicy) {
    return args.config.directoryAccessPolicy;
  }

  if (args.runtimeFamily === "immigration" || args.shellRendererKey === "accelerator_editorial_portfolio") {
    return "member_or_portal_holder";
  }

  return "tenant_members_only";
}

export function resolveFounderPortalSurfaceContract(
  config: FounderPortalSurfaceConfigInput | null | undefined,
): FounderPortalSurfaceContract {
  const runtimeFamily = resolveRuntimeFamily(config);
  const shellRendererKey = resolveShellRendererKey(config);
  const workspaceStructureKey = resolveWorkspaceStructureKey(shellRendererKey, config);
  const widgetSetKey = resolveWidgetSetKey({
    config,
    runtimeFamily,
    shellRendererKey,
  });
  const documentsFilterCapabilityPresetKey = resolveDocumentsFilterCapabilityPresetKey({
    config,
    runtimeFamily,
  });
  const directoryAccessPolicy = resolveDirectoryAccessPolicy({
    config,
    runtimeFamily,
    shellRendererKey,
  });

  return {
    runtimeFamily,
    shellRendererKey,
    workspaceStructureKey,
    widgetSetKey,
    editingProviderRequired: true,
    documentsFilterCapabilityPresetKey,
    directoryAccessPolicy,
    supportsSharedPortalHolderAccess: directoryAccessPolicy === "member_or_portal_holder",
  };
}

export function resolveFounderPortalRuntimeFamily(
  config: FounderPortalSurfaceConfigInput | null | undefined,
) {
  return resolveFounderPortalSurfaceContract(config).runtimeFamily;
}

export function resolveFounderPortalShellPresetKey(
  config: FounderPortalSurfaceConfigInput | null | undefined,
): AcceleratorCanonicalShellPresetKey {
  const shellRendererKey = resolveFounderPortalSurfaceContract(config).shellRendererKey;
  return shellRendererKey === "accelerator_shared_portfolio"
    ? "shared_founder_portfolio_shell"
    : "accelerator_editorial_shell";
}

export function normalizeFounderPortalShellRendererKey(
  shellRendererKey: FounderPortalShellRendererCompatibilityKey,
): FounderPortalShellRendererKey {
  return normalizeShellRendererKeyValue(shellRendererKey)
    ?? "accelerator_shared_portfolio";
}
