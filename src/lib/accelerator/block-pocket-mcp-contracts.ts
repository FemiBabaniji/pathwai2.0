import { z } from "zod";

export const ACCELERATOR_BLOCK_POCKET_MCP_SERVER = {
  name: "accelerator-block-pocket-context",
  version: "0.1.0",
} as const;

export const ACCELERATOR_BLOCK_POCKET_MCP_RESOURCE = {
  name: "accelerator.block_pockets.schema",
  uri: "accelerator://block-pockets/schema",
  title: "Accelerator Block Pocket Schema",
  mimeType: "text/markdown",
} as const;

export const ACCELERATOR_BLOCK_POCKET_MCP_TOOLS = {
  route: "accelerator.block_pockets.route",
  audit: "accelerator.block_pockets.audit",
} as const;

const DataPackSchema = z.object({
  startup: z.object({
    name: z.string().min(1),
  }).passthrough(),
  documents: z.object({
    resources: z.array(z.unknown()),
  }).passthrough(),
  fleet: z.object({}).passthrough().optional(),
  branding: z.object({}).passthrough().optional(),
}).passthrough();

const SourceContextSchema = z.object({
  summaryText: z.string().optional(),
  sourcesUsed: z.array(z.unknown()).optional(),
  chunks: z.array(z.unknown()).optional(),
}).passthrough();

const ScopeSchema = z.object({
  tenantId: z.string().min(1),
  portalId: z.string().min(1),
  releaseId: z.string().min(1),
});

const ScopeAuthorizationSchema = z.object({
  actorId: z.string().min(1),
  audience: z.literal(ACCELERATOR_BLOCK_POCKET_MCP_SERVER.name),
  issuedAt: z.string().min(1),
  subjectUserId: z.string().min(1),
  expiresAt: z.string().min(1),
  signature: z.string().min(32),
}).strict();

export const AcceleratorBlockPocketMcpArgsSchema = z.object({
  dataPack: DataPackSchema.optional().describe("Development-only AcceleratorDataPack JSON for one founder portal."),
  scope: ScopeSchema.optional().describe("Production portal scope. Server-side loaders resolve the release-scoped data pack and source context."),
  authorization: ScopeAuthorizationSchema.optional().describe("Signed, short-lived authorization for a production portal scope. Required for scoped calls before server-side loading."),
  sourceContext: SourceContextSchema.nullish().describe("Development-only PortalAssistantSourceContext with indexed document chunks. Production scoped calls must load it server-side."),
  query: z.string().trim().max(500).nullish().describe("Natural-language query used to rank time-aware block pockets."),
  maxPockets: z.number().int().positive().max(50).nullish().describe("Maximum pockets to return."),
}).refine((value) => Boolean(value.dataPack || value.scope), {
  message: "Provide either development dataPack input or a production scope.",
});

const CacheStatusSchema = z.object({
  key: z.string(),
  status: z.enum(["hit", "miss", "bypass"]),
});

const LevelCountsSchema = z.object({
  community: z.number(),
  portal: z.number(),
  widget: z.number(),
  stream: z.number(),
  block: z.number(),
});

export const AcceleratorBlockPocketMcpRouteOutputSchema = z.object({
  schema: z.string(),
  version: z.number(),
  query: z.string().nullable(),
  count: z.number(),
  cache: CacheStatusSchema,
  pockets: z.array(z.unknown()),
  lines: z.array(z.string()),
});

export const AcceleratorBlockPocketMcpAuditOutputSchema = z.object({
  schema: z.string(),
  version: z.number(),
  validHierarchy: z.boolean(),
  pocketCount: z.number(),
  cache: CacheStatusSchema,
  byLevel: LevelCountsSchema,
  issueCount: z.number(),
  issues: z.array(z.unknown()),
  missingTimeCount: z.number(),
  missingParentCount: z.number(),
  missingTime: z.array(z.string()),
  missingParent: z.array(z.string()),
});

export const ACCELERATOR_BLOCK_POCKET_MCP_INPUT_SCHEMA = AcceleratorBlockPocketMcpArgsSchema.shape;
export const ACCELERATOR_BLOCK_POCKET_MCP_ROUTE_OUTPUT_SCHEMA = AcceleratorBlockPocketMcpRouteOutputSchema.shape;
export const ACCELERATOR_BLOCK_POCKET_MCP_AUDIT_OUTPUT_SCHEMA = AcceleratorBlockPocketMcpAuditOutputSchema.shape;

export type AcceleratorBlockPocketMcpArgsInput = z.input<typeof AcceleratorBlockPocketMcpArgsSchema>;
export type AcceleratorBlockPocketMcpScopeAuthorization = z.infer<typeof ScopeAuthorizationSchema>;
