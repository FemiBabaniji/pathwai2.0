import { createHmac, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import {
  ACCELERATOR_BLOCK_POCKET_MCP_INPUT_SCHEMA,
  ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE,
  ACCELERATOR_BLOCK_POCKET_MCP_TOOLS,
  AcceleratorBlockPocketMcpAuditOutputSchema,
  AcceleratorBlockPocketMcpRouteOutputSchema,
} from "@/lib/accelerator/block-pocket-mcp-contracts";
import { createDurableBlockPocketMcpPortalLoader } from "@/lib/accelerator/block-pocket-mcp-durable-loader";
import {
  BLOCK_POCKET_MCP_RESOURCE_TEXT,
  buildBlockPocketMcpAuditResponse,
  buildBlockPocketMcpRouteResponse,
  type BlockPocketMcpRuntimeOptions,
} from "@/lib/accelerator/block-pocket-mcp-primitives";
import {
  createDurableBlockPocketMcpScopeAuthorizer,
} from "@/lib/accelerator/block-pocket-mcp-scope-authorization";
import {
  ACCELERATOR_MCP_OUTPUT_TOOLS,
  inspectMcpOutputReceipt,
  inspectMcpProjectionFreshness,
  proposeMcpOutputMaterialization,
  readMcpCitationPacket,
  type AcceleratorMcpOutputActor,
  type McpOutputDurableStore,
} from "@/lib/accelerator/output-plane";
import {
  createSupabaseAcceleratorStateEngineStore,
  type Scope,
} from "@/lib/accelerator/state-engine";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import {
  createProductionSupabasePrimitiveRunStore,
  stableAcceleratorStringify,
} from "@/lib/accelerator/primitives";
import {
  ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
  ACCELERATOR_MEMBER_OBJECTS_MATERIALIZE_FUNCTION_ID,
  listAcceleratorPrimitiveFunctionCatalog,
  resolveAcceleratorPrimitiveTenantByIdentifier,
  type AcceleratorPrimitiveFunctionExecutionResult,
} from "@/lib/accelerator/platform/primitive-function-system";
import { executeAcceleratorPrimitiveFunctionViaTemporal } from "@/lib/accelerator/platform/primitive-function-temporal-execution";

const ACCELERATOR_OUTPUT_MCP_SERVER = {
  name: "accelerator-output-bus",
  version: "0.1.0",
} as const;

export const ACCELERATOR_OUTPUT_MCP_SCOPE_AUTH_SECRET_ENV = "ACCELERATOR_MCP_SCOPE_AUTH_SECRET";
const ACCELERATOR_OUTPUT_MCP_AUTH_MAX_TTL_MS = 10 * 60 * 1000;

const OUTPUT_TOOL_CAPABILITY_SCOPES = {
  [ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization]: "output.materialization.propose",
  [ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt]: "output.receipt.inspect",
  [ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness]: "output.freshness.inspect",
  [ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket]: "output.citation.read",
} as const;

export const ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS = {
  executePrimitiveFunction: "execute_primitive_function",
  generateDirectoryApp: "generate_directory_app",
  listPrimitiveFunctions: "list_primitive_functions",
  materializeMemberObjects: "materialize_member_objects",
} as const;

const PRIMITIVE_FUNCTION_TOOL_CAPABILITY_SCOPES = {
  [ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions]: "primitive.function.read",
  [ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction]: "primitive.function.execute",
  [ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp]: "primitive.function.execute",
  [ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects]: "primitive.function.execute",
} as const;

const PRIMITIVE_FUNCTION_TOOL_EXTRA_CAPABILITY_SCOPES = {
  [ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp]: ["directory.app.generate"],
  [ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects]: ["managed_object.materialize"],
} as const;

const ACCELERATOR_OUTPUT_MCP_RESOURCE = {
  name: "accelerator.output_bus.schema",
  uri: "accelerator://output-bus/schema",
  title: "Accelerator Output Bus MCP Schema",
  mimeType: "text/markdown",
} as const;

const OUTPUT_BUS_RESOURCE_TEXT = [
  "# Accelerator Output Bus MCP",
  "",
  "Allowed tools:",
  "- propose_output_materialization",
  "- inspect_output_receipt",
  "- inspect_projection_freshness",
  "- read_citation_packet",
  "- list_primitive_functions",
  "- execute_primitive_function",
  "- generate_directory_app",
  "- materialize_member_objects",
  "",
  "The server loads output routes and receipts from durable runtime scope.",
  "Primitive functions are loaded from accelerator_primitive_functions and tenant bindings, advertised as typed MCP tools, and executions are persisted as primitive function invocations.",
  "When launched with --tenant, --member, --managed-object, or --primitive-run, signed tool calls must match that scope.",
  "It does not expose raw customer payloads, direct object mutation, or writeback dispatch.",
].join("\n");

const OutputToolInputSchema = z.object({
  authorization: z.object({
    actorId: z.string().min(1),
    authorizationId: z.string().min(1),
    grantId: z.string().min(1),
    toolId: z.string().min(1),
    toolName: z.enum([
      ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
      ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
      ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness,
      ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket,
    ]),
    subjectUserId: z.string().min(1),
    tenantId: z.string().min(1),
    portalId: z.string().nullable(),
    dataPlaneId: z.string().min(1),
    runtimeScopeId: z.string().min(1),
    memberId: z.string().min(1).optional(),
    managedObjectId: z.string().min(1).optional(),
    primitiveRunId: z.string().min(1).optional(),
    outputRouteId: z.string().min(1).nullable(),
    receiptId: z.string().min(1),
    issuedAt: z.string().min(1),
    expiresAt: z.string().min(1),
    signature: z.string().min(32),
  }).strict(),
  outputRouteId: z.string().min(1).optional(),
  receiptId: z.string().min(1),
}).strict();

const OutputToolInputShape = OutputToolInputSchema.shape;

const PrimitiveFunctionToolAuthorizationSchema = z.object({
  actorId: z.string().min(1),
  authorizationId: z.string().min(1),
  grantId: z.string().min(1),
  toolId: z.string().min(1),
  toolName: z.enum([
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction,
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects,
  ]),
  subjectUserId: z.string().min(1),
  tenantId: z.string().min(1),
  runtimeScopeId: z.string().min(1),
  functionId: z.string().min(1).nullable(),
  memberId: z.string().min(1).optional(),
  managedObjectId: z.string().min(1).optional(),
  primitiveRunId: z.string().min(1).optional(),
  issuedAt: z.string().min(1),
  expiresAt: z.string().min(1),
  signature: z.string().min(32),
}).strict();

const PrimitiveFunctionToolInputSchema = z.object({
  appSlug: z.string().min(1).optional(),
  authorization: PrimitiveFunctionToolAuthorizationSchema,
  functionId: z.string().min(1).optional(),
  idempotencyKey: z.string().min(1).optional(),
  tenantSlug: z.string().min(1).optional(),
}).strict();

const PrimitiveFunctionToolInputShape = PrimitiveFunctionToolInputSchema.shape;

const DirectoryAppGenerateToolInputSchema = z.object({
  appSlug: z.string().min(1).optional(),
  authorization: PrimitiveFunctionToolAuthorizationSchema,
  idempotencyKey: z.string().min(1).optional(),
  tenantSlug: z.string().min(1).optional(),
}).strict();

const DirectoryAppGenerateToolInputShape = DirectoryAppGenerateToolInputSchema.shape;

const MemberObjectsMaterializeToolInputSchema = z.object({
  authorization: PrimitiveFunctionToolAuthorizationSchema,
  idempotencyKey: z.string().min(1).optional(),
  tenantSlug: z.string().min(1).optional(),
}).strict();

const MemberObjectsMaterializeToolInputShape = MemberObjectsMaterializeToolInputSchema.shape;

const GenericOutputShape = {
  result: z.unknown(),
} as const;

const BlockPocketRouteToolOutputShape = {
  result: AcceleratorBlockPocketMcpRouteOutputSchema.passthrough(),
} as const;

const BlockPocketAuditToolOutputShape = {
  result: AcceleratorBlockPocketMcpAuditOutputSchema.passthrough(),
} as const;

const PrimitiveFunctionExecutionScopeOutputSchema = z.object({
  managedObjectId: z.string().nullable(),
  memberId: z.string().nullable(),
  primitiveRunId: z.string().nullable(),
  requestedSurface: z.enum(["mcp", "operator", "server"]),
  toolName: z.string().nullable(),
}).strict();

const PrimitiveFunctionMcpDeliveryOutputSchema = z.object({
  functionId: z.string().min(1).optional(),
  outputRef: z.string().min(1),
  schema: z.literal("accelerator.primitive_function.mcp_delivery"),
  scope: PrimitiveFunctionExecutionScopeOutputSchema.optional(),
  structuredResult: z.literal("accelerator.primitive_function.execution_result"),
  temporalWorkflowId: z.string().min(1),
  toolName: z.string().min(1),
  version: z.literal(1),
}).passthrough();

const DirectoryAppGenerateToolOutputShape = {
  result: z.object({
    artifact: z.unknown().optional(),
    artifactId: z.string().min(1),
    bindingId: z.string().min(1),
    functionId: z.literal(ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID),
    invocationId: z.string().min(1),
    managedObjectId: z.string().nullable().optional(),
    memberId: z.string().nullable().optional(),
    mcpDelivery: PrimitiveFunctionMcpDeliveryOutputSchema,
    operatorRoutePath: z.string().min(1),
    outputRef: z.string().min(1),
    primitiveRunId: z.string().nullable().optional(),
    profileCount: z.number().int().nonnegative(),
    routePath: z.string().min(1),
    schema: z.literal("accelerator.primitive_function.execution_result"),
    scope: PrimitiveFunctionExecutionScopeOutputSchema,
    status: z.literal("succeeded"),
    tenantId: z.string().min(1),
    tenantSlug: z.string().min(1),
    temporalWorkflowId: z.string().min(1),
    version: z.literal(1),
  }).passthrough(),
} as const;

const MemberObjectsMaterializeToolOutputShape = {
  result: z.object({
    bindingId: z.string().min(1),
    functionId: z.literal(ACCELERATOR_MEMBER_OBJECTS_MATERIALIZE_FUNCTION_ID),
    invocationId: z.string().min(1),
    managedObjectCount: z.number().int().nonnegative(),
    managedObjectId: z.string().nullable().optional(),
    managedObjectIds: z.array(z.string().min(1)),
    memberId: z.string().nullable().optional(),
    mcpDelivery: PrimitiveFunctionMcpDeliveryOutputSchema,
    outputRef: z.string().min(1),
    primitiveRunId: z.string().nullable().optional(),
    schema: z.literal("accelerator.primitive_function.execution_result"),
    scope: PrimitiveFunctionExecutionScopeOutputSchema,
    status: z.literal("succeeded"),
    tenantId: z.string().min(1),
    tenantSlug: z.string().min(1),
    temporalWorkflowId: z.string().min(1),
    version: z.literal(1),
  }).passthrough(),
} as const;

export type AcceleratorOutputMcpRuntimeOptions = {
  blockPocketRuntime?: BlockPocketMcpRuntimeOptions | null;
  capabilityGrantStore?: AcceleratorOutputMcpCapabilityGrantStore | null;
  launchScope?: AcceleratorOutputMcpLaunchScope | null;
  outputStore?: McpOutputDurableStore | null;
  primitiveFunctionStore?: AcceleratorPrimitiveFunctionMcpStore | null;
  runtimeReadinessProbe?: (() => Promise<void> | void) | null;
  scopeAuthSecret?: string | null;
};

export type AcceleratorOutputMcpLaunchScope = {
  managedObjectId?: string | null;
  memberId?: string | null;
  primitiveRunId?: string | null;
  tenantId?: string | null;
};

export type AcceleratorOutputMcpScopeAuthorization = z.infer<typeof OutputToolInputSchema>["authorization"];
export type AcceleratorOutputMcpToolName = keyof typeof OUTPUT_TOOL_CAPABILITY_SCOPES;
export type AcceleratorPrimitiveFunctionMcpAuthorization = z.infer<typeof PrimitiveFunctionToolAuthorizationSchema>;
export type AcceleratorPrimitiveFunctionMcpToolName = keyof typeof PRIMITIVE_FUNCTION_TOOL_CAPABILITY_SCOPES;

export type AcceleratorOutputMcpCapabilityGrant = {
  actorId: string;
  capabilityScopes: readonly string[];
  expiresAt: string;
  grantId: string;
  resourceFilters: Record<string, unknown>;
  revokedAt: string | null;
  tenantId: string;
  toolId: string;
};

export type AcceleratorOutputMcpCapabilityGrantStore = {
  readCapabilityGrant: (args: {
    grantId: string;
    tenantId: string;
  }) => Promise<AcceleratorOutputMcpCapabilityGrant | null> | AcceleratorOutputMcpCapabilityGrant | null;
};

export type AcceleratorPrimitiveFunctionMcpStore = {
  executePrimitiveFunction: (args: {
    actorId: string;
    appSlug?: string | null;
    functionId: string;
    idempotencyKey?: string | null;
    managedObjectId?: string | null;
    memberId?: string | null;
    primitiveRunId?: string | null;
    tenantId: string;
    tenantSlug?: string | null;
    toolName?: string | null;
  }) => Promise<AcceleratorPrimitiveFunctionExecutionResult> | AcceleratorPrimitiveFunctionExecutionResult;
  listPrimitiveFunctions: (args: {
    functionId?: string | null;
    tenantId: string;
    tenantSlug?: string | null;
  }) => Promise<unknown> | unknown;
};

export function assertAcceleratorOutputMcpAuthenticationConfigured(options: AcceleratorOutputMcpRuntimeOptions) {
  const secret = options.scopeAuthSecret?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(`${ACCELERATOR_OUTPUT_MCP_SCOPE_AUTH_SECRET_ENV} must be configured with at least 32 characters before the output MCP server can start.`);
  }
  return secret;
}

