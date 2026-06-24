import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import { PORTAL_BUILDER_PRIMITIVE_ROUTES } from "./primitive-routes";
import {
  parsePortalBlockRuntimeLanguage,
  serializePortalBlockRuntimeLanguage,
} from "./block-runtime-language-parser";
import {
  readMappingMode,
  readRuntimeKind,
  readStringArray,
} from "./block-runtime-language-readers";
import { defaultPortalBlockRuntimeSubblocks } from "./block-runtime-language-subblocks";

export {
  parsePortalBlockRuntimeLanguage,
  serializePortalBlockRuntimeLanguage,
} from "./block-runtime-language-parser";

export const ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_SCHEMA =
  "accelerator.portal_block_runtime_language";
export const ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_MANIFEST_SCHEMA =
  "accelerator.portal_block_runtime_manifest";
export const ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_VERSION = 1;
export const ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_MANIFEST_VERSION = 1;

export type PortalBlockRuntimeKind = "action_workflow" | "descriptive_read_model";
export type PortalBlockDataMappingMode = "ai_enriched" | "direct";

export type PortalBlockRuntimeSubblock = {
  cardinality: "many" | "one";
  id: string;
  input: string;
  parent: "widget" | string;
  path: string;
  render: string;
  token_root: string;
};

export type PortalBlockRuntimeLanguageAst = {
  action: string;
  canon_bank: string;
  data_bank: string;
  input: string;
  projection_runtime: string;
  render: string;
  render_surfaces: readonly ["compact", "sidebar", "workspace"];
  subblocks: readonly PortalBlockRuntimeSubblock[];
  widget: string;
};

export type PortalBlockRuntimeLanguageCompilation = {
  instantiationPrimitiveId: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateSolution;
  languageHash: string;
  materializeProjectionPrimitiveId: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.materializeWidgetOutput;
  readRuntimeSnapshotPrimitiveId: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.readRuntimeSnapshot;
  releaseGraphNodeType: "widget_runtime_contract";
  temporalActivities: readonly [
    "run_portal_business_functions",
    "materialize_projection_outbox",
    "read_runtime_snapshot",
    "write_metric_snapshot",
  ];
  temporalWorkflowType: "accelerator.workflow.source_event_ingestion";
};

export type PortalBlockRuntimeLanguage = PortalBlockRuntimeLanguageAst & {
  compiled: PortalBlockRuntimeLanguageCompilation;
  language_hash: string;
  runtime_dsl: string;
  schema: typeof ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_SCHEMA;
  source: {
    bindingKind: string;
    mappingMode: PortalBlockDataMappingMode;
    runtimeKind: PortalBlockRuntimeKind;
  };
  summary: string;
  version: typeof ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_VERSION;
};

export type PortalBlockRuntimeLanguageManifestEntry = PortalBlockRuntimeLanguage & {
  blockId: string;
  instanceId: string;
};

export type PortalBlockRuntimeLanguageManifest = {
  schema: typeof ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_MANIFEST_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_MANIFEST_VERSION;
  languages: readonly PortalBlockRuntimeLanguageManifestEntry[];
  manifest_hash: string;
};

export type PortalBlockRuntimeLanguageReaderContract = {
  dataEngineRead: "accelerator.data_engine.read_runtime_language";
  instantiationPrimitive: typeof PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateSolution;
  latentAiMcpResource: "mcp.accelerator.portal_runtime_language";
  portalPrimitiveRead: "accelerator.portal.read_widget_runtime_language";
  subblocks: readonly PortalBlockRuntimeSubblock[];
  surfaces: PortalBlockRuntimeLanguageAst["render_surfaces"];
  widget: string;
};

export function buildPortalBlockRuntimeLanguage(args: {
  actionPrimitiveIds: readonly string[];
  mappingMode: PortalBlockDataMappingMode;
  projectionPrimitiveId: string;
  sourceBindingKind: string;
  runtimeKind: PortalBlockRuntimeKind;
  subblocks?: readonly PortalBlockRuntimeSubblock[];
  widgetId: string;
}): PortalBlockRuntimeLanguage {
  const projectionRuntime = args.runtimeKind === "action_workflow"
    ? "runtime.temporal.action"
    : "projection.read_model";
  const actionPrimitiveId = args.actionPrimitiveIds[0] ?? args.projectionPrimitiveId;
  const ast = {
    action: `action.${actionPrimitiveId}`,
    canon_bank: args.runtimeKind === "action_workflow" ? "canon_bank.proposal" : "canon_bank.read_only",
    data_bank: `data_bank.${args.runtimeKind === "action_workflow" ? "workflow" : "datapack"}.${args.mappingMode}`,
    input: `input.${args.sourceBindingKind}`,
    projection_runtime: projectionRuntime,
    render: `render.${args.widgetId}`,
    render_surfaces: ["compact", "sidebar", "workspace"],
    subblocks: args.subblocks?.length ? args.subblocks : defaultPortalBlockRuntimeSubblocks(args.widgetId),
    widget: args.widgetId,
  } satisfies PortalBlockRuntimeLanguageAst;
  const runtimeDsl = serializePortalBlockRuntimeLanguage(ast);
  const languageHash = hashAcceleratorPrimitiveValue(ast);
  const language = {
    ...ast,
    compiled: compilePortalBlockRuntimeLanguage(ast, languageHash),
    language_hash: languageHash,
    runtime_dsl: runtimeDsl,
    schema: ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_SCHEMA,
    source: {
      bindingKind: args.sourceBindingKind,
      mappingMode: args.mappingMode,
      runtimeKind: args.runtimeKind,
    },
    summary: summarizePortalBlockRuntimeLanguage(ast),
    version: ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_VERSION,
  } satisfies PortalBlockRuntimeLanguage;
  return assertPortalBlockRuntimeLanguage(language);
}

