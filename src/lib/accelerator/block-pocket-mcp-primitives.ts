import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import { createEmptyPortalAssistantSourceContext, type PortalAssistantSourceContext } from "@/lib/portal-ai/core/source-context";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  AcceleratorBlockPocketMcpArgsSchema,
  type AcceleratorBlockPocketMcpArgsInput,
  type AcceleratorBlockPocketMcpScopeAuthorization,
} from "./block-pocket-mcp-contracts";
import { auditAcceleratorBlockPocketRuntime, routeAcceleratorBlockPockets } from "./block-pocket-runtime";
import {
  requirePrimitiveServiceRoleContext,
  runAcceleratorPrimitive,
  type AcceleratorPrimitiveRunStore,
  type PrimitiveDbContext,
} from "./primitives";

export const BLOCK_POCKET_MCP_RESOURCE_TEXT = [
  "# Accelerator Block Pocket MCP",
  "",
  "Hierarchy:",
  "1. community: tenant/program boundary",
  "2. portal: founder/startup boundary",
  "3. widget: documents, questionnaires, profile widgets, context ledger",
  "4. stream: versioned event stream with time and hash metadata",
  "5. block: answer, request field, document asset, document chunk, or proposal change",
  "",
  "The MCP server is an adapter over this internal hierarchy contract; it is not the source of truth.",
  "",
  "Enforced invariants:",
  "- Every non-community pocket has exactly one parent at the required parent level.",
  "- Every path is scaffolded from parent labels, not trusted from individual producers.",
  "- Widget, stream, and block pockets carry time anchors when the source event has time.",
  "- Document chunks are blocks under the Documents widget and Indexed Document Chunks stream.",
  "- Invalid hierarchy maps fail before they are routed into AI memory.",
  "",
  "Routing contract:",
  "- Use time first for latest/recent/history queries.",
  "- Use lexical labels, tags, refs, and metadata to find the right pocket.",
  "- Use document chunk pockets for evidence text and source citations.",
  "- Escalate from block to stream/widget/portal when broader context is needed.",
].join("\n");

export type BlockPocketMcpArgs = AcceleratorBlockPocketMcpArgsInput;

export type BlockPocketMcpPortalContext = {
  dataPack: AcceleratorDataPack;
  sourceContext?: PortalAssistantSourceContext | null;
};

export type BlockPocketMcpPortalScope = {
  tenantId: string;
  portalId: string;
  releaseId: string;
};

export type BlockPocketMcpAuthorizedCaller = {
  actorId: string;
  subjectUserId: string;
};

export type BlockPocketMcpRuntimeOptions = {
  allowInlineDataPack?: boolean;
  store?: AcceleratorPrimitiveRunStore | null;
  loadAcceleratorUiWorkflowResource?: (scope: {
    resourceName: string;
    uri: string;
    variables: Record<string, string>;
  }) => Promise<{ hierarchy: unknown; releaseId?: string | null }> | { hierarchy: unknown; releaseId?: string | null };
  loadPortalContext?: (scope: BlockPocketMcpPortalScope) => Promise<BlockPocketMcpPortalContext> | BlockPocketMcpPortalContext;
  authorizePortalScope?: (args: {
    authorization: AcceleratorBlockPocketMcpScopeAuthorization;
    scope: BlockPocketMcpPortalScope;
  }) => Promise<BlockPocketMcpAuthorizedCaller> | BlockPocketMcpAuthorizedCaller;
};