export function assertAcceleratorOutputMcpRuntimeReady(options: AcceleratorOutputMcpRuntimeOptions) {
  assertAcceleratorOutputMcpAuthenticationConfigured(options);
  if (!options.outputStore) {
    throw new Error("Accelerator output MCP server requires a durable output store before startup.");
  }
  if (!options.capabilityGrantStore) {
    throw new Error("Accelerator output MCP server requires durable capability grants before startup.");
  }
  if (!options.primitiveFunctionStore) {
    throw new Error("Accelerator output MCP server requires a durable primitive function store before startup.");
  }
  assertBlockPocketMcpRuntimeReady(options.blockPocketRuntime ?? null);
}

export function assertBlockPocketMcpRuntimeReady(options: BlockPocketMcpRuntimeOptions | null) {
  if (!options) {
    throw new Error("Accelerator block-pocket MCP server requires a durable portal context runtime before startup.");
  }
  if (!options.authorizePortalScope) {
    throw new Error("Accelerator block-pocket MCP server requires signed portal scope authorization before startup.");
  }
  if (!options.loadPortalContext) {
    throw new Error("Accelerator block-pocket MCP server requires a durable portal context loader before startup.");
  }
  if (!options.store) {
    throw new Error("Accelerator block-pocket MCP server requires a durable primitive run store before startup.");
  }
  if (options.allowInlineDataPack === true) {
    throw new Error("Accelerator block-pocket MCP server cannot start with inline data packs enabled.");
  }
}

