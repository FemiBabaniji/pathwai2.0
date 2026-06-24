import { hashAcceleratorPrimitiveValue } from "@/lib/accelerator/primitives";
import {
  hashCanonicalSolutionSourceIntakePlan,
  type AcceleratorSolutionSourceIntakePlan,
} from "@/lib/accelerator/solutions/source-intake-contracts";
import type {
  AcceleratorConnectorBindingInput,
  PortalInstanceAccessPolicy,
} from "@/lib/accelerator/state-engine";
import { ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH } from "@/lib/accelerator/portal-builder/blueprints";

export type TenantPortalReleaseIdentityHashes = {
  accessPolicyHash: string | null;
  connectorBindingHash: string | null;
  portalAppRuntimeContractHash: string;
  sourceIntakePlanHash: string | null;
};

export function buildTenantPortalReleaseIdentityHashes(args: {
  accessPolicy?: PortalInstanceAccessPolicy | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  sourceIntakePlan?: AcceleratorSolutionSourceIntakePlan | null;
}): TenantPortalReleaseIdentityHashes {
  const connectorInputs = (args.connectorBindings ?? []).map((binding) => ({
    bindingId: binding.bindingId,
    connectionState: binding.connectionState,
    displayName: binding.displayName,
    metadata: binding.metadata ?? {},
    primitiveRoute: binding.primitiveRoute,
    sourceKind: binding.sourceKind,
  })).sort((a, b) => a.bindingId.localeCompare(b.bindingId));
  const selectedUserIds = [...(args.accessPolicy?.selectedUserIds ?? [])].sort();

  return {
    accessPolicyHash: args.accessPolicy
      ? hashAcceleratorPrimitiveValue({
          allowTenantAdmins: args.accessPolicy.allowTenantAdmins,
          mode: args.accessPolicy.mode,
          relationship: args.accessPolicy.requiredRelationship,
          selectedUserIds,
        })
      : null,
    connectorBindingHash: connectorInputs.length > 0
      ? hashAcceleratorPrimitiveValue(connectorInputs)
      : null,
    portalAppRuntimeContractHash: ACCELERATOR_PORTAL_APP_RUNTIME_CONTRACT_HASH,
    sourceIntakePlanHash: args.sourceIntakePlan
      ? hashCanonicalSolutionSourceIntakePlan(args.sourceIntakePlan)
      : null,
  };
}
