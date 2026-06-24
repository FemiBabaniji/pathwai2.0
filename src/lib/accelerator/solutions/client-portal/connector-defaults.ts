import { getAcceleratorSourceConnector } from "@/lib/accelerator/object-system";
import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import type { PortalSourceMapping } from "@/lib/accelerator/portal-builder";
import { titleFromSlug } from "./utils";

export function buildDefaultConnectorBindings(args: {
  tenantId: string;
  solutionSlug: string;
  portalId: string | null;
  sourceMappings: readonly PortalSourceMapping[];
}): AcceleratorConnectorBindingInput[] {
  return args.sourceMappings.map((mapping) => {
    const connector = getAcceleratorSourceConnector(mapping.sourceKind);
    const nativePortalForm = mapping.sourceKind === "portal_form";
    return {
      bindingId: `connector_binding_${hashAcceleratorPrimitiveValue({
        tenantId: args.tenantId,
        portalId: args.portalId,
        solutionSlug: args.solutionSlug,
        sourceKind: mapping.sourceKind,
        sourceMappingId: mapping.mappingId,
      }).slice(0, 24)}`,
      sourceKind: mapping.sourceKind,
      displayName: connector?.displayName ?? titleFromSlug(mapping.sourceKind),
      connectionState: nativePortalForm ? "connected" : "needs_credentials",
      primitiveRoute: "accelerator.source.capture",
      metadata: {
        connectorId: connector?.connectorId ?? null,
        sourceMappingId: mapping.mappingId,
        configuredBy: nativePortalForm ? "member_instantiation_contract" : "accelerator_solutions_api",
        ...(nativePortalForm ? {
          portalNative: true,
          portalNativeSourceId: `portal_form://${args.tenantId}/${args.solutionSlug}/${mapping.mappingId}`,
          sourceRef: `portal_form://${args.tenantId}/${args.solutionSlug}/${mapping.mappingId}`,
        } : {}),
      },
    };
  });
}
