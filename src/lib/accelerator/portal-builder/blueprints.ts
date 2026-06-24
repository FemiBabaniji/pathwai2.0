import {
  readDefaultPortfolioComposerLayout,
  resolvePortfolioMasonryShellLayout,
  type PortfolioComposerWidgetId,
} from "@/lib/accelerator/portfolio/module-registry";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { AcceleratorPortalObjectClass } from "@/lib/accelerator/object-system";
import { listPortalBuilderBlocks } from "./blocks";

export const ACCELERATOR_PORTAL_BLUEPRINT_SCHEMA = "accelerator.portal_blueprint";
export const ACCELERATOR_PORTAL_BLUEPRINT_VERSION = 1;
export const ACCELERATOR_PORTAL_BLUEPRINT_RELEASE_SCHEMA = "accelerator.portal_blueprint_release";
export const ACCELERATOR_PORTAL_BLUEPRINT_RELEASE_VERSION = 1;
export const ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_VERSION = 4;
export const ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH = hashAcceleratorPrimitiveValue({
  contract: "accelerator.tenant_portal_app_runtime",
  version: ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_VERSION,
  packageArtifactSchema: "durable_bundle_with_publish_barrier",
  provisioningPlan: "access_policy_aware_community_self_serve",
  publishBarrier: [
    "artifact_object_store_key",
    "artifact_archive_sha256",
    "member_access_production_ready",
    "negation_audit_production_ready",
    "shared_widget_sync_jobs_persisted",
    "runtime_state_instantiated_before_publish",
  ],
});

export type PortalBlueprintKind = "member_portal" | "client_portal" | "network_portal";
export type PortalBlueprintReleasePolicy = "draft_preview_publish";

export type PortalMasonryLayout = {
  kind: "masonry";
  columns: {
    left: readonly string[];
    right: readonly string[];
  };
  fullWidth: readonly {
    ownerColumn: "left" | "right";
    widgetId: string;
  }[];
};

export type PortalGridBreakpoint = "desktop" | "tablet" | "mobile";
export type PortalWidgetSizePreset = "small" | "medium" | "wide" | "large" | "hero";

export type PortalLayoutCell = {
  instanceId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW: number;
  minH: number;
  sizePreset: PortalWidgetSizePreset;
};

export type PortalGridLayoutV1 = {
  kind: "grid_v1";
  columns: 12;
  rowHeight: number;
  breakpoints: Record<PortalGridBreakpoint, readonly PortalLayoutCell[]>;
};

export type PortalBlueprintLayout = PortalMasonryLayout | PortalGridLayoutV1;

export type PortalBlueprintPage = {
  pageId: string;
  title: string;
  route: string;
  layout: PortalBlueprintLayout;
};

export type PortalWidgetStyleConfig = {
  density?: "compact" | "comfortable";
  tone?: "neutral" | "success" | "attention" | "critical";
  chrome?: "standard" | "quiet" | "prominent";
  sizePreset?: PortalWidgetSizePreset;
};

export type PortalWidgetDataBinding = {
  projectionPrimitiveId: string;
  objectClass: AcceleratorPortalObjectClass;
  sourceBindingKind: string;
  releaseScoped: true;
};

export type PortalWidgetVisibilityConfig = {
  previewRoles: readonly ("operator" | "member" | "client" | "external_ai")[];
  hiddenWhenProjectionMissing: boolean;
  requiredPermissionClass?: string;
};

export type PortalBlockInstance = {
  instanceId: string;
  blockId: string;
  widgetId: string;
  pageId: string;
  config: Record<string, unknown>;
  layout?: Record<string, unknown>;
  style?: PortalWidgetStyleConfig;
  dataBinding?: PortalWidgetDataBinding;
  visibility?: PortalWidgetVisibilityConfig;
};