export function createPolicyScopedBlockPocketMcpPortalLoader(
  context: PrimitiveDbContext,
  load: (
    db: SupabaseClient,
    scope: BlockPocketMcpPortalScope,
  ) => Promise<BlockPocketMcpPortalContext> | BlockPocketMcpPortalContext,
) {
  return (scope: BlockPocketMcpPortalScope) => {
    const db = requirePrimitiveServiceRoleContext(context, "mcp.block_pocket.load_portal_context");
    if (scope.tenantId !== context.tenantId || (context.portalId && scope.portalId !== context.portalId)) {
      throw new Error("MCP portal context scope does not match primitive policy context.");
    }
    return load(db, scope);
  };
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readSourceContext(value: unknown): PortalAssistantSourceContext {
  const record = asRecord(value);
  return {
    summaryText: typeof record.summaryText === "string" ? record.summaryText : "",
    sourcesUsed: Array.isArray(record.sourcesUsed) ? record.sourcesUsed as PortalAssistantSourceContext["sourcesUsed"] : [],
    chunks: Array.isArray(record.chunks) ? record.chunks as PortalAssistantSourceContext["chunks"] : [],
  };
}

async function parseRuntimeArgs(args: BlockPocketMcpArgs, options: BlockPocketMcpRuntimeOptions = {}) {
  const parsed = AcceleratorBlockPocketMcpArgsSchema.parse(args);
  const allowInlineDataPack = options.allowInlineDataPack ?? false;
  if (parsed.scope && parsed.dataPack) {
    throw new Error("Block-pocket MCP scoped calls require server-side data pack loading.");
  }
  if (parsed.scope && parsed.sourceContext) {
    throw new Error("Block-pocket MCP scoped calls require server-side source context loading.");
  }
  if (!allowInlineDataPack && parsed.sourceContext) {
    throw new Error("Block-pocket MCP production calls require server-side source context loading.");
  }
  const authorizedCaller = parsed.scope
    ? await authorizeScopedMcpCall(parsed.scope, parsed.authorization, options)
    : null;
  const loaded = parsed.scope
    ? await options.loadPortalContext?.(parsed.scope)
    : null;
  if (parsed.scope && !loaded?.sourceContext) {
    throw new Error("Block-pocket MCP scoped calls require server-side source context loading.");
  }
  const dataPack = loaded?.dataPack ?? (!parsed.scope && allowInlineDataPack ? parsed.dataPack : null);
  if (!dataPack) {
    throw new Error("Block-pocket MCP production calls require server-side portal context loading.");
  }

  return {
    dataPack: dataPack as AcceleratorDataPack,
    sourceContext: loaded?.sourceContext
      ?? (parsed.sourceContext
        ? readSourceContext(parsed.sourceContext)
        : createEmptyPortalAssistantSourceContext()),
    query: parsed.query ?? null,
    maxPockets: parsed.maxPockets ?? null,
    tenantId: parsed.scope?.tenantId ?? "mcp-local",
    portalId: parsed.scope?.portalId ?? null,
    actorId: authorizedCaller?.actorId ?? "mcp-local",
  };
}

async function authorizeScopedMcpCall(
  scope: BlockPocketMcpPortalScope,
  authorization: AcceleratorBlockPocketMcpScopeAuthorization | undefined,
  options: BlockPocketMcpRuntimeOptions,
) {
  if (!options.authorizePortalScope) {
    throw new Error("Block-pocket MCP scoped calls require caller authorization before portal context loading.");
  }
  if (!authorization) {
    throw new Error("Block-pocket MCP scoped calls require signed scope authorization.");
  }
  return options.authorizePortalScope({ scope, authorization });
}

function resolveMcpPortalScope(dataPack: AcceleratorDataPack) {
  return dataPack.fleet?.id ?? dataPack.fleet?.slug ?? dataPack.startup.name;
}

export async function buildBlockPocketMcpRouteResponse(args: BlockPocketMcpArgs, options: BlockPocketMcpRuntimeOptions = {}) {
  const parsed = await parseRuntimeArgs(args, options);
  const portalId = parsed.portalId ?? resolveMcpPortalScope(parsed.dataPack);
  return runAcceleratorPrimitive({
    primitiveId: "accelerator.route.mcp_context",
    actor: {
      actorId: parsed.actorId,
      actorClass: "mcp",
      tenantId: parsed.tenantId,
      portalId,
    },
    scope: {
      tenantId: parsed.tenantId,
      portalId,
      requestedSurface: "mcp",
    },
    input: {
      query: parsed.query,
      maxPockets: parsed.maxPockets,
      startupName: parsed.dataPack.startup.name,
      sourceChunkCount: parsed.sourceContext.chunks?.length ?? 0,
    },
    store: options.store ?? null,
    handler: () => routeAcceleratorBlockPockets({
      ...parsed,
      actorId: parsed.actorId,
      actorClass: "mcp",
      surface: "mcp",
      redactionMode: "redacted",
    }),
  });
}

export async function buildBlockPocketMcpAuditResponse(args: BlockPocketMcpArgs, options: BlockPocketMcpRuntimeOptions = {}) {
  const parsed = await parseRuntimeArgs(args, options);
  const portalId = parsed.portalId ?? resolveMcpPortalScope(parsed.dataPack);
  return runAcceleratorPrimitive({
    primitiveId: "accelerator.route.mcp_context",
    actor: {
      actorId: parsed.actorId,
      actorClass: "mcp",
      tenantId: parsed.tenantId,
      portalId,
    },
    scope: {
      tenantId: parsed.tenantId,
      portalId,
      requestedSurface: "mcp",
    },
    input: {
      audit: true,
      startupName: parsed.dataPack.startup.name,
      sourceChunkCount: parsed.sourceContext.chunks?.length ?? 0,
    },
    store: options.store ?? null,
    handler: () => auditAcceleratorBlockPocketRuntime({
      dataPack: parsed.dataPack,
      sourceContext: parsed.sourceContext,
    }),
  });
}
