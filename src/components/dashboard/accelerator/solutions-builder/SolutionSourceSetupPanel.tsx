"use client";

import { useMemo } from "react";
import { AcceleratorQuestionnairesWorkspace } from "@/components/dashboard/accelerator/questionnaires/AcceleratorQuestionnairesWorkspace";
import type { QuestionnaireTemplateSaveInput } from "@/components/dashboard/accelerator/questionnaires/questionnaires-client";
import type {
  AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates-shared";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import {
  buildSolutionSourceIntakePlan,
  findSourceIntakeContractForMapping,
  mapSourceMappingsFromQuestionnaireSections,
  withSolutionSourceIntakePlanMetadata,
  type AcceleratorSolutionSourceIntakeContract,
  type AcceleratorSolutionSourceIntakePlan,
} from "@/lib/accelerator/solutions/source-intake-contracts";
import {
  readPortalBuilderQuestionCopyOverrides,
} from "@/lib/accelerator/portal-builder/question-copy-overrides";
import type {
  AcceleratorSolutionDesignWorkspacePageData,
  AcceleratorSolutionEditorPayload,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";

type ReadyBuilder = NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
type ReadySolution = NonNullable<AcceleratorSolutionDesignWorkspacePageData["solution"]>;

export type SolutionSourceConnectorSaveInput = {
  connectorBindings: readonly unknown[];
  sourceIntakeSections: QuestionnaireTemplateSaveInput["sections"];
  sourceKind: string;
  sourceMappings: ReadySolution["sourceMappings"];
};

type ConnectorBindingRecord = {
  bindingId: string;
  connectionState: "connected" | "disabled" | "needs_credentials";
  displayName: string;
  metadata: Record<string, unknown>;
  primitiveRoute: string;
  sourceKind: string;
};

export function SolutionSourceSetupPanel({
  builder,
  onClose,
  onSave,
  selectedSourceMappingId,
  solution,
  tenantSlug,
}: {
  builder: ReadyBuilder;
  busy: boolean;
  onClose: () => void;
  onSave: (input: SolutionSourceConnectorSaveInput) => void | Promise<void>;
  selectedSourceMappingId: string | null;
  solution: ReadySolution;
  tenantSlug: string;
}) {
  const selectedMapping = solution.sourceMappings.find((mapping) => mapping.mappingId === selectedSourceMappingId) ?? null;
  const sourceTemplate = useMemo(() => {
    if (!selectedMapping) return null;
    const plan = buildSelectedSourceIntakePlan({ builder, selectedMapping, solution });
    const contract = findSourceIntakeContractForMapping(plan, selectedMapping.mappingId);
    return buildSourceQuestionnaireTemplate({ contract, plan, selectedMapping, solution });
  }, [builder, selectedMapping, solution]);

  if (!selectedMapping || !sourceTemplate) return null;

  return (
    <AcceleratorQuestionnairesWorkspace
      builderBackLabel="Portal blocks"
      initialActiveSlug={sourceTemplate.template.questionnaireSlug}
      onExit={onClose}
      tenantSlug={tenantSlug}
      templates={[sourceTemplate]}
      transport={{
        templateApiBasePath: "/api/accelerator/questionnaires",
        tenantSlug,
        saveTemplate: async (payload) => {
          await onSave(buildSaveInputFromQuestionnaire({
            payload,
            selectedMapping,
            solution,
          }));
          return {
            template: buildSavedQuestionnaireTemplate({
              payload,
              previousTemplate: sourceTemplate.template,
            }),
          };
        },
      }}
      uiConfig={{
        ask: {
          assistantName: "Ask",
          processingDescription: "Ask is checking member instantiation intake coverage.",
          workingLabel: "Ask is working",
          workingPlaceholder: "Ask is working on your answer...",
        },
        questionnaire: {
          aiGenerationDescription: "Draft member setup questions from the portal widget contracts.",
          dataSourceBaseLabel: `${selectedMapping.sourceKind} member source`,
          dataSourceWorkspaceFallback: "Member instantiation intake",
          fieldLabel: "Member object field",
        },
        requests: {
          defaultDescription: "Member instantiation source request.",
          frameTitle: "Member instantiation request workspace",
          sourceReference: "accelerator_solution_source_intake",
        },
        workspaceLabel: "Member instantiation intake",
        workspaceSublabel: solution.title,
      }}
    />
  );
}

function buildSelectedSourceIntakePlan(args: {
  builder: ReadyBuilder;
  selectedMapping: ReadySolution["sourceMappings"][number];
  solution: ReadySolution;
}) {
  return buildSolutionSourceIntakePlan({
    objectClass: args.solution.objectClass,
    portalId: args.solution.portalId,
    questionCopyOverrides: readPortalBuilderQuestionCopyOverrides(args.solution.metadata),
    solutionSlug: args.solution.solutionSlug,
    sourceMappings: [args.selectedMapping],
    tenantId: args.solution.tenantId,
    title: args.solution.title,
    widgetContracts: args.builder.blockRows.map((block) => ({
      blockId: block.blockId,
      dataMappingPaths: block.dataMappingPaths,
      instanceId: block.id,
      label: block.label,
      mappingMode: block.mappingMode,
      projectionPrimitiveId: block.contractPrimitive,
      renderSurfaces: block.contractLanguage.render_surfaces,
      runtimeContractHash: block.contractLanguage.language_hash,
      runtimeFieldPaths: block.runtimeFieldPaths,
      runtimeKind: block.runtimeKind,
      runtimeSubblockIds: block.contractLanguage.subblocks.map((subblock) => subblock.id),
      runtimeSubblocks: block.contractLanguage.subblocks.map((subblock) => ({
        id: subblock.id,
        tokenRoot: subblock.token_root,
      })),
      sourceBindingKind: block.sourceBindingKind,
      widgetId: block.widgetId,
    })),
  });
}

function buildSourceQuestionnaireTemplate(args: {
  contract: AcceleratorSolutionSourceIntakeContract | null;
  plan: AcceleratorSolutionSourceIntakePlan;
  selectedMapping: ReadySolution["sourceMappings"][number];
  solution: ReadySolution;
}): AcceleratorQuestionnaireWorkspaceTemplate {
  const requestBlock = args.contract
    ? args.plan.requestBlocks.find((block) => block.id === args.contract?.requestBlockId) ?? null
    : null;
  const section = {
    id: "source-intake",
    title: "Source questionnaire",
    description: `Maps ${args.selectedMapping.sourceKind} answers into ${args.solution.objectClass}.`,
    blocks: requestBlock ? [requestBlock] : [],
  };
  const template = {
    id: args.plan.questionnaireId,
    tenantId: args.solution.tenantId,
    questionnaireSlug: args.plan.questionnaireSlug,
    kind: "triggered_survey",
    deliveryMode: "portal_request",
    status: "draft",
    title: `${titleFromSlug(args.selectedMapping.sourceKind)} intake`,
    description: "Members answer this after login so source events can create and populate their portal object.",
    sections: [section],
    distribution: {
      publicLink: null,
      reminderCadence: "Manual",
      submissionDeadline: null,
      autoCreateProfile: false,
      notifyOperators: true,
      cadence: null,
      triggerType: null,
      readinessThreshold: null,
      goalEventType: null,
    },
    integration: { airtable: null },
    ui: {
      eyebrow: "Source questionnaire",
      cardDescription: "Member instantiation intake",
      featured: false,
      cardScheduleLabel: "Member fills after login",
      cardStatLabel: `${requestBlock?.fields.length ?? 0} fields`,
      cardResponseRateLabel: null,
      highlightedResponseCount: null,
      builderVisibleSectionIds: ["source-intake"],
      builderVisibleQuestionCount: null,
      pipeline: null,
      latestActivity: null,
    },
    metadata: withSolutionSourceIntakePlanMetadata({
      estimatedMinutes: 5,
      solutionSlug: args.solution.solutionSlug,
      sourceMappingId: args.selectedMapping.mappingId,
    }, args.plan),
    createdBy: null,
    updatedBy: null,
    createdAt: null,
    updatedAt: null,
  } satisfies AcceleratorQuestionnaireTemplateRecord;

  return {
    template,
    questionCount: section.blocks.length,
    responseSummary: { responded: 0, total: 0, pending: 0, inReview: 0, responseRate: null },
    responseRows: [],
  };
}

function buildSaveInputFromQuestionnaire(args: {
  payload: QuestionnaireTemplateSaveInput;
  selectedMapping: ReadySolution["sourceMappings"][number];
  solution: ReadySolution;
}): SolutionSourceConnectorSaveInput {
  const sourceMappings = mapSourceMappingsFromQuestionnaireSections({
    sections: args.payload.sections,
    sourceMappings: args.solution.sourceMappings,
  });
  const connector = buildConnectorBinding({
    existing: findConnectorBinding(args.solution.connectorBindings, args.selectedMapping),
    payload: args.payload,
    selectedMapping: args.selectedMapping,
  });
  return {
    connectorBindings: replaceConnectorBinding(args.solution.connectorBindings, connector),
    sourceIntakeSections: args.payload.sections,
    sourceKind: args.selectedMapping.sourceKind,
    sourceMappings,
  };
}

function buildSavedQuestionnaireTemplate(args: {
  payload: QuestionnaireTemplateSaveInput;
  previousTemplate: AcceleratorQuestionnaireTemplateRecord;
}) {
  return {
    ...args.previousTemplate,
    ...args.payload,
    description: args.payload.description ?? "",
    updatedAt: new Date().toISOString(),
  } satisfies AcceleratorQuestionnaireTemplateRecord;
}

function buildConnectorBinding(args: {
  existing: ConnectorBindingRecord | null;
  payload: QuestionnaireTemplateSaveInput;
  selectedMapping: ReadySolution["sourceMappings"][number];
}): ConnectorBindingRecord {
  const sourceRef = readString(args.payload.integration.airtable?.sourceTable)
    ?? args.payload.questionnaireSlug;
  const connected = args.payload.integration.airtable?.connected === true
    || args.selectedMapping.sourceKind === "manual"
    || args.selectedMapping.sourceKind === "portal_upload";
  return {
    bindingId: args.existing?.bindingId ?? `connector_binding_${args.selectedMapping.sourceKind}_${args.selectedMapping.mappingId}`,
    connectionState: connected ? "connected" : args.existing?.connectionState ?? "needs_credentials",
    displayName: args.payload.title,
    primitiveRoute: "accelerator.source.capture",
    sourceKind: args.selectedMapping.sourceKind,
    metadata: {
      ...args.existing?.metadata,
      configuredBy: connected ? "operator_authored_member_intake" : args.existing?.metadata.configuredBy ?? null,
      intakeQuestionnaireId: args.payload.questionnaireSlug,
      sourceMappingId: args.selectedMapping.mappingId,
      sourceRef,
    },
  };
}

function replaceConnectorBinding(bindings: readonly unknown[], nextBinding: ConnectorBindingRecord) {
  let replaced = false;
  const next = bindings.map((binding) => {
    const record = readConnectorBinding(binding);
    if (record && isSameConnectorBinding(record, nextBinding)) {
      replaced = true;
      return nextBinding;
    }
    return binding;
  });
  return replaced ? next : [...next, nextBinding];
}

function findConnectorBinding(bindings: readonly unknown[], mapping: AcceleratorSolutionEditorPayload["sourceMappings"][number]) {
  const records = bindings.map(readConnectorBinding).filter((binding): binding is ConnectorBindingRecord => Boolean(binding));
  return records.find((binding) => binding.metadata.sourceMappingId === mapping.mappingId)
    ?? records.find((binding) => binding.sourceKind === mapping.sourceKind)
    ?? null;
}

function isSameConnectorBinding(current: ConnectorBindingRecord, next: ConnectorBindingRecord) {
  return current.bindingId === next.bindingId
    || current.metadata.sourceMappingId === next.metadata.sourceMappingId
    || (current.sourceKind === next.sourceKind && !current.metadata.sourceMappingId);
}

function readConnectorBinding(value: unknown): ConnectorBindingRecord | null {
  const record = readRecord(value);
  if (!record) return null;
  return {
    bindingId: readString(record.bindingId) ?? "",
    connectionState: readConnectionState(record.connectionState),
    displayName: readString(record.displayName) ?? "Source binding",
    metadata: readRecord(record.metadata) ?? {},
    primitiveRoute: readString(record.primitiveRoute) ?? "accelerator.source.capture",
    sourceKind: readString(record.sourceKind) ?? "manual",
  };
}

const readConnectionState = (value: unknown): ConnectorBindingRecord["connectionState"] => value === "connected" || value === "disabled" || value === "needs_credentials" ? value : "needs_credentials";

const readRecord = (value: unknown): Record<string, unknown> | null => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const readString = (value: unknown) => typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
const titleFromSlug = (value: string) => value.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
