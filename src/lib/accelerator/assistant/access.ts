import type {
  PortalAccessMode,
  PortalParticipantRole,
} from "@/lib/public-runtime/contracts/participant-access-state";
import type { TenantRole } from "@/lib/tenant/auth";

export function canAccessAcceleratorPortalAssistant(args: {
  accessMode: PortalAccessMode;
  tenantRole?: TenantRole | null;
  participantRole?: PortalParticipantRole | null;
}) {
  if (args.accessMode === "tenant_member") {
    return true;
  }

  if (args.accessMode === "participant") {
    return args.participantRole === "client_contact";
  }

  return false;
}

export function buildAcceleratorPortalAssistantAccessError() {
  return "The accelerator assistant is available only to tenant members/operators and the portal owner.";
}
