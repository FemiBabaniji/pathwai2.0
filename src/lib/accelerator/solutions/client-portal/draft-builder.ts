import { buildPortalFunctionBindingsForBlock, buildPortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { readPortalBuilderQuestionCopyOverrides } from "@/lib/accelerator/portal-builder/question-copy-overrides";
import { buildDefaultClientPortalMetricContracts, readMetricContractsFromMetadata } from "../metric-contracts";
import { buildSolutionSourceIntakePlan, withSolutionSourceIntakePlanMetadata } from "../source-intake-contracts";
import { buildClientPortalBlueprint, selectClientPortalBlocks } from "./blueprint-builder";
import { buildDefaultConnectorBindings } from "./connector-defaults";
import { buildMemberInstantiationSourceMappingsFromBlocks, buildSourceFieldMappingsForKind, normalizeSourceKinds } from "./source-mapping-builder";
import { buildSourceIntakeWidgetContractsFromBlueprint } from "./widget-contract-builder";
import { emptyValidation, buildSolutionDesignSessionId, normalizePortalObjectClass, normalizePortalSolutionType, normalizeSolutionSlug, readNonEmptyString, titleFromSlug } from "./utils";
import { validateClientPortalSolutionDraft } from "./validation";
import type { ClientPortalSolutionDraft, CreateClientPortalSolutionDraftInput } from "./types";

export function buildClientPortalSolutionDraft(
  input: CreateClientPortalSolutionDraftInput,
): ClientPortalSolutionDraft {
  const generatedAt = input.generatedAt ?? new Date().toISOString();
  const solutionType = normalizePortalSolutionType(input.solutionType ?? null);
  const objectClass = normalizePortalObjectClass(input.objectClass ?? null, solutionType);
  const solutionSlug = normalizeSolutionSlug(input.solutionSlug ?? input.title ?? "client-portal");
  const title = readNonEmptyString(input.title) ?? titleFromSlug(solutionSlug);
  const solutionId = `solution_${solutionSlug.replace(/-/g, "_")}`;
  const blocks = selectClientPortalBlocks(input.selectedWidgetIds ?? null, objectClass, solutionType);
  const sourceKinds = normalizeSourceKinds(input.sourceKinds ?? null);
  const sourceMappings = buildInitialSourceMappings({
    blocks,
    input,
    objectClass,
    sourceKinds,
    solutionType,
  });
  const functionBindings = blocks
    .flatMap(buildPortalFunctionBindingsForBlock)
    .filter((binding) => binding.allowedObjectClasses.includes(objectClass));
  const blueprint = buildClientPortalBlueprint({
    tenantId: input.tenantId,
    solutionType,
    objectClass,
    solutionSlug,
    blocks,
    sourceMappings,
    functionBindings,
    generatedAt,
  });
  const connectorBindings = input.connectorBindings?.length
    ? [...input.connectorBindings]
    : buildDefaultConnectorBindings({
        tenantId: input.tenantId,
        solutionSlug,
        portalId: null,
        sourceMappings,
      });
  const inputMetadata = input.metadata ?? {};
  const metricContracts = readMetricContractsFromMetadata(inputMetadata)
    ?? buildDefaultClientPortalMetricContracts({
      blockInstances: blueprint.blockInstances,
      solutionId,
      sourceMappings,
      tenantId: input.tenantId,
    });
  const sourceIntakePlan = buildDraftSourceIntakePlan({
    blocks,
    blueprint,
    generatedAt,
    inputMetadata,
    objectClass,
    solutionSlug,
    sourceMappings,
    tenantId: input.tenantId,
    title,
  });
  const baseDraft = buildBaseDraft({
    blueprint,
    connectorBindings,
    functionBindings,
    generatedAt,
    input,
    inputMetadata,
    metricContracts,
    objectClass,
    solutionId,
    solutionIntakePlan: sourceIntakePlan,
    solutionSlug,
    solutionType,
    sourceMappings,
    title,
  });

  return {
    ...baseDraft,
    validation: validateClientPortalSolutionDraft(baseDraft, { checkedAt: generatedAt }),
  };
}

function buildInitialSourceMappings(args: {
  blocks: ReturnType<typeof selectClientPortalBlocks>;
  input: Pick<CreateClientPortalSolutionDraftInput, "tenantId">;
  objectClass: ReturnType<typeof normalizePortalObjectClass>;
  sourceKinds: ReturnType<typeof normalizeSourceKinds>;
  solutionType: ReturnType<typeof normalizePortalSolutionType>;
}) {
  return args.sourceKinds.length > 0
    ? args.sourceKinds.map((sourceKind) => buildPortalSourceMapping({
        tenantId: args.input.tenantId,
        portalId: null,
        sourceKind,
        objectClass: args.objectClass,
        fieldMappings: buildSourceFieldMappingsForKind({
          blocks: args.blocks,
          sourceKind,
          solutionType: args.solutionType,
        }),
      }))
    : buildMemberInstantiationSourceMappingsFromBlocks({
        tenantId: args.input.tenantId,
        portalId: null,
        objectClass: args.objectClass,
        blocks: args.blocks,
        solutionType: args.solutionType,
      });
}

function buildBaseDraft(args: {
  blueprint: ClientPortalSolutionDraft["blueprint"];
  connectorBindings: ClientPortalSolutionDraft["connectorBindings"];
  functionBindings: ClientPortalSolutionDraft["functionBindings"];
  generatedAt: string;
  input: Pick<CreateClientPortalSolutionDraftInput, "actorUserId" | "tenantId">;
  inputMetadata: Record<string, unknown>;
  metricContracts: ClientPortalSolutionDraft["metricContracts"];
  objectClass: ClientPortalSolutionDraft["objectClass"];
  solutionId: string;
  solutionIntakePlan: ReturnType<typeof buildDraftSourceIntakePlan>;
  solutionSlug: string;
  solutionType: ClientPortalSolutionDraft["solutionType"];
  sourceMappings: ClientPortalSolutionDraft["sourceMappings"];
  title: string;
}) {
  return {
    solutionDesignSessionId: buildSolutionDesignSessionId(args.input.tenantId, args.solutionSlug),
    tenantId: args.input.tenantId,
    solutionId: args.solutionId,
    solutionSlug: args.solutionSlug,
    title: args.title,
    solutionType: args.solutionType,
    objectClass: args.objectClass,
    status: "draft",
    portalId: null,
    blueprint: args.blueprint,
    sourceMappings: args.sourceMappings,
    functionBindings: args.functionBindings,
    connectorBindings: args.connectorBindings,
    blueprintRelease: null,
    portalInstance: null,
    releaseGraph: null,
    validation: emptyValidation(args.blueprint, args.generatedAt),
    metricContracts: args.metricContracts,
    metadata: withSolutionSourceIntakePlanMetadata({
      ...args.inputMetadata,
      solution_metric_contracts: args.metricContracts,
    }, args.solutionIntakePlan),
    createdBy: args.input.actorUserId,
    updatedBy: args.input.actorUserId,
    publishedAt: null,
    createdAt: null,
    updatedAt: args.generatedAt,
  } satisfies ClientPortalSolutionDraft;
}

function buildDraftSourceIntakePlan(args: {
  blocks: ReturnType<typeof selectClientPortalBlocks>;
  blueprint: ReturnType<typeof buildClientPortalBlueprint>;
  generatedAt: string;
  inputMetadata: Record<string, unknown>;
  objectClass: ReturnType<typeof normalizePortalObjectClass>;
  solutionSlug: string;
  sourceMappings: ReturnType<typeof buildInitialSourceMappings>;
  tenantId: string;
  title: string;
}) {
  return buildSolutionSourceIntakePlan({
    generatedAt: args.generatedAt,
    objectClass: args.objectClass,
    portalId: null,
    questionCopyOverrides: readPortalBuilderQuestionCopyOverrides(args.inputMetadata),
    solutionSlug: args.solutionSlug,
    sourceMappings: args.sourceMappings,
    tenantId: args.tenantId,
    title: args.title,
    widgetContracts: buildSourceIntakeWidgetContractsFromBlueprint({
      blueprint: args.blueprint,
      blocks: args.blocks,
    }),
  });
}