export type PortalBlueprint = {
  schema: typeof ACCELERATOR_PORTAL_BLUEPRINT_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BLUEPRINT_VERSION;
  blueprintId: string;
  tenantId: string;
  portalKind: PortalBlueprintKind;
  objectClass: AcceleratorPortalObjectClass;
  pages: readonly PortalBlueprintPage[];
  blockInstances: readonly PortalBlockInstance[];
  sourceMappingIds: readonly string[];
  functionBindingIds: readonly string[];
  releasePolicy: PortalBlueprintReleasePolicy;
  draftUpdatedAt: string;
};

export type PortalBlueprintRelease = {
  schema: typeof ACCELERATOR_PORTAL_BLUEPRINT_RELEASE_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BLUEPRINT_RELEASE_VERSION;
  releaseId: string;
  blueprintId: string;
  tenantId: string;
  blueprintHash: string;
  primitiveReleaseId: string;
  objectSchemaVersion: number;
  widgetProjectionVersion: number;
  contractLanguageManifestHash: string;
  accessPolicyHash: string | null;
  connectorBindingHash: string | null;
  portalAppRuntimeContractHash: string;
  sourceMappingHash: string;
  sourceIntakePlanHash: string | null;
  releaseProvenanceHash: string | null;
  functionManifestHash: string;
  releaseInputHash: string;
  mcpSchemaVersion: number;
  publishedAt: string;
};

export function buildDefaultPortalBlueprint(args: {
  tenantId: string;
  kind: PortalBlueprintKind;
  generatedAt?: string | null;
}): PortalBlueprint {
  const objectClass = objectClassForKind(args.kind);
  const layout = buildDefaultPortalBlueprintLayout();
  const pageId = `${args.kind}.page.home`;
  const blockInstances = listPortalBuilderBlocks()
    .filter((block) => block.supportedObjectClasses.includes(objectClass))
    .filter((block) => defaultBlueprintWidgets(args.kind).includes(block.widgetId))
    .map((block) => ({
      instanceId: `${args.kind}.block.${block.widgetId}`,
      blockId: block.blockId,
      widgetId: block.widgetId,
      pageId,
      config: {
        actionPrimitiveIds: block.primitiveActionBindings.map((binding) => binding.primitiveId),
        mappingMode: block.dataMappingContract.defaultMappingMode,
        objectClass,
        runtimeKind: block.runtimeKind,
        sourceBindings: block.sourceBindingKinds.slice(0, 2),
      },
      style: {
        density: "compact",
        tone: "neutral",
        chrome: "standard",
        sizePreset: "medium",
      },
      dataBinding: {
        projectionPrimitiveId: block.projectionPrimitiveId,
        objectClass,
        sourceBindingKind: block.sourceBindingKinds[0] ?? "unbound",
        releaseScoped: true,
      },
      visibility: {
        previewRoles: ["operator", "member", "client", "external_ai"],
        hiddenWhenProjectionMissing: true,
      },
    } satisfies PortalBlockInstance));

  return {
    schema: ACCELERATOR_PORTAL_BLUEPRINT_SCHEMA,
    version: ACCELERATOR_PORTAL_BLUEPRINT_VERSION,
    blueprintId: `${args.kind}_default`,
    tenantId: args.tenantId,
    portalKind: args.kind,
    objectClass,
    pages: [{
      pageId,
      title: titleForKind(args.kind),
      route: "/",
      layout,
    }],
    blockInstances,
    sourceMappingIds: [],
    functionBindingIds: [],
    releasePolicy: "draft_preview_publish",
    draftUpdatedAt: args.generatedAt ?? new Date().toISOString(),
  };
}

export function listDefaultPortalBlueprints(tenantId: string) {
  return [
    buildDefaultPortalBlueprint({ tenantId, kind: "member_portal" }),
    buildDefaultPortalBlueprint({ tenantId, kind: "client_portal" }),
    buildDefaultPortalBlueprint({ tenantId, kind: "network_portal" }),
  ];
}

export function serializePortalBlueprint(blueprint: PortalBlueprint) {
  return JSON.stringify(blueprint);
}

export function hashPortalBlueprint(blueprint: PortalBlueprint) {
  return hashAcceleratorPrimitiveValue(blueprint);
}

