import {
  buildDefaultPortalBlueprint,
  type PortalBlueprint,
} from "@/lib/accelerator/portal-builder/blueprints";
import { ensurePortalGridBlueprint } from "@/lib/accelerator/portal-builder/layout";
import {
  type PortalBuilderBlock,
  listPortalBuilderBlocks,
} from "@/lib/accelerator/portal-builder/blocks";
import { buildPortalFunctionBindingsForBlock } from "@/lib/accelerator/portal-builder/function-bindings";
import {
  assertPortalBuilderRoutePlanTiersToInstantiationPrimitive,
  buildPortalBuilderPrimitiveRoutePlan,
  type PortalBuilderPrimitiveRoutePlan,
} from "@/lib/accelerator/portal-builder/primitive-routes";
import { previewPortalBlueprint, publishPortalBlueprint } from "@/lib/accelerator/portal-builder/runtime";
import { buildPortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";

export type PortalBuilderPortalTypeOption = {
  id: string;
  label: string;
  objectClass: string;
  blueprintKind: PortalBlueprint["portalKind"];
  available: boolean;
};

export type PortalBuilderPublishCheck = {
  checkId: string;
  label: string;
  primitiveId: string;
  status: "passed";
};

export type PortalBuilderWorkspaceModel = {
  blueprint: PortalBlueprint;
  blocks: readonly PortalBuilderBlock[];
  sourceMappings: readonly ReturnType<typeof buildPortalSourceMapping>[];
  selectedBlockId: string | null;
  previewRunId: string;
  previewProjectionCount: number;
  portalTypes: readonly PortalBuilderPortalTypeOption[];
  primitiveRoutePlan: PortalBuilderPrimitiveRoutePlan;
  publishChecks: readonly PortalBuilderPublishCheck[];
  release: {
    releaseId: string;
    primitiveReleaseId: string;
    liveReadsDraft: false;
  };
  instantiation: {
    solutionId: string;
    solutionSlug: string;
    portalId: string;
    primitiveId: "accelerator.portal.instantiate_solution";
    businessFunctionId: "function.portal.instantiate_solution";
    transition: "portal.instantiated";
  };
};

export function buildPortalBuilderWorkspaceModel(args: {
  tenantId: string;
  generatedAt?: string | null;
}): PortalBuilderWorkspaceModel {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const blueprint = ensurePortalGridBlueprint(buildDefaultPortalBlueprint({
    tenantId: args.tenantId,
    kind: "member_portal",
    generatedAt,
  }));
  const blocks = listPortalBuilderBlocks();
  const blueprintBlocks = blocks.filter((block) => (
    blueprint.blockInstances.some((instance) => instance.blockId === block.blockId)
  ));
  const sourceMappings = [
    buildPortalSourceMapping({
      tenantId: args.tenantId,
      portalId: "portal_dynamic_member_portfolio",
      sourceKind: "airtable",
      objectClass: "member",
    }),
    buildPortalSourceMapping({
      tenantId: args.tenantId,
      portalId: "portal_dynamic_member_portfolio",
      sourceKind: "manual",
      objectClass: "member",
    }),
  ];
  const functionBindings = blueprintBlocks.flatMap(buildPortalFunctionBindingsForBlock);
  const published = publishPortalBlueprint({
    blueprint,
    sourceMappings,
    functionBindings,
    publishedAt: generatedAt,
  });
  const primitiveRoutePlan = assertPortalBuilderRoutePlanTiersToInstantiationPrimitive(
    buildPortalBuilderPrimitiveRoutePlan({ blueprint, release: published.release }),
  );
  const preview = previewPortalBlueprint({
    blueprint,
    sampleObjectId: "preview_member_portfolio_member",
    generatedAt,
  });

  return {
    blueprint,
    blocks,
    sourceMappings,
    selectedBlockId: blueprint.blockInstances[0]?.blockId ?? null,
    previewRunId: preview.previewRunId,
    previewProjectionCount: preview.projectionSamples.length,
    portalTypes: buildPortalTypes(),
    primitiveRoutePlan,
    publishChecks: buildPublishChecks(primitiveRoutePlan),
    release: {
      releaseId: published.release.releaseId,
      primitiveReleaseId: published.release.primitiveReleaseId,
      liveReadsDraft: published.liveProjectionScope.readsDraft,
    },
    instantiation: {
      solutionId: "solution_dynamic_member_portfolio",
      solutionSlug: "member_portfolio",
      portalId: "portal_dynamic_member_portfolio",
      primitiveId: primitiveRoutePlan.instantiate.primitiveId,
      businessFunctionId: primitiveRoutePlan.instantiate.businessFunctionId,
      transition: primitiveRoutePlan.instantiate.emits,
    },
  };
}

function buildPortalTypes(): PortalBuilderPortalTypeOption[] {
  return [
    ["member", "Member", "member", "member_portal"],
    ["client", "Client", "client", "client_portal"],
    ["network", "Network", "company", "network_portal"],
    ["honoree_member", "Honoree member", "honoree_member", "member_portal"],
    ["document_room", "Document room", "document", "client_portal"],
  ].map(([id, label, objectClass, blueprintKind]) => ({
    id,
    label,
    objectClass,
    blueprintKind: blueprintKind as PortalBlueprint["portalKind"],
    available: true,
  }));
}

function buildPublishChecks(routePlan: PortalBuilderPrimitiveRoutePlan): PortalBuilderPublishCheck[] {
  return [{
    checkId: "blueprint",
    label: "Validate versioned blueprint",
    primitiveId: routePlan.publish,
    status: "passed",
  }, {
    checkId: "coverage",
    label: "Validate projection coverage",
    primitiveId: routePlan.projectionMaterialization,
    status: "passed",
  }, {
    checkId: "bindings",
    label: "Validate data, action, and tenant permission bindings",
    primitiveId: routePlan.instantiate.primitiveId,
    status: "passed",
  }, {
    checkId: "runtime",
    label: "Refresh runtime snapshot and lineage",
    primitiveId: routePlan.runtimeReads[0],
    status: "passed",
  }];
}
