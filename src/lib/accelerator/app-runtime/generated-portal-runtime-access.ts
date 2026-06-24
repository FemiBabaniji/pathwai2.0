import "server-only";
import {
  createSupabaseAcceleratorStateEngineStore,
  type AcceleratorTenantPortalAppRuntime,
} from "@/lib/accelerator/state-engine";
import { getPortalServiceRoleDb } from "@/lib/portal/service-role-boundary";
import {
  ensureCommunitySelfServePortalAccess,
  loadPublishedTenantPortalApp,
} from "./community-self-serve-access";
import {
  buildTenantPortalAppEntrypoint,
  resolveTenantPortalAppSession,
  type TenantPortalAppSessionResolution,
} from "./member-access-activation";
import {
  readGeneratedMemberPortalRuntimeState,
  type GeneratedMemberPortalRuntimeState,
} from "./member-portal-runtime-state";

export type GeneratedPortalRuntimeAccessDecision =
  | {
    status: "not_found";
    portalId: string;
    releaseId: string | null;
    reason: "portal_app_not_found";
  }
  | {
    status: "login_required";
    portalId: string;
    releaseId: string | null;
    entrypointHref: string;
    portalApp: AcceleratorTenantPortalAppRuntime;
  }
  | {
    status: "community_self_serve_activation_required";
    portalId: string;
    releaseId: string | null;
    activationHref: string;
    portalApp: AcceleratorTenantPortalAppRuntime;
    session: TenantPortalAppSessionResolution;
  }
  | {
    status: "denied";
    portalId: string;
    releaseId: string | null;
    reason: string;
    session: TenantPortalAppSessionResolution;
  }
  | {
    status: "allowed";
    portalId: string;
    releaseId: string;
    portalApp: AcceleratorTenantPortalAppRuntime;
    runtimeState: GeneratedMemberPortalRuntimeState;
    session: TenantPortalAppSessionResolution;
  };

export async function resolveGeneratedPortalRuntimeAccess(args: {
  portalId: string;
  releaseId: string;
  user: { id: string } | null;
}): Promise<GeneratedPortalRuntimeAccessDecision> {
  const releaseId = args.releaseId;
  const db = getPortalServiceRoleDb();
  if (!db) return { status: "not_found", portalId: args.portalId, releaseId, reason: "portal_app_not_found" };

  const portalApp = await loadPublishedTenantPortalApp({
    db,
    portalId: args.portalId,
    releaseId,
  });
  if (!portalApp) return { status: "not_found", portalId: args.portalId, releaseId, reason: "portal_app_not_found" };

  if (!args.user) {
    return {
      status: "login_required",
      portalId: args.portalId,
      releaseId,
      entrypointHref: buildTenantPortalAppEntrypoint({ portalId: args.portalId, releaseId }),
      portalApp,
    };
  }

  const session = await resolveTenantPortalAppSession({
    db,
    portalId: args.portalId,
    releaseId,
    userId: args.user.id,
  });
  if (!session.allowed || !session.portalApp) {
    if (isCommunitySelfServeActivationRequired(session, portalApp)) {
      return {
        status: "community_self_serve_activation_required",
        portalId: args.portalId,
        releaseId,
        activationHref: buildCommunityActivationHref({ portalId: args.portalId, releaseId }),
        portalApp,
        session,
      };
    }
    return {
      status: "denied",
      portalId: args.portalId,
      releaseId,
      reason: session.deniedReason ?? "unknown",
      session,
    };
  }

  const runtimeState = await readGeneratedMemberPortalRuntimeState({
    portalApp: session.portalApp,
    stateEngineStore: createSupabaseAcceleratorStateEngineStore(db),
    userId: args.user.id,
  });

  return {
    status: "allowed",
    portalId: args.portalId,
    releaseId: session.portalApp.blueprintReleaseId,
    portalApp: session.portalApp,
    runtimeState,
    session,
  };
}

export async function activateGeneratedPortalCommunityAccess(args: {
  portalId: string;
  releaseId: string;
  userId: string;
}) {
  const db = getPortalServiceRoleDb();
  if (!db) throw new Error("Portal runtime database is not configured.");
  const result = await ensureCommunitySelfServePortalAccess({
    db,
    portalId: args.portalId,
    releaseId: args.releaseId,
    userId: args.userId,
    audit: {
      actorUserId: args.userId,
      reason: "community_self_serve_entry",
      surface: "portal_app_access_service",
    },
  });
  if (!result.ensured) {
    throw new Error(`Community self-serve access was not activated: ${result.reason}`);
  }
  return result;
}

function isCommunitySelfServeActivationRequired(
  session: TenantPortalAppSessionResolution,
  portalApp: AcceleratorTenantPortalAppRuntime,
) {
  return portalApp.login.accessPolicy.mode === "tenant_members"
    && (session.deniedReason === "tenant_membership_required" || session.deniedReason === "relationship_required");
}

function buildCommunityActivationHref(args: {
  portalId: string;
  releaseId: string;
}) {
  const query = `?releaseId=${encodeURIComponent(args.releaseId)}`;
  return `/api/app/portal/${encodeURIComponent(args.portalId)}/community-access${query}`;
}
