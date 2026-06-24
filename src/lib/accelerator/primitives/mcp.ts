import {
  ACCELERATOR_AUTOMATION_RULE_PRIMITIVE_IDS,
  ACCELERATOR_EXTERNAL_AUTHORITY_PRIMITIVE_IDS,
  ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_IDS,
  buildAcceleratorPrimitiveContractManifest,
  listAcceleratorPrimitiveContracts,
  ACCELERATOR_REVIEW_APPROVAL_PRIMITIVE_IDS,
} from "@/lib/accelerator/packet/primitive-contracts";
import {
  buildAcceleratorPrimitiveRelease,
  buildAcceleratorPrimitiveReleaseAdvertisement,
} from "./release";

export {
  ACCELERATOR_OBJECT_MCP_RESOURCE_TEMPLATES,
  ACCELERATOR_OBJECT_MCP_TOOLS,
  assertAcceleratorObjectMcpProductionInputPolicy,
  buildAcceleratorObjectMcpResourceUri,
  listAcceleratorObjectMcpResources,
  listAcceleratorObjectMcpTools,
} from "@/lib/accelerator/object-system/object-aware-mcp";

export const ACCELERATOR_PRIMITIVE_MCP_RESOURCE = {
  name: "accelerator.primitive_manifest",
  uri: "accelerator://primitives/manifest",
  title: "Accelerator Primitive Manifest",
  mimeType: "application/json",
} as const;

export const ACCELERATOR_PRIMITIVE_RELEASE_MCP_RESOURCE = {
  name: "accelerator.primitive_release",
  uri: "accelerator://primitives/release",
  title: "Accelerator Primitive Release",
  mimeType: "application/json",
} as const;

export type AcceleratorPrimitiveMcpToolDefinition = {
  name: string;
  primitiveId: string;
  description: string;
  inputSchema: string;
  outputSchema: string;
  schemaFormat: "zod";
  schemaVersion: number;
  releaseId: string;
  permissionClass: string;
};

export type AcceleratorMcpTransportStrategy = {
  local: {
    transport: "stdio";
    command: string;
  };
  remote: {
    transport: "http-oauth";
    authRequired: true;
    rateLimitRequired: true;
    auditRequired: true;
  };
};

export function buildAcceleratorPrimitiveMcpResource(args: { generatedAt?: string | null } = {}) {
  const release = buildAcceleratorPrimitiveRelease({ createdAt: args.generatedAt ?? null });
  return {
    resource: ACCELERATOR_PRIMITIVE_MCP_RESOURCE,
    releaseId: release.releaseId,
    text: JSON.stringify(buildAcceleratorPrimitiveContractManifest({ generatedAt: args.generatedAt ?? null }), null, 2),
  };
}

export function buildAcceleratorPrimitiveReleaseMcpResource(args: { generatedAt?: string | null } = {}) {
  const release = buildAcceleratorPrimitiveRelease({ createdAt: args.generatedAt ?? null });
  return {
    resource: ACCELERATOR_PRIMITIVE_RELEASE_MCP_RESOURCE,
    releaseId: release.releaseId,
    text: JSON.stringify(buildAcceleratorPrimitiveReleaseAdvertisement(release), null, 2),
  };
}

export function listAcceleratorPrimitiveMcpTools(args: {
  actorPermissionClasses?: readonly string[];
  callablePrimitiveIds?: readonly string[];
  generatedAt?: string | null;
} = {}): AcceleratorPrimitiveMcpToolDefinition[] {
  const release = buildAcceleratorPrimitiveRelease({ createdAt: args.generatedAt ?? null });
  const allowedClasses = args.actorPermissionClasses ? new Set(args.actorPermissionClasses) : null;
  const callablePrimitiveIds = args.callablePrimitiveIds ? new Set(args.callablePrimitiveIds) : null;
  const contractTools = listAcceleratorPrimitiveContracts()
    .filter((contract) => contract.surfaces.includes("mcp"))
    .filter((contract) => isMcpCallableContractTool(contract.primitiveId, callablePrimitiveIds))
    .filter((contract) => !allowedClasses || allowedClasses.has(contract.policyBinding.permissionClass))
    .map((contract) => ({
      name: primitiveIdToMcpToolName(contract.primitiveId),
      primitiveId: contract.primitiveId,
      description: contract.description,
      inputSchema: contract.lifecycle.inputSchema,
      outputSchema: contract.lifecycle.outputSchema,
      schemaFormat: contract.lifecycle.schemaFormat,
      schemaVersion: contract.lifecycle.schemaVersion,
      releaseId: release.releaseId,
      permissionClass: contract.policyBinding.permissionClass,
    }));
  const contractPrimitiveIds = new Set(contractTools.map((tool) => tool.primitiveId));
  const outputTools = ACCELERATOR_PRIMITIVE_MCP_OUTPUT_TOOL_DEFINITIONS
    .filter((tool) => !contractPrimitiveIds.has(tool.primitiveId))
    .filter((tool) => !allowedClasses || allowedClasses.has(tool.permissionClass))
    .map((tool) => ({
      ...tool,
      releaseId: release.releaseId,
    }));

  return [...contractTools, ...outputTools];
}

