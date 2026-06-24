import {
  ACCELERATOR_UI_WORKFLOW_MCP_TOOLS,
  type AcceleratorUiWorkflowMcpToolName,
} from "@/lib/accelerator/object-system/ui-workflow-mcp";
import type { AcceleratorOutputMaterializationReceipt } from "@/lib/accelerator/output-plane";
import type {
  AcceleratorLivePilotPortalAppViewContext,
  AcceleratorLivePilotPortalAppViewTool,
} from "./contracts";

export const ACCELERATOR_LIVE_PILOT_DIRECT_MUTATION_PRIMITIVES = [
  "accelerator.mutate.portal_state",
  "accelerator.object.apply_patch",
] as const;

export function buildProgramOpsPortalAppViewContext(args: {
  appReceipt: AcceleratorOutputMaterializationReceipt;
  portalReceipt: AcceleratorOutputMaterializationReceipt;
}): AcceleratorLivePilotPortalAppViewContext {
  if (args.portalReceipt.targetKind !== "portal_projection") {
    throw new Error("Program ops portal view requires a portal_projection receipt.");
  }
  if (args.appReceipt.targetKind !== "app_runtime") {
    throw new Error("Program ops app view requires an app_runtime receipt.");
  }
  const excluded = new Set<string>(ACCELERATOR_LIVE_PILOT_DIRECT_MUTATION_PRIMITIVES);
  const availableTools = ACCELERATOR_UI_WORKFLOW_MCP_TOOLS
    .filter((tool) => !excluded.has(tool.primitiveId))
    .map((tool) => ({
      name: tool.name,
      primitiveId: tool.primitiveId,
      permissionClass: tool.permissionClass,
    }));
  return {
    schema: "accelerator.live_pilot_portal_app_view_context",
    version: 1,
    portalReceiptId: args.portalReceipt.receiptId,
    appReceiptId: args.appReceipt.receiptId,
    portalOutputRef: args.portalReceipt.outputRef,
    appOutputRef: args.appReceipt.outputRef,
    availableTools,
    excludedDirectMutationPrimitiveIds: [...ACCELERATOR_LIVE_PILOT_DIRECT_MUTATION_PRIMITIVES],
  };
}

export function assertProgramOpsPortalAppToolAllowed(args: {
  actorClass: "member" | "operator" | "admin";
  toolName: AcceleratorUiWorkflowMcpToolName;
  viewContext: AcceleratorLivePilotPortalAppViewContext;
}): AcceleratorLivePilotPortalAppViewTool {
  const tool = args.viewContext.availableTools.find((candidate) => candidate.name === args.toolName) ?? null;
  if (!tool) {
    throw new Error(`Live pilot portal/app view excludes direct canonical mutation tool ${args.toolName}.`);
  }
  if (args.viewContext.excludedDirectMutationPrimitiveIds.includes(tool.primitiveId)) {
    throw new Error(`Live pilot portal/app view denies direct canonical mutation primitive ${tool.primitiveId}.`);
  }
  if (args.actorClass === "member" && tool.permissionClass.endsWith(".write")) {
    throw new Error(`Live pilot member view cannot use write permission ${tool.permissionClass}.`);
  }
  return tool;
}
