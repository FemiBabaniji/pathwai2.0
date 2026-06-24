import { ACCELERATOR_PORTAL_OBJECT_CLASSES } from "@/lib/accelerator/object-system";
import { assertPortalBuilderBlockRenderOnly, buildPortalBlockRuntimeLanguageManifest, listPortalBuilderBlocks, type PortalBuilderPrimitiveRoutePlan } from "@/lib/accelerator/portal-builder";
import { isExplicitMetricThreshold } from "../metric-contracts";
import { ACCELERATOR_PORTAL_SOLUTION_TYPES } from "./constants";
import { evaluatePublishDataSourceReadiness } from "./connectors";
import { check } from "./utils";
import type { ClientPortalSolutionDraft, ClientPortalSolutionValidationCheck } from "./types";

export function buildClientPortalValidationChecks(args: {
  draft: ClientPortalSolutionDraft;
  requirePortalBinding: boolean;
  routePlan: PortalBuilderPrimitiveRoutePlan;
}) {
  const draft = args.draft;
  const blocksById = new Map(listPortalBuilderBlocks().map((block) => [block.blockId, block]));
  const contractLanguageManifest = buildPortalBlockRuntimeLanguageManifest({
    blockInstances: draft.blueprint.blockInstances,
    functionBindings: draft.functionBindings,
  });
  const checks: ClientPortalSolutionValidationCheck[] = [
    checkSolutionType(draft),
    checkBlueprintBlocks(draft, blocksById),
    checkSourceMappings(draft),
    checkFunctionBindings(draft),
    checkPrimitiveRoute(args.routePlan),
    checkContractLanguage(draft, contractLanguageManifest),
    checkMetricContracts(draft),
  ];

  if (args.requirePortalBinding) {
    checks.push(...buildPortalBindingChecks(draft));
  }

  return checks;
}

function checkSolutionType(draft: ClientPortalSolutionDraft) {
  return check(
    "solution.type",
    ACCELERATOR_PORTAL_SOLUTION_TYPES.includes(draft.solutionType)
      && draft.blueprint.portalKind === draft.solutionType
      && ACCELERATOR_PORTAL_OBJECT_CLASSES.includes(draft.objectClass)
      && draft.blueprint.objectClass === draft.objectClass,
    "Solution blueprint matches its portal kind and object-class contract.",
  );
}

function checkBlueprintBlocks(
  draft: ClientPortalSolutionDraft,
  blocksById: Map<string, ReturnType<typeof listPortalBuilderBlocks>[number]>,
) {
  return check(
    "blueprint.blocks",
    draft.blueprint.blockInstances.length > 0
      && draft.blueprint.blockInstances.every((instance) => {
        const block = blocksById.get(instance.blockId);
        if (!block) return false;
        assertPortalBuilderBlockRenderOnly(block);
        return block.supportedObjectClasses.includes(draft.objectClass);
      }),
    "Every selected block is render-only and supports the solution object class.",
  );
}

function checkSourceMappings(draft: ClientPortalSolutionDraft) {
  return check(
    "source.mappings",
    draft.sourceMappings.length > 0
      && draft.sourceMappings.every((mapping) => (
        mapping.objectClass === draft.objectClass
        && draft.blueprint.sourceMappingIds.includes(mapping.mappingId)
      )),
    "Source mappings target the solution object class and are referenced by the blueprint.",
  );
}

function checkFunctionBindings(draft: ClientPortalSolutionDraft) {
  return check(
    "function.bindings",
    draft.functionBindings.length > 0
      && draft.functionBindings.every((binding) => (
        binding.runtimeOnly
        && binding.allowedObjectClasses.includes(draft.objectClass)
        && draft.blueprint.functionBindingIds.includes(binding.bindingId)
      )),
    "Widget actions execute only through primitive runtime bindings.",
  );
}

function checkPrimitiveRoute(routePlan: PortalBuilderPrimitiveRoutePlan) {
  return check(
    "primitive.route",
    routePlan.instantiate.primitiveId === "accelerator.portal.instantiate_solution"
      && routePlan.instantiate.businessFunctionId === "function.portal.instantiate_solution"
      && routePlan.liveReadsDraft === false,
    "Publishing tiers to the root portal instantiation primitive and live reads never read drafts.",
  );
}

function checkContractLanguage(
  draft: ClientPortalSolutionDraft,
  manifest: ReturnType<typeof buildPortalBlockRuntimeLanguageManifest>,
) {
  return check(
    "contract.language",
    manifest.languages.length === draft.blueprint.blockInstances.length
      && manifest.languages.every((language) => (
        language.schema === "accelerator.portal_block_runtime_language"
        && language.compiled.instantiationPrimitiveId === "accelerator.portal.instantiate_solution"
        && language.compiled.readRuntimeSnapshotPrimitiveId === "accelerator.snapshot.read_runtime"
        && language.compiled.temporalWorkflowType === "accelerator.workflow.source_event_ingestion"
        && language.render_surfaces.join(",") === "compact,sidebar,workspace"
        && language.subblocks.length > 0
        && language.runtime_dsl.includes(`${language.render}.compact + ${language.render}.sidebar + ${language.render}.workspace`)
        && language.runtime_dsl.includes("subblock.")
      ))
      && (!draft.blueprintRelease
        || draft.blueprintRelease.contractLanguageManifestHash === manifest.manifest_hash),
    "Every widget compiles to a block runtime language program bound to instantiate_solution, snapshot reads, and Temporal.",
  );
}

function checkMetricContracts(draft: ClientPortalSolutionDraft) {
  return check(
    "metric.contracts",
    draft.metricContracts.length > 0
      && draft.metricContracts.every((contract) => (
        contract.contractId.length > 0
        && contract.primitive === "accelerator.solution.define_metrics"
        && contract.writesTo === "solution_metric_contracts"
        && contract.activityName === "write_metric_snapshot"
        && contract.temporalWorkflow === "accelerator.workflow.source_event_ingestion"
        && contract.recordState === "persisted"
        && contract.requiredForPublish
        && (contract.operator === "gte" || contract.operator === "lte")
        && isExplicitMetricThreshold(contract.threshold)
      )),
    "Metric contracts are persisted solution_metric_contracts records evaluated by Temporal write_metric_snapshot.",
  );
}

function buildPortalBindingChecks(draft: ClientPortalSolutionDraft) {
  const readiness = evaluatePublishDataSourceReadiness(draft);
  return [
    check(
      "portal.binding",
      Boolean(draft.portalId)
        && draft.sourceMappings.every((mapping) => mapping.portalId === draft.portalId)
        && draft.connectorBindings.every((binding) => binding.bindingId.length > 0),
      "Publishing has a bound portal id and connector bindings.",
    ),
    check(
      "source.bindings.live",
      readiness.ok,
      readiness.ok
        ? "Every publish source mapping has an explicitly configured live connector binding."
        : readiness.failures.join(" "),
    ),
  ];
}