export function buildPortalBlockRuntimeLanguageManifest(args: {
  blockInstances: readonly {
    blockId: string;
    config?: Record<string, unknown> | null;
    dataBinding?: {
      projectionPrimitiveId?: string | null;
      sourceBindingKind?: string | null;
    } | null;
    instanceId: string;
    widgetId: string;
  }[];
  functionBindings?: readonly {
    blockId: string;
    primitiveId: string;
  }[];
}): PortalBlockRuntimeLanguageManifest {
  const languages = args.blockInstances.map((block) => {
    const bindingActionPrimitiveIds = args.functionBindings
      ?.filter((binding) => (
        binding.blockId === block.blockId || binding.blockId === block.widgetId || binding.blockId === block.instanceId
      ))
      .map((binding) => binding.primitiveId) ?? [];
    const actionPrimitiveIds = [
      ...new Set([
        ...readStringArray(block.config?.actionPrimitiveIds),
        ...bindingActionPrimitiveIds,
      ]),
    ];
    return {
      ...buildPortalBlockRuntimeLanguageForBlueprintBlock({
        actionPrimitiveIds,
        mappingMode: readMappingMode(block.config?.mappingMode),
        projectionPrimitiveId: block.dataBinding?.projectionPrimitiveId ?? "accelerator.projection.materialize_outbox",
        runtimeKind: readRuntimeKind(block.config?.runtimeKind),
        sourceBindingKind: block.dataBinding?.sourceBindingKind ?? "unbound",
        widgetId: block.widgetId,
      }),
      blockId: block.blockId,
      instanceId: block.instanceId,
    } satisfies PortalBlockRuntimeLanguageManifestEntry;
  });

  return {
    schema: ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_MANIFEST_SCHEMA,
    version: ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_MANIFEST_VERSION,
    languages,
    manifest_hash: hashAcceleratorPrimitiveValue(languages),
  };
}

export function buildPortalBlockRuntimeLanguageForBlueprintBlock(args: {
  actionPrimitiveIds: readonly string[];
  mappingMode?: PortalBlockDataMappingMode;
  projectionPrimitiveId: string;
  sourceBindingKind: string;
  subblocks?: readonly PortalBlockRuntimeSubblock[];
  runtimeKind?: PortalBlockRuntimeKind;
  widgetId: string;
}) {
  return buildPortalBlockRuntimeLanguage({
    actionPrimitiveIds: args.actionPrimitiveIds,
    mappingMode: args.mappingMode ?? "direct",
    projectionPrimitiveId: args.projectionPrimitiveId,
    sourceBindingKind: args.sourceBindingKind,
    subblocks: args.subblocks,
    runtimeKind: args.runtimeKind ?? inferRuntimeKind(args.actionPrimitiveIds),
    widgetId: args.widgetId,
  });
}

export function compilePortalBlockRuntimeLanguage(
  ast: PortalBlockRuntimeLanguageAst,
  languageHash = hashAcceleratorPrimitiveValue(ast),
): PortalBlockRuntimeLanguageCompilation {
  assertPortalBlockRuntimeLanguageAst(ast);
  return {
    instantiationPrimitiveId: PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateSolution,
    languageHash,
    materializeProjectionPrimitiveId: PORTAL_BUILDER_PRIMITIVE_ROUTES.materializeWidgetOutput,
    readRuntimeSnapshotPrimitiveId: PORTAL_BUILDER_PRIMITIVE_ROUTES.readRuntimeSnapshot,
    releaseGraphNodeType: "widget_runtime_contract",
    temporalActivities: [
      "run_portal_business_functions",
      "materialize_projection_outbox",
      "read_runtime_snapshot",
      "write_metric_snapshot",
    ],
    temporalWorkflowType: "accelerator.workflow.source_event_ingestion",
  };
}

export function buildPortalBlockRuntimeLanguageReaderContract(
  language: PortalBlockRuntimeLanguage,
): PortalBlockRuntimeLanguageReaderContract {
  assertPortalBlockRuntimeLanguage(language);
  return {
    dataEngineRead: "accelerator.data_engine.read_runtime_language",
    instantiationPrimitive: language.compiled.instantiationPrimitiveId,
    latentAiMcpResource: "mcp.accelerator.portal_runtime_language",
    portalPrimitiveRead: "accelerator.portal.read_widget_runtime_language",
    subblocks: language.subblocks,
    surfaces: language.render_surfaces,
    widget: language.widget,
  };
}

