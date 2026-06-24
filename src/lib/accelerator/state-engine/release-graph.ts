import { ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION } from "@/lib/accelerator/portfolio/widget-projection-contracts";
import { buildPortalBlockRuntimeLanguageManifest } from "@/lib/accelerator/portal-builder/block-runtime-language";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type {
  AcceleratorReleaseGraph,
  AcceleratorReleaseGraphNode,
  InstantiatePortalSolutionInput,
} from "./contracts";

export function buildAcceleratorReleaseGraph(args: {
  input: InstantiatePortalSolutionInput;
  portalId: string;
  boundAt: string;
}): AcceleratorReleaseGraph {
  const release = args.input.blueprintRelease;
  const contractLanguageManifest = buildPortalBlockRuntimeLanguageManifest({
    blockInstances: args.input.blueprint.blockInstances,
    functionBindings: args.input.functionBindings,
  });
  if (contractLanguageManifest.manifest_hash !== release.contractLanguageManifestHash) {
    throw new Error("Release graph contract language manifest must match the published blueprint release.");
  }
  const nodes: AcceleratorReleaseGraphNode[] = [
    node("solution_release", args.input.solutionId, release.releaseId, {
      solutionSlug: args.input.solutionSlug,
    }),
    node("portal_blueprint_release", release.blueprintId, release.releaseId, {
      blueprintHash: release.blueprintHash,
      contractLanguageManifestHash: release.contractLanguageManifestHash,
    }),
    node("primitive_release", release.primitiveReleaseId, release.primitiveReleaseId, {}),
    node("object_schema", `accelerator.portal_object@${release.objectSchemaVersion}`, String(release.objectSchemaVersion), {}),
    node("widget_projection_contract", "accelerator.widget_projection_contract", String(ACCELERATOR_WIDGET_PROJECTION_CONTRACT_VERSION), {}),
    node("mcp_resource", "accelerator.object_mcp_context", String(release.mcpSchemaVersion), {}),
    ...args.input.sourceMappings.map((mapping) => node("source_mapping", mapping.mappingId, mapping.schema, {
      sourceKind: mapping.sourceKind,
      objectClass: mapping.objectClass,
    })),
    ...args.input.connectorBindings?.map((binding) => node("connector_binding", binding.bindingId, binding.sourceKind, {
      connectionState: binding.connectionState,
      primitiveRoute: binding.primitiveRoute,
    })) ?? [],
    ...contractLanguageManifest.languages.map((language) => {
      const sourceBindingKind = language.input.replace(/^input\./, "");
      const sourceMapping = args.input.sourceMappings.find((mapping) => mapping.sourceKind === sourceBindingKind);
      const actionBindings = args.input.functionBindings.filter((binding) => (
        binding.blockId === language.blockId || binding.blockId === language.widget || binding.blockId === language.instanceId
      ));

      return node("widget_runtime_contract", language.instanceId, language.language_hash, {
        actionBindingIds: actionBindings
          .map((binding) => binding.bindingId)
          .filter((bindingId): bindingId is string => Boolean(bindingId)),
        ast: {
          action: language.action,
          canon_bank: language.canon_bank,
          data_bank: language.data_bank,
          input: language.input,
          projection_runtime: language.projection_runtime,
          render: language.render,
          render_surfaces: language.render_surfaces,
          subblocks: language.subblocks,
          widget: language.widget,
        },
        blockId: language.blockId,
        compiled: language.compiled,
        instanceId: language.instanceId,
        languageHash: language.language_hash,
        runtimeDsl: language.runtime_dsl,
        schema: language.schema,
        sourceMappingId: sourceMapping?.mappingId ?? null,
        version: language.version,
        widgetId: language.widget,
      });
    }),
    ...args.input.functionBindings.map((binding) => node("business_function", binding.bindingId, binding.businessFunctionId, {
      primitiveId: binding.primitiveId,
      blockId: binding.blockId,
      actionId: binding.actionId,
    })),
  ];

  return {
    schema: "accelerator.release_graph",
    version: 1,
    releaseGraphId: `release_graph_${hashAcceleratorPrimitiveValue({
      releaseId: release.releaseId,
      portalId: args.portalId,
      nodes: nodes.map((entry) => entry.nodeId),
    }).slice(0, 32)}`,
    tenantId: release.tenantId,
    portalId: args.portalId,
    releaseId: release.releaseId,
    nodes,
    boundAt: args.boundAt,
  };
}

function node(
  nodeType: AcceleratorReleaseGraphNode["nodeType"],
  ref: string,
  version: string,
  metadata: Record<string, unknown>,
): AcceleratorReleaseGraphNode {
  return {
    nodeId: `${nodeType}:${hashAcceleratorPrimitiveValue({ ref, version, metadata }).slice(0, 24)}`,
    nodeType,
    ref,
    version,
    metadata,
  };
}
