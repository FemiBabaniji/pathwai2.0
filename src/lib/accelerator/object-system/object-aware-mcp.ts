import { buildAcceleratorPrimitiveRelease } from "@/lib/accelerator/primitives/release";
import type { AcceleratorPortalObjectClass } from "./portal-objects";

export const ACCELERATOR_OBJECT_MCP_RESOURCE_TEMPLATES = [{
  name: "accelerator.object",
  uriTemplate: "accelerator://objects/{objectClass}/{objectId}",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.object.timeline",
  uriTemplate: "accelerator://objects/{objectClass}/{objectId}/timeline",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.portal.objects",
  uriTemplate: "accelerator://portals/{portalId}/objects",
  permissionClass: "accelerator.object.read",
}, {
  name: "accelerator.portal.context",
  uriTemplate: "accelerator://portals/{portalId}/context",
  permissionClass: "accelerator.mcp.read",
}, {
  name: "accelerator.source_event",
  uriTemplate: "accelerator://source-events/{sourceEventId}",
  permissionClass: "accelerator.source_event.read",
}, {
  name: "accelerator.business_functions",
  uriTemplate: "accelerator://business-functions",
  permissionClass: "accelerator.business_function.read",
}] as const;

export const ACCELERATOR_OBJECT_MCP_TOOLS = [{
  name: "search_portal_objects",
  permissionClass: "accelerator.object.read",
}, {
  name: "get_portal_object_context",
  permissionClass: "accelerator.object.read",
}, {
  name: "apply_object_business_function",
  permissionClass: "accelerator.business_function.execute",
}, {
  name: "inspect_object_projection_freshness",
  permissionClass: "accelerator.object_projection.read",
}] as const;

export type AcceleratorObjectMcpToolDefinition = {
  name: typeof ACCELERATOR_OBJECT_MCP_TOOLS[number]["name"];
  permissionClass: string;
  runtimeOnly: true;
  productionInputPolicy: "server_loaded_context_only";
  tenantId: string;
  releaseId: string;
  policyVersion: string;
};

export type AcceleratorObjectMcpResourceDefinition = {
  name: typeof ACCELERATOR_OBJECT_MCP_RESOURCE_TEMPLATES[number]["name"];
  uriTemplate: string;
  permissionClass: string;
  productionInputPolicy: "server_loaded_context_only";
  tenantId: string;
  releaseId: string;
  policyVersion: string;
};

export function listAcceleratorObjectMcpResources(args: {
  tenantId: string;
  actorPermissionClasses?: readonly string[];
  releaseId?: string | null;
  policyVersion?: string | null;
}): AcceleratorObjectMcpResourceDefinition[] {
  const release = buildAcceleratorPrimitiveRelease();
  const allowed = args.actorPermissionClasses ? new Set(args.actorPermissionClasses) : null;
  return ACCELERATOR_OBJECT_MCP_RESOURCE_TEMPLATES
    .filter((resource) => !allowed || allowed.has(resource.permissionClass))
    .map((resource) => ({
      name: resource.name,
      uriTemplate: resource.uriTemplate,
      permissionClass: resource.permissionClass,
      productionInputPolicy: "server_loaded_context_only",
      tenantId: args.tenantId,
      releaseId: args.releaseId ?? release.releaseId,
      policyVersion: args.policyVersion ?? release.policyVersion,
    }));
}

export function listAcceleratorObjectMcpTools(args: {
  tenantId: string;
  actorPermissionClasses?: readonly string[];
  releaseId?: string | null;
  policyVersion?: string | null;
}): AcceleratorObjectMcpToolDefinition[] {
  const release = buildAcceleratorPrimitiveRelease();
  const allowed = args.actorPermissionClasses ? new Set(args.actorPermissionClasses) : null;
  return ACCELERATOR_OBJECT_MCP_TOOLS
    .filter((tool) => !allowed || allowed.has(tool.permissionClass))
    .map((tool) => ({
      name: tool.name,
      permissionClass: tool.permissionClass,
      runtimeOnly: true,
      productionInputPolicy: "server_loaded_context_only",
      tenantId: args.tenantId,
      releaseId: args.releaseId ?? release.releaseId,
      policyVersion: args.policyVersion ?? release.policyVersion,
    }));
}

export function buildAcceleratorObjectMcpResourceUri(args: {
  objectClass: AcceleratorPortalObjectClass;
  objectId: string;
  segment?: "timeline" | null;
}) {
  const base = `accelerator://objects/${args.objectClass}/${args.objectId}`;
  return args.segment === "timeline" ? `${base}/timeline` : base;
}

export function assertAcceleratorObjectMcpProductionInputPolicy(args: {
  mode: "production" | "test" | "development";
  callerSuppliedPack?: unknown;
}) {
  if (args.mode === "production" && typeof args.callerSuppliedPack !== "undefined") {
    throw new Error("Production object-aware MCP routes must load object context server-side.");
  }
}