export function buildPortalBlueprintRelease(args: {
  blueprint: PortalBlueprint;
  primitiveReleaseId: string;
  objectSchemaVersion: number;
  widgetProjectionVersion: number;
  contractLanguageManifestHash: string;
  sourceMappingHash: string;
  accessPolicyHash?: string | null;
  connectorBindingHash?: string | null;
  portalAppRuntimeContractHash?: string | null;
  sourceIntakePlanHash?: string | null;
  releaseProvenanceHash?: string | null;
  functionManifestHash: string;
  mcpSchemaVersion: number;
  publishedAt?: string | null;
}): PortalBlueprintRelease {
  const publishedAt = args.publishedAt ?? new Date().toISOString();
  const blueprintHash = hashPortalBlueprint(args.blueprint);
  const releaseInputHash = hashAcceleratorPrimitiveValue({
    accessPolicyHash: args.accessPolicyHash ?? null,
    blueprintHash,
    connectorBindingHash: args.connectorBindingHash ?? null,
    contractLanguageManifestHash: args.contractLanguageManifestHash,
    functionManifestHash: args.functionManifestHash,
    portalAppRuntimeContractHash: args.portalAppRuntimeContractHash ?? ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH,
    ...(args.releaseProvenanceHash ? { releaseProvenanceHash: args.releaseProvenanceHash } : {}),
    sourceMappingHash: args.sourceMappingHash,
    sourceIntakePlanHash: args.sourceIntakePlanHash ?? null,
  });
  return {
    schema: ACCELERATOR_PORTAL_BLUEPRINT_RELEASE_SCHEMA,
    version: ACCELERATOR_PORTAL_BLUEPRINT_RELEASE_VERSION,
    releaseId: `portal_blueprint_release_${releaseInputHash.slice(0, 24)}`,
    blueprintId: args.blueprint.blueprintId,
    tenantId: args.blueprint.tenantId,
    blueprintHash,
    primitiveReleaseId: args.primitiveReleaseId,
    objectSchemaVersion: args.objectSchemaVersion,
    widgetProjectionVersion: args.widgetProjectionVersion,
    contractLanguageManifestHash: args.contractLanguageManifestHash,
    accessPolicyHash: args.accessPolicyHash ?? null,
    connectorBindingHash: args.connectorBindingHash ?? null,
    sourceMappingHash: args.sourceMappingHash,
    portalAppRuntimeContractHash: args.portalAppRuntimeContractHash ?? ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH,
    sourceIntakePlanHash: args.sourceIntakePlanHash ?? null,
    releaseProvenanceHash: args.releaseProvenanceHash ?? null,
    functionManifestHash: args.functionManifestHash,
    releaseInputHash,
    mcpSchemaVersion: args.mcpSchemaVersion,
    publishedAt,
  };
}

function buildDefaultPortalBlueprintLayout(): PortalBlueprintLayout {
  const composer = readDefaultPortfolioComposerLayout();
  const shell = resolvePortfolioMasonryShellLayout({
    leftColumnWidgetIds: composer.left as readonly PortfolioComposerWidgetId[],
    rightColumnWidgetIds: composer.right as readonly PortfolioComposerWidgetId[],
  });

  return {
    kind: "masonry",
    columns: shell.columns,
    fullWidth: shell.fullWidth,
  };
}

function objectClassForKind(kind: PortalBlueprintKind): AcceleratorPortalObjectClass {
  if (kind === "client_portal") return "client";
  if (kind === "network_portal") return "company";
  return "member";
}

function titleForKind(kind: PortalBlueprintKind) {
  if (kind === "client_portal") return "Client portal";
  if (kind === "network_portal") return "Network portal";
  return "Member portal";
}

function defaultBlueprintWidgets(kind: PortalBlueprintKind) {
  if (kind === "client_portal") return ["founder_snapshot", "venture_summary", "documents", "latest_activity"];
  if (kind === "network_portal") return ["metric_strip", "venture_summary", "contact", "latest_activity"];
  return ["founder_snapshot", "documents", "open_to", "latest_activity"];
}
