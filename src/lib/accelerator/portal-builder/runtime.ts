import {
  ACCELERATOR_PORTAL_OBJECT_VERSION,
  buildAcceleratorObjectProjectionRecord,
  type AcceleratorObjectProjectionRecord,
} from "@/lib/accelerator/object-system";
import { ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION } from "@/lib/accelerator/portfolio/widget-projection-contracts";
import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives/release";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import {
  buildPortalBlueprintRelease,
  hashPortalBlueprint,
  type PortalBlueprint,
  type PortalBlueprintRelease,
} from "./blueprints";
import { buildPortalBlockRuntimeLanguageManifest } from "./block-runtime-language";
import { hashPortalFunctionBindings, type PortalFunctionBinding } from "./function-bindings";
import { hashPortalSourceMappings, type PortalSourceMapping } from "./source-mappings";

export const ACCELERATOR_PORTAL_BUILDER_PREVIEW_RUN_SCHEMA = "accelerator.portal_builder.preview_run";
export const ACCELERATOR_PORTAL_BUILDER_PREVIEW_RUN_VERSION = 1;
export const ACCELERATOR_PORTAL_BUILDER_MCP_SCHEMA_VERSION = 1;

export type PortalBuilderPreviewRun = {
  schema: typeof ACCELERATOR_PORTAL_BUILDER_PREVIEW_RUN_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BUILDER_PREVIEW_RUN_VERSION;
  previewRunId: string;
  tenantId: string;
  blueprintId: string;
  blueprintHash: string;
  sampleObjectId: string;
  releaseScoped: false;
  projectionSamples: readonly AcceleratorObjectProjectionRecord[];
  createdAt: string;
};

export type PublishedPortalRuntime = {
  release: PortalBlueprintRelease;
  blueprint: PortalBlueprint;
  liveProjectionScope: {
    releaseId: string;
    blueprintHash: string;
    readsDraft: false;
  };
};

export function previewPortalBlueprint(args: {
  blueprint: PortalBlueprint;
  sampleObjectId: string;
  generatedAt?: string | null;
}): PortalBuilderPreviewRun {
  const createdAt = args.generatedAt ?? new Date().toISOString();
  const blueprintHash = hashPortalBlueprint(args.blueprint);
  const projectionSamples = args.blueprint.blockInstances.map((instance) => buildAcceleratorObjectProjectionRecord({
    channel: "object_projection.widget",
    tenantId: args.blueprint.tenantId,
    portalId: null,
    sourceEventId: "preview_source_event",
    objectId: args.sampleObjectId,
    primitiveRunId: `preview_primitive_run_${instance.widgetId}`,
    releaseId: "draft_preview",
    status: "succeeded",
    freshnessAt: createdAt,
    outputRef: `preview://widget/${instance.widgetId}/${args.sampleObjectId}`,
  }));

  return {
    schema: ACCELERATOR_PORTAL_BUILDER_PREVIEW_RUN_SCHEMA,
    version: ACCELERATOR_PORTAL_BUILDER_PREVIEW_RUN_VERSION,
    previewRunId: `portal_builder_preview_${hashAcceleratorPrimitiveValue({ blueprintHash, sampleObjectId: args.sampleObjectId }).slice(0, 24)}`,
    tenantId: args.blueprint.tenantId,
    blueprintId: args.blueprint.blueprintId,
    blueprintHash,
    sampleObjectId: args.sampleObjectId,
    releaseScoped: false,
    projectionSamples,
    createdAt,
  };
}

export function publishPortalBlueprint(args: {
  blueprint: PortalBlueprint;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings: readonly PortalFunctionBinding[];
  accessPolicyHash?: string | null;
  connectorBindingHash?: string | null;
  portalAppRuntimeContractHash?: string | null;
  sourceIntakePlanHash?: string | null;
  releaseProvenanceHash?: string | null;
  publishedAt?: string | null;
}): PublishedPortalRuntime {
  const primitiveRelease = buildAcceleratorPrimitiveRelease({ createdAt: args.publishedAt ?? null });
  const contractLanguageManifest = buildPortalBlockRuntimeLanguageManifest({
    blockInstances: args.blueprint.blockInstances,
    functionBindings: args.functionBindings,
  });
  const release = buildPortalBlueprintRelease({
    blueprint: args.blueprint,
    primitiveReleaseId: primitiveRelease.releaseId,
    objectSchemaVersion: ACCELERATOR_PORTAL_OBJECT_VERSION,
    widgetProjectionVersion: ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION,
    contractLanguageManifestHash: contractLanguageManifest.manifest_hash,
    accessPolicyHash: args.accessPolicyHash ?? null,
    connectorBindingHash: args.connectorBindingHash ?? null,
    portalAppRuntimeContractHash: args.portalAppRuntimeContractHash ?? null,
    sourceMappingHash: hashPortalSourceMappings(args.sourceMappings),
    sourceIntakePlanHash: args.sourceIntakePlanHash ?? null,
    releaseProvenanceHash: args.releaseProvenanceHash ?? null,
    functionManifestHash: hashPortalFunctionBindings(args.functionBindings),
    mcpSchemaVersion: ACCELERATOR_PORTAL_BUILDER_MCP_SCHEMA_VERSION,
    publishedAt: args.publishedAt ?? null,
  });

  return {
    release,
    blueprint: args.blueprint,
    liveProjectionScope: {
      releaseId: release.releaseId,
      blueprintHash: release.blueprintHash,
      readsDraft: false,
    },
  };
}