export async function verifyAcceleratorOutputMcpRuntimeReady(options: AcceleratorOutputMcpRuntimeOptions) {
  assertAcceleratorOutputMcpRuntimeReady(options);
  if (!options.runtimeReadinessProbe) {
    throw new Error("Accelerator output MCP server requires a runtime readiness probe before startup.");
  }
  await options.runtimeReadinessProbe();
}

function textJson(value: unknown) {
  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify(value, null, 2),
    }],
    structuredContent: { result: value },
  };
}

function toolError(error: unknown) {
  const message = error instanceof Error ? error.message : "Unknown accelerator output MCP error.";
  return {
    isError: true,
    content: [{ type: "text" as const, text: message }],
  };
}

async function runTool(handler: () => unknown) {
  try {
    return textJson(await handler());
  } catch (error) {
    return toolError(error);
  }
}

export function createAcceleratorBlockPocketMcpServer(options: AcceleratorOutputMcpRuntimeOptions = {}) {
  assertAcceleratorOutputMcpRuntimeReady(options);
  const server = new McpServer(ACCELERATOR_OUTPUT_MCP_SERVER);

  server.registerResource(
    ACCELERATOR_OUTPUT_MCP_RESOURCE.name,
    ACCELERATOR_OUTPUT_MCP_RESOURCE.uri,
    {
      title: ACCELERATOR_OUTPUT_MCP_RESOURCE.title,
      description: "Governed output-bus MCP tools for accelerator runtime materialization proposals.",
      mimeType: ACCELERATOR_OUTPUT_MCP_RESOURCE.mimeType,
    },
    async (uri) => ({
      contents: [{
        uri: uri.href,
        mimeType: ACCELERATOR_OUTPUT_MCP_RESOURCE.mimeType,
        text: OUTPUT_BUS_RESOURCE_TEXT,
      }],
    }),
  );

  server.registerResource(
    ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE.name,
    ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE.uri,
    {
      title: ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE.title,
      description: "Release-scoped portal data context loaded from durable state-engine rows.",
      mimeType: ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE.mimeType,
    },
    async (uri) => ({
      contents: [{
        uri: uri.href,
        mimeType: ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE.mimeType,
        text: BLOCK_POCKET_MCP_RESOURCE_TEXT,
      }],
    }),
  );

  server.registerTool(
    ACCELERATOR_BLOCK_POCKET_MCP_TOOLS.route,
    {
      title: "Route Block Pockets",
      description: "Route release-scoped portal context from durable source events, objects, projections, and indexed source chunks.",
      inputSchema: ACCELERATOR_BLOCK_POCKET_MCP_INPUT_SCHEMA,
      outputSchema: BlockPocketRouteToolOutputShape,
    },
    async (args) => runTool(async () => buildBlockPocketMcpRouteResponse(
      args,
      requireBlockPocketRuntime(options),
    )),
  );

  server.registerTool(
    ACCELERATOR_BLOCK_POCKET_MCP_TOOLS.audit,
    {
      title: "Audit Block Pockets",
      description: "Audit the release-scoped block-pocket hierarchy loaded from durable portal context.",
      inputSchema: ACCELERATOR_BLOCK_POCKET_MCP_INPUT_SCHEMA,
      outputSchema: BlockPocketAuditToolOutputShape,
    },
    async (args) => runTool(async () => buildBlockPocketMcpAuditResponse(
      args,
      requireBlockPocketRuntime(options),
    )),
  );

  server.registerTool(
    ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
    {
      title: "Propose Output Materialization",
      description: "Propose governed output materialization from durable output route and receipt ids.",
      inputSchema: OutputToolInputShape,
      outputSchema: GenericOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parseOutputToolInput(args, options, {
        requireRoute: true,
        toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.proposeOutputMaterialization,
      });
      return proposeMcpOutputMaterialization({
        actor: parsed.actor,
        store: requireOutputStore(options),
        scope: parsed.scope,
        outputRouteId: parsed.outputRouteId!,
        receiptId: parsed.receiptId,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
    {
      title: "Inspect Output Receipt",
      description: "Inspect a durable output receipt without exposing raw customer data.",
      inputSchema: OutputToolInputShape,
      outputSchema: GenericOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parseOutputToolInput(args, options, {
        toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
      });
      return inspectMcpOutputReceipt({
        actor: parsed.actor,
        store: requireOutputStore(options),
        scope: parsed.scope,
        receiptId: parsed.receiptId,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness,
    {
      title: "Inspect Projection Freshness",
      description: "Inspect projection freshness from durable output receipt evidence.",
      inputSchema: OutputToolInputShape,
      outputSchema: GenericOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parseOutputToolInput(args, options, {
        toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectProjectionFreshness,
      });
      return inspectMcpProjectionFreshness({
        actor: parsed.actor,
        store: requireOutputStore(options),
        scope: parsed.scope,
        receiptId: parsed.receiptId,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket,
    {
      title: "Read Citation Packet",
      description: "Read strict citation metadata from a durable output receipt.",
      inputSchema: OutputToolInputShape,
      outputSchema: GenericOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parseOutputToolInput(args, options, {
        toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.readCitationPacket,
      });
      return readMcpCitationPacket({
        actor: parsed.actor,
        store: requireOutputStore(options),
        scope: parsed.scope,
        receiptId: parsed.receiptId,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
    {
      title: "List Primitive Functions",
      description: "List database-backed primitive functions and tenant binding state for the signed tenant scope.",
      inputSchema: PrimitiveFunctionToolInputShape,
      outputSchema: GenericOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parsePrimitiveFunctionToolInput(args, options, {
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.listPrimitiveFunctions,
      });
      return requirePrimitiveFunctionStore(options).listPrimitiveFunctions({
        functionId: parsed.functionId,
        tenantId: parsed.authorization.tenantId,
        tenantSlug: parsed.tenantSlug,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction,
    {
      title: "Execute Primitive Function",
      description: "Execute a database-backed primitive function and persist the structured function invocation result.",
      inputSchema: PrimitiveFunctionToolInputShape,
      outputSchema: GenericOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parsePrimitiveFunctionToolInput(args, options, {
        requireFunctionId: true,
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction,
      });
      return requirePrimitiveFunctionStore(options).executePrimitiveFunction({
        actorId: parsed.authorization.actorId,
        appSlug: parsed.appSlug,
        functionId: parsed.functionId!,
        idempotencyKey: parsed.idempotencyKey,
        managedObjectId: parsed.authorization.managedObjectId ?? null,
        memberId: parsed.authorization.memberId ?? null,
        primitiveRunId: parsed.authorization.primitiveRunId ?? null,
        tenantId: parsed.authorization.tenantId,
        tenantSlug: parsed.tenantSlug,
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.executePrimitiveFunction,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
    {
      title: "Generate Directory App",
      description: "Generate a tenant-scoped accelerator directory app artifact from managed member objects. Signed member or managed-object scope narrows the generated artifact.",
      inputSchema: DirectoryAppGenerateToolInputShape,
      outputSchema: DirectoryAppGenerateToolOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parseConcretePrimitiveFunctionToolInput(args, DirectoryAppGenerateToolInputSchema, options, {
        functionId: ACCELERATOR_DIRECTORY_APP_GENERATE_FUNCTION_ID,
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
      });
      return requirePrimitiveFunctionStore(options).executePrimitiveFunction({
        actorId: parsed.authorization.actorId,
        appSlug: parsed.appSlug,
        functionId: parsed.functionId,
        idempotencyKey: parsed.idempotencyKey,
        managedObjectId: parsed.authorization.managedObjectId ?? null,
        memberId: parsed.authorization.memberId ?? null,
        primitiveRunId: parsed.authorization.primitiveRunId ?? null,
        tenantId: parsed.authorization.tenantId,
        tenantSlug: parsed.tenantSlug,
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp,
      });
    }),
  );

  server.registerTool(
    ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects,
    {
      title: "Materialize Member Objects",
      description: "Materialize tenant member managed objects from the tenant portfolio index and persist a structured primitive invocation.",
      inputSchema: MemberObjectsMaterializeToolInputShape,
      outputSchema: MemberObjectsMaterializeToolOutputShape,
    },
    async (args) => runTool(async () => {
      const parsed = await parseConcretePrimitiveFunctionToolInput(args, MemberObjectsMaterializeToolInputSchema, options, {
        functionId: ACCELERATOR_MEMBER_OBJECTS_MATERIALIZE_FUNCTION_ID,
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects,
      });
      return requirePrimitiveFunctionStore(options).executePrimitiveFunction({
        actorId: parsed.authorization.actorId,
        functionId: parsed.functionId,
        idempotencyKey: parsed.idempotencyKey,
        managedObjectId: parsed.authorization.managedObjectId ?? null,
        memberId: parsed.authorization.memberId ?? null,
        primitiveRunId: parsed.authorization.primitiveRunId ?? null,
        tenantId: parsed.authorization.tenantId,
        tenantSlug: parsed.tenantSlug,
        toolName: ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects,
      });
    }),
  );

  return server;
}

export async function startAcceleratorBlockPocketMcpServer() {
  const options = resolveStandaloneMcpOptions();
  await verifyAcceleratorOutputMcpRuntimeReady(options);
  await createAcceleratorBlockPocketMcpServer(options).connect(new StdioServerTransport());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  startAcceleratorBlockPocketMcpServer().catch((error) => {
    console.error("[accelerator-output-bus-mcp] failed to start:", error);
    process.exit(1);
  });
}

async function parseOutputToolInput(
  value: unknown,
  runtimeOptions: AcceleratorOutputMcpRuntimeOptions,
  options: {
    requireRoute?: boolean;
    toolName: AcceleratorOutputMcpScopeAuthorization["toolName"];
  },
) {
  const parsed = OutputToolInputSchema.parse(value);
  if (options.requireRoute && !parsed.outputRouteId) {
    throw new Error("Output materialization proposals require outputRouteId.");
  }
  await authorizeAcceleratorOutputMcpToolCall({
    authorization: parsed.authorization,
    outputRouteId: parsed.outputRouteId ?? null,
    receiptId: parsed.receiptId,
    runtimeOptions,
    toolName: options.toolName,
  });
  const scope: Scope = {
    tenantId: parsed.authorization.tenantId,
    portalId: parsed.authorization.portalId,
    dataPlaneId: parsed.authorization.dataPlaneId,
    runtimeScopeId: parsed.authorization.runtimeScopeId,
  };
  const actor: AcceleratorMcpOutputActor = {
    actorId: parsed.authorization.actorId,
    actorClass: "mcp",
    tenantId: scope.tenantId,
    portalId: scope.portalId,
    dataPlaneId: scope.dataPlaneId,
    runtimeScopeId: scope.runtimeScopeId,
  };
  return {
    actor,
    scope,
    outputRouteId: parsed.outputRouteId ?? null,
    receiptId: parsed.receiptId,
  };
}

async function parsePrimitiveFunctionToolInput(
  value: unknown,
  runtimeOptions: AcceleratorOutputMcpRuntimeOptions,
  options: {
    requireFunctionId?: boolean;
    toolName: AcceleratorPrimitiveFunctionMcpAuthorization["toolName"];
  },
) {
  const parsed = PrimitiveFunctionToolInputSchema.parse(value);
  if (options.requireFunctionId && !parsed.functionId) {
    throw new Error("Primitive function execution requires functionId.");
  }
  await authorizeAcceleratorPrimitiveFunctionMcpToolCall({
    authorization: parsed.authorization,
    functionId: parsed.functionId ?? null,
    runtimeOptions,
    toolName: options.toolName,
  });
  return {
    appSlug: parsed.appSlug ?? null,
    authorization: parsed.authorization,
    functionId: parsed.functionId ?? null,
    idempotencyKey: parsed.idempotencyKey ?? null,
    tenantSlug: parsed.tenantSlug ?? null,
  };
}

async function parseConcretePrimitiveFunctionToolInput<T extends {
  appSlug?: string;
  authorization: AcceleratorPrimitiveFunctionMcpAuthorization;
  idempotencyKey?: string;
  tenantSlug?: string;
}>(
  value: unknown,
  schema: z.ZodType<T>,
  runtimeOptions: AcceleratorOutputMcpRuntimeOptions,
  options: {
    functionId: string;
    toolName: AcceleratorPrimitiveFunctionMcpAuthorization["toolName"];
  },
) {
  const parsed = schema.parse(value);
  await authorizeAcceleratorPrimitiveFunctionMcpToolCall({
    authorization: parsed.authorization,
    functionId: options.functionId,
    runtimeOptions,
    toolName: options.toolName,
  });
  return {
    appSlug: parsed.appSlug ?? null,
    authorization: parsed.authorization,
    functionId: options.functionId,
    idempotencyKey: parsed.idempotencyKey ?? null,
    tenantSlug: parsed.tenantSlug ?? null,
  };
}

export async function authorizeAcceleratorOutputMcpToolCall(args: {
  authorization: AcceleratorOutputMcpScopeAuthorization;
  outputRouteId: string | null;
  receiptId: string;
  runtimeOptions: AcceleratorOutputMcpRuntimeOptions;
  toolName: AcceleratorOutputMcpScopeAuthorization["toolName"];
}) {
  verifyOutputScopeAuthorization({
    authorization: args.authorization,
    outputRouteId: args.outputRouteId,
    receiptId: args.receiptId,
    secret: requireOutputScopeAuthSecret(args.runtimeOptions),
    toolName: args.toolName,
  });
  assertLaunchScopeAllowsAuthorization(args.runtimeOptions.launchScope ?? {}, args.authorization);
  const grant = await requireOutputCapabilityGrant(args.runtimeOptions, args.authorization);
  assertOutputCapabilityGrantAllowsCall({
    authorization: args.authorization,
    grant,
    requiredScope: OUTPUT_TOOL_CAPABILITY_SCOPES[args.toolName],
  });
  return grant;
}

export async function authorizeAcceleratorPrimitiveFunctionMcpToolCall(args: {
  authorization: AcceleratorPrimitiveFunctionMcpAuthorization;
  functionId: string | null;
  runtimeOptions: AcceleratorOutputMcpRuntimeOptions;
  toolName: AcceleratorPrimitiveFunctionMcpAuthorization["toolName"];
}) {
  verifyPrimitiveFunctionAuthorization({
    authorization: args.authorization,
    functionId: args.functionId,
    secret: requireOutputScopeAuthSecret(args.runtimeOptions),
    toolName: args.toolName,
  });
  assertPrimitiveLaunchScopeAllowsAuthorization(args.runtimeOptions.launchScope ?? {}, args.authorization);
  const grant = await requireOutputCapabilityGrant(args.runtimeOptions, {
    actorId: args.authorization.actorId,
    authorizationId: args.authorization.authorizationId,
    dataPlaneId: "primitive_functions",
    expiresAt: args.authorization.expiresAt,
    grantId: args.authorization.grantId,
    issuedAt: args.authorization.issuedAt,
    outputRouteId: null,
    portalId: null,
    receiptId: "primitive_function_authorization",
    runtimeScopeId: args.authorization.runtimeScopeId,
    signature: args.authorization.signature,
    subjectUserId: args.authorization.subjectUserId,
    tenantId: args.authorization.tenantId,
    toolId: args.authorization.toolId,
    toolName: ACCELERATOR_MCP_OUTPUT_TOOLS.inspectOutputReceipt,
  });
  assertPrimitiveFunctionCapabilityGrantAllowsCall({
    authorization: args.authorization,
    extraRequiredScopes: readPrimitiveFunctionExtraCapabilityScopes(args.toolName),
    functionId: args.functionId,
    grant,
    requiredScope: PRIMITIVE_FUNCTION_TOOL_CAPABILITY_SCOPES[args.toolName],
  });
  return grant;
}

function requireOutputStore(options: AcceleratorOutputMcpRuntimeOptions) {
  if (!options.outputStore) {
    throw new Error("Accelerator output MCP tools require a durable output store.");
  }
  return options.outputStore;
}

function requirePrimitiveFunctionStore(options: AcceleratorOutputMcpRuntimeOptions) {
  if (!options.primitiveFunctionStore) {
    throw new Error("Accelerator primitive function MCP tools require a durable primitive function store.");
  }
  return options.primitiveFunctionStore;
}

function requireBlockPocketRuntime(options: AcceleratorOutputMcpRuntimeOptions) {
  assertBlockPocketMcpRuntimeReady(options.blockPocketRuntime ?? null);
  return options.blockPocketRuntime!;
}

function resolveStandaloneMcpOptions(): AcceleratorOutputMcpRuntimeOptions {
  const db = getPortalServiceRoleDb();
  const launchScope = resolveLaunchScope(process.argv.slice(2), process.env);
  const scopeAuthSecret = process.env[ACCELERATOR_OUTPUT_MCP_SCOPE_AUTH_SECRET_ENV]?.trim() || null;
  const primitiveRunStore = db ? createProductionSupabasePrimitiveRunStore(db as never) : null;
  return {
    blockPocketRuntime: db && scopeAuthSecret
      ? {
          allowInlineDataPack: false,
          authorizePortalScope: createDurableBlockPocketMcpScopeAuthorizer(db as never, scopeAuthSecret),
          loadPortalContext: createDurableBlockPocketMcpPortalLoader(db as never),
          store: primitiveRunStore,
        }
      : null,
    capabilityGrantStore: db ? createSupabaseOutputMcpCapabilityGrantStore(db) : null,
    launchScope,
    outputStore: db ? createSupabaseAcceleratorStateEngineStore(db as never) : null,
    primitiveFunctionStore: db ? createSupabasePrimitiveFunctionMcpStore(db as never) : null,
    runtimeReadinessProbe: db ? () => probeSupabaseOutputMcpRuntime(db, launchScope) : null,
    scopeAuthSecret,
  };
}

function resolveLaunchScope(argv: readonly string[], env: NodeJS.ProcessEnv): AcceleratorOutputMcpLaunchScope {
  return {
    managedObjectId: readCliOption(argv, "--managed-object") ?? readCliOption(argv, "--managedObjectId") ?? env.ACCELERATOR_MCP_MANAGED_OBJECT_ID ?? null,
    memberId: readCliOption(argv, "--member") ?? readCliOption(argv, "--member-id") ?? env.ACCELERATOR_MCP_MEMBER_ID ?? null,
    primitiveRunId: readCliOption(argv, "--primitive-run") ?? readCliOption(argv, "--primitive-run-id") ?? env.ACCELERATOR_MCP_PRIMITIVE_RUN_ID ?? null,
    tenantId: readCliOption(argv, "--tenant") ?? readCliOption(argv, "--tenant-id") ?? env.ACCELERATOR_MCP_TENANT_ID ?? env.ACCELERATOR_MCP_TENANT_SLUG ?? null,
  };
}

function readCliOption(argv: readonly string[], flag: string) {
  const index = argv.indexOf(flag);
  if (index < 0) return null;
  const value = argv[index + 1];
  return value && !value.startsWith("--") ? value.trim() || null : null;
}

async function probeSupabaseOutputMcpRuntime(db: Pick<SupabaseClient, "from">, launchScope: AcceleratorOutputMcpLaunchScope) {
  const checks = await Promise.all([
    db.from("accelerator_tool_capability_grants").select("grant_id").limit(1),
    db.from("accelerator_output_materialization_receipts").select("receipt_id").limit(1),
    db.from("accelerator_output_routes").select("output_route_id").limit(1),
    db.from("accelerator_primitive_functions").select("function_id").limit(1),
    db.from("accelerator_tenant_primitive_function_bindings").select("binding_id").limit(1),
    db.from("accelerator_primitive_function_invocations").select("invocation_id").limit(1),
    db.from("accelerator_directory_app_artifacts").select("artifact_id").limit(1),
    db.from("accelerator_portal_instances").select("portal_instance_id").limit(1),
    db.from("accelerator_release_graph").select("release_graph_id").limit(1),
    db.from("accelerator_source_events").select("source_event_id").limit(1),
    db.from("accelerator_portal_objects").select("object_id").limit(1),
    db.from("accelerator_portal_object_events").select("object_event_id").limit(1),
    db.from("accelerator_object_projections").select("projection_id").limit(1),
    db.from("accelerator_projection_outbox").select("outbox_item_id").limit(1),
    db.from("accelerator_primitive_runs").select("id").limit(1),
  ]);
  for (const check of checks) {
    if (check.error) {
      throw new Error(`Accelerator output MCP runtime readiness probe failed: ${check.error.message}`);
    }
  }
  if (launchScope.managedObjectId || launchScope.memberId) {
    let query = db.from("accelerator_managed_objects").select("managed_object_id");
    if (launchScope.tenantId) query = query.eq("tenant_id", launchScope.tenantId);
    if (launchScope.managedObjectId) query = query.eq("managed_object_id", launchScope.managedObjectId);
    if (launchScope.memberId) query = query.eq("member_id", launchScope.memberId);
    const scopedMember = await query.limit(1);
    if (scopedMember.error) {
      throw new Error(`Accelerator output MCP member scope readiness probe failed: ${scopedMember.error.message}`);
    }
    if (!Array.isArray(scopedMember.data) || scopedMember.data.length === 0) {
      throw new Error("Accelerator output MCP member scope readiness probe found no matching managed object.");
    }
  }
}

function createSupabasePrimitiveFunctionMcpStore(db: SupabaseClient): AcceleratorPrimitiveFunctionMcpStore {
  return {
    async executePrimitiveFunction(args) {
      const tenant = await resolveAcceleratorPrimitiveTenantByIdentifier({
        db,
        tenantIdentifier: args.tenantSlug ?? args.tenantId,
      });
      if (tenant.tenantId !== args.tenantId && tenant.tenantSlug !== args.tenantId) {
        throw new Error("Primitive function MCP tenant resolution does not match signed tenant scope.");
      }
      return executeAcceleratorPrimitiveFunctionViaTemporal({
        actorId: args.actorId,
        appSlug: args.appSlug,
        functionId: args.functionId,
        generatedAt: new Date().toISOString(),
        idempotencyKey: args.idempotencyKey,
        managedObjectId: args.managedObjectId,
        memberId: args.memberId,
        primitiveRunId: args.primitiveRunId,
        tenant,
        toolName: args.toolName,
      });
    },
    async listPrimitiveFunctions(args) {
      const tenant = await resolveAcceleratorPrimitiveTenantByIdentifier({
        db,
        tenantIdentifier: args.tenantSlug ?? args.tenantId,
      });
      if (tenant.tenantId !== args.tenantId && tenant.tenantSlug !== args.tenantId) {
        throw new Error("Primitive function MCP tenant resolution does not match signed tenant scope.");
      }
      const catalog = await listAcceleratorPrimitiveFunctionCatalog({
        db,
        functionId: args.functionId,
        selectedTenant: tenant,
      });
      return {
        bindings: catalog.bindings,
        functions: catalog.functions.map((definition) => ({
          capabilities: definition.requiredCapabilities,
          displayName: definition.displayName,
          executionMode: definition.executionMode,
          functionFamily: definition.functionFamily,
          functionId: definition.functionId,
          inputSchema: definition.inputSchema,
          mcpDelivery: definition.mcpDelivery,
          outputSchema: definition.outputSchema,
          runtimeAdapter: definition.runtimeAdapter,
          status: definition.status,
        })),
        generatedAt: catalog.generatedAt,
        invocations: catalog.invocations,
        schema: "accelerator.primitive_function.catalog",
        tenant,
        version: 1,
      };
    },
  };
}

function createSupabaseOutputMcpCapabilityGrantStore(db: Pick<SupabaseClient, "from">): AcceleratorOutputMcpCapabilityGrantStore {
  return {
    async readCapabilityGrant(args) {
      const { data, error } = await db
        .from("accelerator_tool_capability_grants")
        .select("grant_id, tenant_id, actor_id, tool_id, capability_scopes_json, resource_filters_json, expires_at, revoked_at")
        .eq("tenant_id", args.tenantId)
        .eq("grant_id", args.grantId)
        .maybeSingle();
      if (error) throw new Error(error.message || "Failed to load output MCP capability grant.");
      return parseOutputCapabilityGrant(data);
    },
  };
}

export function signAcceleratorOutputMcpScopeAuthorization(args: {
  actorId: string;
  authorizationId?: string | null;
  dataPlaneId: string;
  expiresAt: string;
  grantId: string;
  issuedAt: string;
  managedObjectId?: string | null;
  memberId?: string | null;
  outputRouteId?: string | null;
  portalId: string | null;
  primitiveRunId?: string | null;
  receiptId: string;
  runtimeScopeId: string;
  secret: string;
  subjectUserId: string;
  tenantId: string;
  toolId: string;
  toolName: AcceleratorOutputMcpScopeAuthorization["toolName"];
}): AcceleratorOutputMcpScopeAuthorization {
  const unsigned = {
    actorId: args.actorId,
    authorizationId: args.authorizationId ?? `output_mcp_auth_${Date.now()}`,
    grantId: args.grantId,
    toolId: args.toolId,
    toolName: args.toolName,
    subjectUserId: args.subjectUserId,
    tenantId: args.tenantId,
    portalId: args.portalId,
    dataPlaneId: args.dataPlaneId,
    runtimeScopeId: args.runtimeScopeId,
    memberId: args.memberId ?? undefined,
    managedObjectId: args.managedObjectId ?? undefined,
    primitiveRunId: args.primitiveRunId ?? undefined,
    outputRouteId: args.outputRouteId ?? null,
    receiptId: args.receiptId,
    issuedAt: args.issuedAt,
    expiresAt: args.expiresAt,
  };
  return {
    ...unsigned,
    signature: signOutputScopeAuthorization(unsigned, args.secret),
  };
}

export function signAcceleratorPrimitiveFunctionMcpAuthorization(args: {
  actorId: string;
  authorizationId?: string | null;
  expiresAt: string;
  functionId?: string | null;
  grantId: string;
  issuedAt: string;
  managedObjectId?: string | null;
  memberId?: string | null;
  primitiveRunId?: string | null;
  runtimeScopeId: string;
  secret: string;
  subjectUserId: string;
  tenantId: string;
  toolId: string;
  toolName: AcceleratorPrimitiveFunctionMcpAuthorization["toolName"];
}): AcceleratorPrimitiveFunctionMcpAuthorization {
  const unsigned = {
    actorId: args.actorId,
    authorizationId: args.authorizationId ?? `primitive_function_mcp_auth_${Date.now()}`,
    grantId: args.grantId,
    toolId: args.toolId,
    toolName: args.toolName,
    subjectUserId: args.subjectUserId,
    tenantId: args.tenantId,
    runtimeScopeId: args.runtimeScopeId,
    functionId: args.functionId ?? null,
    memberId: args.memberId ?? undefined,
    managedObjectId: args.managedObjectId ?? undefined,
    primitiveRunId: args.primitiveRunId ?? undefined,
    issuedAt: args.issuedAt,
    expiresAt: args.expiresAt,
  };
  return {
    ...unsigned,
    signature: signPrimitiveFunctionAuthorization(unsigned, args.secret),
  };
}

function requireOutputScopeAuthSecret(options: AcceleratorOutputMcpRuntimeOptions) {
  return assertAcceleratorOutputMcpAuthenticationConfigured(options);
}

function verifyOutputScopeAuthorization(
  args: {
    authorization: AcceleratorOutputMcpScopeAuthorization;
    outputRouteId: string | null;
    receiptId: string;
    secret: string;
    toolName: AcceleratorOutputMcpScopeAuthorization["toolName"];
  },
) {
  const { authorization } = args;
  const issuedAt = Date.parse(authorization.issuedAt);
  const expiresAt = Date.parse(authorization.expiresAt);
  const now = Date.now();
  if (!Number.isFinite(issuedAt) || !Number.isFinite(expiresAt) || expiresAt <= now || issuedAt > now + 60_000) {
    throw new Error("Output MCP scope authorization time window is invalid.");
  }
  if (expiresAt - issuedAt > ACCELERATOR_OUTPUT_MCP_AUTH_MAX_TTL_MS) {
    throw new Error("Output MCP scope authorization exceeds the maximum allowed TTL.");
  }
  if (authorization.toolName !== args.toolName || authorization.receiptId !== args.receiptId || authorization.outputRouteId !== args.outputRouteId) {
    throw new Error("Output MCP scope authorization is not bound to this tool request.");
  }
  const expected = signOutputScopeAuthorization({
    actorId: authorization.actorId,
    authorizationId: authorization.authorizationId,
    grantId: authorization.grantId,
    toolId: authorization.toolId,
    toolName: authorization.toolName,
    subjectUserId: authorization.subjectUserId,
    tenantId: authorization.tenantId,
    portalId: authorization.portalId,
    dataPlaneId: authorization.dataPlaneId,
    runtimeScopeId: authorization.runtimeScopeId,
    memberId: authorization.memberId,
    managedObjectId: authorization.managedObjectId,
    primitiveRunId: authorization.primitiveRunId,
    outputRouteId: authorization.outputRouteId,
    receiptId: authorization.receiptId,
    issuedAt: authorization.issuedAt,
    expiresAt: authorization.expiresAt,
  }, args.secret);
  if (!safeEqualHex(authorization.signature, expected)) {
    throw new Error("Output MCP scope authorization signature is invalid.");
  }
}

function verifyPrimitiveFunctionAuthorization(args: {
  authorization: AcceleratorPrimitiveFunctionMcpAuthorization;
  functionId: string | null;
  secret: string;
  toolName: AcceleratorPrimitiveFunctionMcpAuthorization["toolName"];
}) {
  const { authorization } = args;
  const issuedAt = Date.parse(authorization.issuedAt);
  const expiresAt = Date.parse(authorization.expiresAt);
  const now = Date.now();
  if (!Number.isFinite(issuedAt) || !Number.isFinite(expiresAt) || expiresAt <= now || issuedAt > now + 60_000) {
    throw new Error("Primitive function MCP authorization time window is invalid.");
  }
  if (expiresAt - issuedAt > ACCELERATOR_OUTPUT_MCP_AUTH_MAX_TTL_MS) {
    throw new Error("Primitive function MCP authorization exceeds the maximum allowed TTL.");
  }
  if (authorization.toolName !== args.toolName || authorization.functionId !== args.functionId) {
    throw new Error("Primitive function MCP authorization is not bound to this tool request.");
  }
  const expected = signPrimitiveFunctionAuthorization({
    actorId: authorization.actorId,
    authorizationId: authorization.authorizationId,
    grantId: authorization.grantId,
    toolId: authorization.toolId,
    toolName: authorization.toolName,
    subjectUserId: authorization.subjectUserId,
    tenantId: authorization.tenantId,
    runtimeScopeId: authorization.runtimeScopeId,
    functionId: authorization.functionId,
    memberId: authorization.memberId,
    managedObjectId: authorization.managedObjectId,
    primitiveRunId: authorization.primitiveRunId,
    issuedAt: authorization.issuedAt,
    expiresAt: authorization.expiresAt,
  }, args.secret);
  if (!safeEqualHex(authorization.signature, expected)) {
    throw new Error("Primitive function MCP authorization signature is invalid.");
  }
}

function assertLaunchScopeAllowsAuthorization(
  launchScope: AcceleratorOutputMcpLaunchScope,
  authorization: AcceleratorOutputMcpScopeAuthorization,
) {
  if (launchScope.tenantId && authorization.tenantId !== launchScope.tenantId) {
    throw new Error("Output MCP launch scope is bound to a different tenant.");
  }
  if (launchScope.memberId && authorization.memberId !== launchScope.memberId) {
    throw new Error("Output MCP launch scope is bound to a different member.");
  }
  if (launchScope.managedObjectId && authorization.managedObjectId !== launchScope.managedObjectId) {
    throw new Error("Output MCP launch scope is bound to a different managed object.");
  }
  if (launchScope.primitiveRunId && authorization.primitiveRunId !== launchScope.primitiveRunId) {
    throw new Error("Output MCP launch scope is bound to a different primitive run.");
  }
}

function assertPrimitiveLaunchScopeAllowsAuthorization(
  launchScope: AcceleratorOutputMcpLaunchScope,
  authorization: AcceleratorPrimitiveFunctionMcpAuthorization,
) {
  if (launchScope.tenantId && authorization.tenantId !== launchScope.tenantId) {
    throw new Error("Primitive function MCP launch scope is bound to a different tenant.");
  }
  if (launchScope.memberId && authorization.memberId !== launchScope.memberId) {
    throw new Error("Primitive function MCP launch scope is bound to a different member.");
  }
  if (launchScope.managedObjectId && authorization.managedObjectId !== launchScope.managedObjectId) {
    throw new Error("Primitive function MCP launch scope is bound to a different managed object.");
  }
  if (launchScope.primitiveRunId && authorization.primitiveRunId !== launchScope.primitiveRunId) {
    throw new Error("Primitive function MCP launch scope is bound to a different primitive run.");
  }
}

async function requireOutputCapabilityGrant(
  options: AcceleratorOutputMcpRuntimeOptions,
  authorization: AcceleratorOutputMcpScopeAuthorization,
) {
  const grant = await options.capabilityGrantStore?.readCapabilityGrant({
    grantId: authorization.grantId,
    tenantId: authorization.tenantId,
  });
  if (!grant) {
    throw new Error("Output MCP call requires an active durable capability grant.");
  }
  return grant;
}

function assertOutputCapabilityGrantAllowsCall(args: {
  authorization: AcceleratorOutputMcpScopeAuthorization;
  grant: AcceleratorOutputMcpCapabilityGrant;
  requiredScope: string;
}) {
  const { authorization, grant } = args;
  if (grant.revokedAt || Date.parse(grant.expiresAt) <= Date.now()) {
    throw new Error("Output MCP capability grant is inactive or expired.");
  }
  if (grant.actorId !== authorization.actorId || grant.toolId !== authorization.toolId || grant.tenantId !== authorization.tenantId) {
    throw new Error("Output MCP capability grant does not match the signed caller.");
  }
  if (grant.resourceFilters.tenantId !== authorization.tenantId) {
    throw new Error("Output MCP capability grant resource filter does not include this tenant.");
  }
  if (grant.resourceFilters.runtimeScopeId !== authorization.runtimeScopeId) {
    throw new Error("Output MCP capability grant resource filter does not include this runtime scope.");
  }
  if (authorization.memberId && grant.resourceFilters.memberId !== authorization.memberId) {
    throw new Error("Output MCP capability grant resource filter does not include this member.");
  }
  if (readString(grant.resourceFilters.memberId) && authorization.memberId !== grant.resourceFilters.memberId) {
    throw new Error("Output MCP capability grant is member-scoped; the signed authorization must include that member.");
  }
  if (authorization.managedObjectId && grant.resourceFilters.managedObjectId !== authorization.managedObjectId) {
    throw new Error("Output MCP capability grant resource filter does not include this managed object.");
  }
  if (readString(grant.resourceFilters.managedObjectId) && authorization.managedObjectId !== grant.resourceFilters.managedObjectId) {
    throw new Error("Output MCP capability grant is managed-object-scoped; the signed authorization must include that managed object.");
  }
  if (authorization.primitiveRunId && grant.resourceFilters.primitiveRunId !== authorization.primitiveRunId) {
    throw new Error("Output MCP capability grant resource filter does not include this primitive run.");
  }
  if (readString(grant.resourceFilters.primitiveRunId) && authorization.primitiveRunId !== grant.resourceFilters.primitiveRunId) {
    throw new Error("Output MCP capability grant is primitive-run-scoped; the signed authorization must include that primitive run.");
  }
  if (grant.resourceFilters.dataPlaneId && grant.resourceFilters.dataPlaneId !== authorization.dataPlaneId) {
    throw new Error("Output MCP capability grant resource filter does not include this data plane.");
  }
  if (!grant.capabilityScopes.includes(args.requiredScope)) {
    throw new Error(`Output MCP capability grant does not include ${args.requiredScope}.`);
  }
}

function assertPrimitiveFunctionCapabilityGrantAllowsCall(args: {
  authorization: AcceleratorPrimitiveFunctionMcpAuthorization;
  extraRequiredScopes?: readonly string[];
  functionId: string | null;
  grant: AcceleratorOutputMcpCapabilityGrant;
  requiredScope: string;
}) {
  const { authorization, grant } = args;
  if (grant.revokedAt || Date.parse(grant.expiresAt) <= Date.now()) {
    throw new Error("Primitive function MCP capability grant is inactive or expired.");
  }
  if (grant.actorId !== authorization.actorId || grant.toolId !== authorization.toolId || grant.tenantId !== authorization.tenantId) {
    throw new Error("Primitive function MCP capability grant does not match the signed caller.");
  }
  if (grant.resourceFilters.tenantId !== authorization.tenantId) {
    throw new Error("Primitive function MCP capability grant resource filter does not include this tenant.");
  }
  if (grant.resourceFilters.runtimeScopeId !== authorization.runtimeScopeId) {
    throw new Error("Primitive function MCP capability grant resource filter does not include this runtime scope.");
  }
  const grantFunctionId = typeof grant.resourceFilters.functionId === "string" && grant.resourceFilters.functionId.trim()
    ? grant.resourceFilters.functionId.trim()
    : null;
  if (grantFunctionId && !args.functionId) {
    throw new Error("Primitive function MCP capability grant is scoped to a function; this call must include functionId.");
  }
  if (args.functionId && !grantFunctionId) {
    throw new Error("Primitive function MCP capability grant must be scoped to this primitive function.");
  }
  if (args.functionId && grantFunctionId && grantFunctionId !== args.functionId) {
    throw new Error("Primitive function MCP capability grant resource filter does not include this function.");
  }
  if (authorization.memberId && grant.resourceFilters.memberId !== authorization.memberId) {
    throw new Error("Primitive function MCP capability grant resource filter does not include this member.");
  }
  if (readString(grant.resourceFilters.memberId) && authorization.memberId !== grant.resourceFilters.memberId) {
    throw new Error("Primitive function MCP capability grant is member-scoped; the signed authorization must include that member.");
  }
  if (authorization.managedObjectId && grant.resourceFilters.managedObjectId !== authorization.managedObjectId) {
    throw new Error("Primitive function MCP capability grant resource filter does not include this managed object.");
  }
  if (readString(grant.resourceFilters.managedObjectId) && authorization.managedObjectId !== grant.resourceFilters.managedObjectId) {
    throw new Error("Primitive function MCP capability grant is managed-object-scoped; the signed authorization must include that managed object.");
  }
  if (authorization.primitiveRunId && grant.resourceFilters.primitiveRunId !== authorization.primitiveRunId) {
    throw new Error("Primitive function MCP capability grant resource filter does not include this primitive run.");
  }
  if (readString(grant.resourceFilters.primitiveRunId) && authorization.primitiveRunId !== grant.resourceFilters.primitiveRunId) {
    throw new Error("Primitive function MCP capability grant is primitive-run-scoped; the signed authorization must include that primitive run.");
  }
  if (!grant.capabilityScopes.includes(args.requiredScope)) {
    throw new Error(`Primitive function MCP capability grant does not include ${args.requiredScope}.`);
  }
  for (const requiredScope of args.extraRequiredScopes ?? []) {
    if (!grant.capabilityScopes.includes(requiredScope)) {
      throw new Error(`Primitive function MCP capability grant does not include ${requiredScope}.`);
    }
  }
}

function readPrimitiveFunctionExtraCapabilityScopes(
  toolName: AcceleratorPrimitiveFunctionMcpAuthorization["toolName"],
) {
  if (toolName === ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp) {
    return PRIMITIVE_FUNCTION_TOOL_EXTRA_CAPABILITY_SCOPES[ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.generateDirectoryApp];
  }
  if (toolName === ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects) {
    return PRIMITIVE_FUNCTION_TOOL_EXTRA_CAPABILITY_SCOPES[ACCELERATOR_MCP_PRIMITIVE_FUNCTION_TOOLS.materializeMemberObjects];
  }
  return [];
}

function signOutputScopeAuthorization(
  envelope: Omit<AcceleratorOutputMcpScopeAuthorization, "signature">,
  secret: string,
) {
  return createHmac("sha256", secret).update(stableAcceleratorStringify({
    schema: "accelerator.output_mcp.scope_authorization",
    version: 1,
    ...envelope,
  })).digest("hex");
}

function signPrimitiveFunctionAuthorization(
  envelope: Omit<AcceleratorPrimitiveFunctionMcpAuthorization, "signature">,
  secret: string,
) {
  return createHmac("sha256", secret).update(stableAcceleratorStringify({
    schema: "accelerator.primitive_function_mcp.authorization",
    version: 1,
    ...envelope,
  })).digest("hex");
}

function safeEqualHex(left: string, right: string) {
  const leftBuffer = Buffer.from(left, "hex");
  const rightBuffer = Buffer.from(right, "hex");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

function parseOutputCapabilityGrant(value: unknown): AcceleratorOutputMcpCapabilityGrant | null {
  const record = readRecord(value);
  const grantId = readString(record.grant_id);
  const tenantId = readString(record.tenant_id);
  const actorId = readString(record.actor_id);
  const toolId = readString(record.tool_id);
  const expiresAt = readString(record.expires_at);
  if (!grantId || !tenantId || !actorId || !toolId || !expiresAt) return null;
  return {
    actorId,
    capabilityScopes: readStringArray(record.capability_scopes_json),
    expiresAt,
    grantId,
    resourceFilters: readRecord(record.resource_filters_json),
    revokedAt: readString(record.revoked_at),
    tenantId,
    toolId,
  };
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    : [];
}
