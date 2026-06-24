import {
  buildDefaultPortalBlueprint,
  buildPortalFunctionBindingsForBlock,
  listPortalBuilderBlocks,
  publishPortalBlueprint,
  type PortalFunctionBinding,
  type PortalSourceMapping,
} from "@/lib/accelerator/portal-builder";
import type { AcceleratorObjectProjectionRecord } from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives/stable-hash";
import type { ClientPortalDesignSession } from "./design-sessions";

export const ACCELERATOR_CLIENT_PORTAL_DASHBOARD_RELEASE_SCHEMA = "accelerator.client_portal.dashboard_release";
export const ACCELERATOR_CLIENT_PORTAL_DASHBOARD_RELEASE_VERSION = 1;

export type ClientPortalDashboardBlock = {
  dashboardBlockId: string;
  widgetId: string;
  objectClass: ClientPortalDesignSession["objectClass"];
  sourceMappingIds: readonly string[];
  functionBindingIds: readonly string[];
  projectionChannels: readonly ("object_projection.widget" | "object_projection.mcp_resource" | "object_projection.vector_chunk")[];
  visibility: "release_scoped";
};

export type ClientPortalDashboardRelease = {
  schema: typeof ACCELERATOR_CLIENT_PORTAL_DASHBOARD_RELEASE_SCHEMA;
  version: typeof ACCELERATOR_CLIENT_PORTAL_DASHBOARD_RELEASE_VERSION;
  dashboardReleaseId: string;
  designSessionId: string;
  tenantId: string;
  portalId: string | null;
  portalMode: ClientPortalDesignSession["portalMode"];
  objectClass: ClientPortalDesignSession["objectClass"];
  blueprintReleaseId: string;
  blueprintHash: string;
  primitiveReleaseId: string;
  dashboardBlocks: readonly ClientPortalDashboardBlock[];
  liveProjectionScope: {
    releaseId: string;
    readsDraft: false;
  };
  publishedAt: string;
};

export function buildClientPortalDashboardRelease(args: {
  session: ClientPortalDesignSession;
  sourceMappings: readonly PortalSourceMapping[];
  functionBindings?: readonly PortalFunctionBinding[];
  publishedAt?: string | null;
}): ClientPortalDashboardRelease {
  const blueprint = buildDefaultPortalBlueprint({
    tenantId: args.session.tenantId,
    kind: args.session.blueprintKind,
    generatedAt: args.publishedAt ?? null,
  });
  const builderBlocks = listPortalBuilderBlocks()
    .filter((block) => block.supportedObjectClasses.includes(args.session.objectClass));
  const functionBindings = args.functionBindings ?? builderBlocks.flatMap(buildPortalFunctionBindingsForBlock);
  const published = publishPortalBlueprint({
    blueprint,
    sourceMappings: args.sourceMappings,
    functionBindings,
    publishedAt: args.publishedAt ?? null,
  });
  const releaseHash = hashAcceleratorPrimitiveValue({
    sessionId: args.session.sessionId,
    blueprintReleaseId: published.release.releaseId,
    sourceMappings: args.sourceMappings.map((mapping) => mapping.mappingId),
    functionBindings: functionBindings.map((binding) => binding.bindingId),
  });

  return {
    schema: ACCELERATOR_CLIENT_PORTAL_DASHBOARD_RELEASE_SCHEMA,
    version: ACCELERATOR_CLIENT_PORTAL_DASHBOARD_RELEASE_VERSION,
    dashboardReleaseId: `portal_dashboard_release_${releaseHash.slice(0, 24)}`,
    designSessionId: args.session.sessionId,
    tenantId: args.session.tenantId,
    portalId: args.session.portalId,
    portalMode: args.session.portalMode,
    objectClass: args.session.objectClass,
    blueprintReleaseId: published.release.releaseId,
    blueprintHash: published.release.blueprintHash,
    primitiveReleaseId: published.release.primitiveReleaseId,
    dashboardBlocks: builderBlocks.map((block) => ({
      dashboardBlockId: `dashboard_block_${block.widgetId}`,
      widgetId: block.widgetId,
      objectClass: args.session.objectClass,
      sourceMappingIds: args.sourceMappings.map((mapping) => mapping.mappingId),
      functionBindingIds: functionBindings
        .filter((binding) => binding.blockId === block.blockId)
        .map((binding) => binding.bindingId),
      projectionChannels: ["object_projection.widget", "object_projection.mcp_resource", "object_projection.vector_chunk"],
      visibility: "release_scoped",
    })),
    liveProjectionScope: {
      releaseId: published.release.releaseId,
      readsDraft: false,
    },
    publishedAt: published.release.publishedAt,
  };
}

export function assertClientPortalDashboardReleaseScopedRead(args: {
  release: ClientPortalDashboardRelease;
  projections: readonly AcceleratorObjectProjectionRecord[];
}) {
  const offenders = args.projections.filter((projection) => projection.releaseId !== args.release.blueprintReleaseId);
  if (offenders.length > 0) {
    throw new Error(`Dashboard release read projections outside release scope: ${offenders.map((projection) => projection.projectionId).join(", ")}`);
  }
  return args.projections;
}