export function buildAcceleratorMcpTransportStrategy(): AcceleratorMcpTransportStrategy {
  return {
    local: {
      transport: "stdio",
      command: "npm run mcp:accelerator-output-bus",
    },
    remote: {
      transport: "http-oauth",
      authRequired: true,
      rateLimitRequired: true,
      auditRequired: true,
    },
  };
}

const ACCELERATOR_PRIMITIVE_MCP_OUTPUT_TOOL_DEFINITIONS: readonly Omit<AcceleratorPrimitiveMcpToolDefinition, "releaseId">[] = [{
  name: "propose_output_materialization",
  primitiveId: "accelerator.output.propose_materialization",
  description: "Propose governed output materialization from durable output route and receipt ids.",
  inputSchema: "accelerator.mcp_output.propose_materialization.input",
  outputSchema: "accelerator.mcp_output.propose_materialization.output",
  schemaFormat: "zod",
  schemaVersion: 1,
  permissionClass: "accelerator.output.propose",
}, {
  name: "inspect_output_receipt",
  primitiveId: "accelerator.output.inspect_receipt",
  description: "Inspect a durable output receipt without exposing raw customer data.",
  inputSchema: "accelerator.mcp_output.inspect_receipt.input",
  outputSchema: "accelerator.mcp_output.inspect_receipt.output",
  schemaFormat: "zod",
  schemaVersion: 1,
  permissionClass: "accelerator.output.read",
}, {
  name: "inspect_projection_freshness",
  primitiveId: "accelerator.output.inspect_freshness",
  description: "Inspect projection freshness through durable output receipt evidence.",
  inputSchema: "accelerator.mcp_output.inspect_freshness.input",
  outputSchema: "accelerator.mcp_output.inspect_freshness.output",
  schemaFormat: "zod",
  schemaVersion: 1,
  permissionClass: "accelerator.output.read",
}, {
  name: "read_citation_packet",
  primitiveId: "accelerator.output.read_citation_packet",
  description: "Read strict citation packet metadata from a durable output receipt.",
  inputSchema: "accelerator.mcp_output.read_citation_packet.input",
  outputSchema: "accelerator.mcp_output.read_citation_packet.output",
  schemaFormat: "zod",
  schemaVersion: 1,
  permissionClass: "accelerator.output.read",
}];

function primitiveIdToMcpToolName(primitiveId: string) {
  return primitiveId.replaceAll(".", "_").replaceAll("-", "_");
}

const PLATFORM_OPERATION_MCP_TOOL_IDS = new Set<string>([
  ...ACCELERATOR_MANAGED_OBJECT_RUNTIME_PRIMITIVE_IDS,
  ...ACCELERATOR_EXTERNAL_AUTHORITY_PRIMITIVE_IDS,
  ...ACCELERATOR_REVIEW_APPROVAL_PRIMITIVE_IDS,
  ...ACCELERATOR_AUTOMATION_RULE_PRIMITIVE_IDS,
]);

function isMcpCallableContractTool(primitiveId: string, callablePrimitiveIds: Set<string> | null) {
  if (!PLATFORM_OPERATION_MCP_TOOL_IDS.has(primitiveId)) return true;
  return callablePrimitiveIds?.has(primitiveId) ?? false;
}

export function buildAcceleratorPrimitiveMcpListChangedNotification(args: {
  reason: "primitive_release_changed" | "policy_changed";
  generatedAt?: string | null;
}): Record<string, unknown> {
  const release = buildAcceleratorPrimitiveRelease({ createdAt: args.generatedAt ?? null });
  return {
    jsonrpc: "2.0",
    method: "notifications/resources/list_changed",
    params: {
      reason: args.reason,
      releaseId: release.releaseId,
      policyVersion: release.policyVersion,
      generatedAt: args.generatedAt ?? null,
    },
  };
}

export function buildAcceleratorPrimitiveMcpToolsListChangedNotification(args: {
  reason: "primitive_release_changed" | "policy_changed";
  actorPermissionClasses?: readonly string[];
  generatedAt?: string | null;
}): Record<string, unknown> {
  const release = buildAcceleratorPrimitiveRelease({ createdAt: args.generatedAt ?? null });
  return {
    jsonrpc: "2.0",
    method: "notifications/tools/list_changed",
    params: {
      reason: args.reason,
      releaseId: release.releaseId,
      policyVersion: release.policyVersion,
      generatedAt: args.generatedAt ?? null,
      toolNames: listAcceleratorPrimitiveMcpTools({
        actorPermissionClasses: args.actorPermissionClasses,
        generatedAt: args.generatedAt ?? null,
      }).map((tool) => tool.name),
    },
  };
}