export function assertPortalBlockRuntimeLanguage(
  language: PortalBlockRuntimeLanguage,
): PortalBlockRuntimeLanguage {
  assertPortalBlockRuntimeLanguageAst(language);
  if (language.schema !== ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_SCHEMA) {
    throw new Error("Portal block runtime language has an invalid schema.");
  }
  if (language.version !== ACCELERATOR_PORTAL_BLOCK_RUNTIME_LANGUAGE_VERSION) {
    throw new Error("Portal block runtime language has an invalid version.");
  }
  if (language.runtime_dsl !== serializePortalBlockRuntimeLanguage(language)) {
    throw new Error("Portal block runtime language DSL does not round-trip from the AST.");
  }
  if (language.language_hash !== hashAcceleratorPrimitiveValue(stripRuntimeLanguageMetadata(language))) {
    throw new Error("Portal block runtime language hash must be derived from the AST only.");
  }
  if (language.compiled.languageHash !== language.language_hash) {
    throw new Error("Compiled portal block runtime language must carry the AST hash.");
  }
  if (language.compiled.instantiationPrimitiveId !== PORTAL_BUILDER_PRIMITIVE_ROUTES.instantiateSolution) {
    throw new Error("Portal block runtime language must compile into the instantiation primitive.");
  }
  return language;
}

export function assertPortalBlockRuntimeLanguageAst(ast: PortalBlockRuntimeLanguageAst) {
  if (!ast.input.startsWith("input.")) throw new Error("Runtime language input must use input.*.");
  if (!ast.data_bank.startsWith("data_bank.")) throw new Error("Runtime language data bank must use data_bank.*.");
  if (!/^(projection|runtime)\./.test(ast.projection_runtime)) {
    throw new Error("Runtime language projection/runtime must use projection.* or runtime.*.");
  }
  if (ast.render !== `render.${ast.widget}`) {
    throw new Error("Runtime language render target must match the widget id.");
  }
  if (ast.render_surfaces.join(",") !== "compact,sidebar,workspace") {
    throw new Error("Runtime language must expose compact, sidebar, and workspace renders.");
  }
  for (const subblock of ast.subblocks) assertPortalBlockRuntimeSubblock(ast, subblock);
  if (!ast.action.startsWith("action.accelerator.")) {
    throw new Error("Runtime language action must bind an accelerator primitive.");
  }
  if (!ast.canon_bank.startsWith("canon_bank.")) {
    throw new Error("Runtime language canon bank must use canon_bank.*.");
  }
}

function summarizePortalBlockRuntimeLanguage(ast: PortalBlockRuntimeLanguageAst) {
  return [
    ast.input,
    ast.data_bank,
    ast.projection_runtime,
    `${ast.render}.compact + ${ast.render}.sidebar + ${ast.render}.workspace`,
    `subblocks.${ast.subblocks.length}`,
    ast.action,
    ast.canon_bank,
  ].join(" -> ");
}

function stripRuntimeLanguageMetadata(language: PortalBlockRuntimeLanguage): PortalBlockRuntimeLanguageAst {
  return {
    action: language.action,
    canon_bank: language.canon_bank,
    data_bank: language.data_bank,
    input: language.input,
    projection_runtime: language.projection_runtime,
    render: language.render,
    render_surfaces: language.render_surfaces,
    subblocks: language.subblocks,
    widget: language.widget,
  };
}

function assertPortalBlockRuntimeSubblock(
  ast: PortalBlockRuntimeLanguageAst,
  subblock: PortalBlockRuntimeSubblock,
) {
  if (!/^[A-Za-z0-9_.-]+$/.test(subblock.id)) throw new Error("Runtime subblock id is invalid.");
  if (subblock.parent !== "widget" && !ast.subblocks.some((parent) => parent.id === subblock.parent)) {
    throw new Error("Runtime subblock parent must reference the widget root or another subblock.");
  }
  if (!subblock.path.startsWith(`${ast.widget}.`)) {
    throw new Error("Runtime subblock path must be scoped to the widget.");
  }
  if (!subblock.input.startsWith("input.")) throw new Error("Runtime subblock input must use input.*.");
  if (!subblock.render.startsWith(`${ast.render}.subblock.`)) {
    throw new Error("Runtime subblock render target must be scoped to the widget render.");
  }
  if (!/^(datapack|workflow|projection|action)\./.test(subblock.token_root)) {
    throw new Error("Runtime subblock token root must use a known runtime namespace.");
  }
}

function inferRuntimeKind(actionPrimitiveIds: readonly string[]): PortalBlockRuntimeKind {
  return actionPrimitiveIds.length > 0 ? "action_workflow" : "descriptive_read_model";
}
