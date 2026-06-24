import type {
  PortalWidgetSetKey,
  PortalWorkspaceStructureKey,
} from "./workspace-schema";

export type PortalRuntimeFamily = "accelerator" | "immigration";

export type PortalShellRendererKey =
  | "founder_portfolio"
  | "immigration_workspace";

export type PortalDocumentsFilterCapabilityPresetKey =
  | "founder_portfolio_default_v1"
  | "immigration_workspace_default_v1";

export type PortalDirectoryAccessPolicy =
  | "tenant_members_only"
  | "member_or_portal_holder";

export type PortalSurfaceConfigInput = {
  presetKey?: string | null;
  shellPresetKey?: string | null;
  workspaceStructureKey?: PortalWorkspaceStructureKey | null;
  widgetSetKey?: PortalWidgetSetKey | null;
  documentsFilterCapabilityPresetKey?: PortalDocumentsFilterCapabilityPresetKey | null;
  directoryAccessPolicy?: PortalDirectoryAccessPolicy | null;
  runtimeFamily?: PortalRuntimeFamily | null;
};

export type PortalSurfaceContract = {
  runtimeFamily: PortalRuntimeFamily;
  shellRendererKey: PortalShellRendererKey;
  workspaceStructureKey: PortalWorkspaceStructureKey;
  widgetSetKey: PortalWidgetSetKey;
  editingProviderRequired: boolean;
  documentsFilterCapabilityPresetKey: PortalDocumentsFilterCapabilityPresetKey;
  directoryAccessPolicy: PortalDirectoryAccessPolicy;
  supportsSharedPortalHolderAccess: boolean;
};

const IMMIGRATION_RUNTIME_WIDGET_SET_KEYS = new Set<string>([
  "immigration_workspace_portfolio_v1",
  "immigration_workspace_matter_v2",
]);

const IMMIGRATION_WORKSPACE_WIDGET_SET_KEYS = new Set<string>([
  "immigration_workspace_matter_v2",
]);

function isImmigrationWorkspacePresetKey(value: string | null | undefined) {
  return value === "immigration_workspace_accelerator_v1";
}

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

function resolveRuntimeFamily(config: PortalSurfaceConfigInput | null | undefined) {
  if (
    config?.runtimeFamily === "immigration"
    || isImmigrationWorkspacePresetKey(config?.presetKey ?? null)
    || config?.workspaceStructureKey === "immigration_reference_stack_v1"
    || isImmigrationRuntimeWidgetSetKey(config?.widgetSetKey ?? null)
  ) {
    return "immigration" as const;
  }

  return "accelerator" as const;
}

function resolveShellRendererKey(
  config: PortalSurfaceConfigInput | null | undefined,
): PortalShellRendererKey {
  if (
    config?.workspaceStructureKey === "immigration_reference_stack_v1"
    || isImmigrationWorkspaceWidgetSetKey(config?.widgetSetKey ?? null)
  ) {
    return "immigration_workspace";
  }

  return "founder_portfolio";
}

function resolveWorkspaceStructureKey(
  shellRendererKey: PortalShellRendererKey,
  config: PortalSurfaceConfigInput | null | undefined,
): PortalWorkspaceStructureKey {
  if (config?.workspaceStructureKey) {
    return config.workspaceStructureKey;
  }

  return shellRendererKey === "immigration_workspace"
    ? "immigration_reference_stack_v1"
    : "founder_portfolio_editorial_v1";
}

function resolveWidgetSetKey(args: {
  config: PortalSurfaceConfigInput | null | undefined;
  runtimeFamily: PortalRuntimeFamily;
  shellRendererKey: PortalShellRendererKey;
}): PortalWidgetSetKey {
  if (args.config?.widgetSetKey) {
    return args.config.widgetSetKey;
  }

  if (args.shellRendererKey === "immigration_workspace") {
    return "immigration_workspace_matter_v2";
  }

  return args.runtimeFamily === "immigration"
    ? "immigration_workspace_portfolio_v1"
    : "accelerator_portfolio_editorial_v1";
}

function resolveDocumentsFilterCapabilityPresetKey(args: {
  config: PortalSurfaceConfigInput | null | undefined;
  runtimeFamily: PortalRuntimeFamily;
}): PortalDocumentsFilterCapabilityPresetKey {
  if (args.config?.documentsFilterCapabilityPresetKey) {
    return args.config.documentsFilterCapabilityPresetKey;
  }

  return args.runtimeFamily === "immigration"
    ? "immigration_workspace_default_v1"
    : "founder_portfolio_default_v1";
}

function resolveDirectoryAccessPolicy(args: {
  config: PortalSurfaceConfigInput | null | undefined;
  runtimeFamily: PortalRuntimeFamily;
  shellRendererKey: PortalShellRendererKey;
}): PortalDirectoryAccessPolicy {
  if (args.config?.directoryAccessPolicy) {
    return args.config.directoryAccessPolicy;
  }

  if (args.runtimeFamily === "immigration" || args.shellRendererKey === "founder_portfolio") {
    return "member_or_portal_holder";
  }

  return "tenant_members_only";
}

export function resolvePortalSurfaceContract(
  config: PortalSurfaceConfigInput | null | undefined,
): PortalSurfaceContract {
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

export function resolvePortalRuntimeFamily(
  config: PortalSurfaceConfigInput | null | undefined,
) {
  return resolvePortalSurfaceContract(config).runtimeFamily;
}
