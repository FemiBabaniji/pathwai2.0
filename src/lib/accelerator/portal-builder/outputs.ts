import {
  buildAcceleratorObjectMcpResourceUri,
  buildAcceleratorProjectionCitation,
  type AcceleratorObjectProjectionRecord,
} from "@/lib/accelerator/object-system";
import type { AcceleratorPortalObject } from "@/lib/accelerator/object-system";
import type { PortalBlueprintRelease } from "./blueprints";

export const ACCELERATOR_PORTAL_BUILDER_OUTPUT_CONTEXT_SCHEMA = "accelerator.portal_builder.output_context";
export const ACCELERATOR_PORTAL_BUILDER_OUTPUT_CONTEXT_VERSION = 1;

export type PortalBuilderOutputContext = {
  schema: typeof ACCELERATOR_PORTAL_BUILDER_OUTPUT_CONTEXT_SCHEMA;
  version: typeof ACCELERATOR_PORTAL_BUILDER_OUTPUT_CONTEXT_VERSION;
  objectId: string;
  objectClass: AcceleratorPortalObject["objectClass"];
  blueprintReleaseId: string;
  uiProjectionRefs: readonly string[];
  mcpResources: readonly string[];
  aiCitations: readonly ReturnType<typeof buildAcceleratorProjectionCitation>[];
  freshness: {
    status: "fresh" | "stale" | "failed";
    checkedProjectionIds: readonly string[];
  };
};

export function buildPortalBuilderOutputContext(args: {
  object: AcceleratorPortalObject;
  release: PortalBlueprintRelease;
  projections: readonly AcceleratorObjectProjectionRecord[];
}): PortalBuilderOutputContext {
  const status = args.projections.some((projection) => projection.status === "failed")
    ? "failed"
    : args.projections.some((projection) => projection.status === "stale")
      ? "stale"
      : "fresh";

  return {
    schema: ACCELERATOR_PORTAL_BUILDER_OUTPUT_CONTEXT_SCHEMA,
    version: ACCELERATOR_PORTAL_BUILDER_OUTPUT_CONTEXT_VERSION,
    objectId: args.object.objectId,
    objectClass: args.object.objectClass,
    blueprintReleaseId: args.release.releaseId,
    uiProjectionRefs: args.projections
      .filter((projection) => projection.channel === "object_projection.widget" || projection.channel === "object_projection.pack")
      .map((projection) => projection.outputRef ?? projection.projectionId),
    mcpResources: [
      buildAcceleratorObjectMcpResourceUri({
        objectClass: args.object.objectClass,
        objectId: args.object.objectId,
      }),
      buildAcceleratorObjectMcpResourceUri({
        objectClass: args.object.objectClass,
        objectId: args.object.objectId,
        segment: "timeline",
      }),
    ],
    aiCitations: args.projections.map(buildAcceleratorProjectionCitation),
    freshness: {
      status,
      checkedProjectionIds: args.projections.map((projection) => projection.projectionId),
    },
  };
}

export function assertPublishedPortalUsesReleaseScopedProjections(args: {
  release: PortalBlueprintRelease;
  projections: readonly AcceleratorObjectProjectionRecord[];
}) {
  const offenders = args.projections.filter((projection) => projection.releaseId !== args.release.releaseId);
  if (offenders.length > 0) {
    throw new Error(`Published portal read non-release projections: ${offenders.map((projection) => projection.projectionId).join(", ")}`);
  }
  return args.projections;
}
