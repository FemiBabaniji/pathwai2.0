import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isBfnDemoAdminUser } from "@/lib/accelerator/bfn/demo-admin-identity";
import { resolveAcceleratorUserFieldScopes } from "@/lib/accelerator/field-scope-access";
import { loadAcceleratorMentorAssignedPortalSlugsForUser } from "@/lib/accelerator/mentors/access";
import {
  readPortfolioFieldScopeArray,
  type PortfolioFieldScope,
} from "@/lib/accelerator/portfolio/field-scopes";
import type {
  AcceleratorRbacOperatorTenantRole,
  AcceleratorTenantFieldScopeMap,
  AcceleratorTenantRbacConfig,
  ResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";
import {
  resolveTenantMembership,
  type TenantRole,
} from "@/lib/tenant/auth";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import { loadClaimedPortalOwnerships } from "@/lib/accelerator/bfn/rbac-owned-portals";

export type BfnPersona = "superadmin" | "operator" | "portal_owner" | "none";

export type BfnCapabilities = {
  canViewDirectory: boolean;
  canViewWorkspace: boolean;
  canUseAsk: boolean;
  canViewAllPortals: boolean;
  canEditAnyPortal: boolean;
  canEditOwnPortal: boolean;
  canManageCampaigns: boolean;
  canManageQuestionnaires: boolean;
  canManageSettings: boolean;
  canManageConnections: boolean;
  accessiblePortalSlugs: string[];
  primaryPortalSlug: string | null;
};

export type ResolvedBfnAccessContext = {
  persona: BfnPersona;
  tenantRole: TenantRole | null;
  fieldScopes: PortfolioFieldScope[];
  membership: {
    tenantRole: TenantRole;
    isPlatformAdmin: boolean;
  } | null;
  capabilities: BfnCapabilities;
};

type BfnAccessUser = Pick<User, "id" | "email"> & Partial<Pick<User, "app_metadata">>;

const DEFAULT_OPERATOR_TENANT_ROLES: TenantRole[] = ["owner", "admin", "editor"];
const DEFAULT_PORTAL_OWNER_PARTICIPANT_ROLE = "client_contact";
const TENANT_MEMBER_ROLES: TenantRole[] = ["owner", "admin", "editor", "viewer"];

function normalizeEmail(value: string | null | undefined) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}

function toTenantHostContext(
  tenant: Pick<TenantHostContext, "id" | "slug" | "name" | "ownerUserId" | "status">,
): TenantHostContext {
  return {
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    ownerUserId: tenant.ownerUserId ?? null,
    status: tenant.status ?? null,
    hostname: "",
    domainKind: null,
    isPrimary: true,
  };
}

export function isBfnAcceleratorProductConfig(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "presetKey"> | null | undefined,
) {
  return config?.presetKey === "bfn_networking";
}

export function resolveBfnTenantRbacConfig(
  config: Pick<ResolvedAcceleratorTenantProductConfig, "presetKey" | "rbac"> | null | undefined,
): AcceleratorTenantRbacConfig | null {
  if (!isBfnAcceleratorProductConfig(config)) {
    return null;
  }

  const fieldScopesByTenantRole = TENANT_MEMBER_ROLES.reduce<AcceleratorTenantFieldScopeMap>((accumulator, role) => {
    const scopes = readPortfolioFieldScopeArray(config?.rbac?.fieldScopesByTenantRole?.[role]);
    if (scopes.length > 0 || Object.prototype.hasOwnProperty.call(config?.rbac?.fieldScopesByTenantRole ?? {}, role)) {
      accumulator[role] = scopes;
    }
    return accumulator;
  }, {});

  return {
    superAdminEmails: (config?.rbac?.superAdminEmails ?? [])
      .map((entry) => normalizeEmail(entry))
      .filter((entry): entry is string => Boolean(entry)),
    operatorTenantRoles: (config?.rbac?.operatorTenantRoles ?? DEFAULT_OPERATOR_TENANT_ROLES)
      .filter((entry): entry is AcceleratorRbacOperatorTenantRole => DEFAULT_OPERATOR_TENANT_ROLES.includes(entry as TenantRole)),
    portalOwnerParticipantRole:
      config?.rbac?.portalOwnerParticipantRole ?? DEFAULT_PORTAL_OWNER_PARTICIPANT_ROLE,
    fieldScopesByTenantRole:
      Object.keys(fieldScopesByTenantRole).length > 0
        ? fieldScopesByTenantRole
        : null,
  };
}

function buildBfnCapabilities(args: {
  persona: BfnPersona;
  accessiblePortalSlugs: string[];
  primaryPortalSlug: string | null;
}) {
  const fullWorkspaceAccess = args.persona === "superadmin" || args.persona === "operator";
  const ownPortalAccess = args.persona === "portal_owner";

  return {
    canViewDirectory: fullWorkspaceAccess || ownPortalAccess,
    canViewWorkspace: fullWorkspaceAccess,
    canUseAsk: fullWorkspaceAccess,
    canViewAllPortals: fullWorkspaceAccess,
    canEditAnyPortal: fullWorkspaceAccess,
    canEditOwnPortal: fullWorkspaceAccess || ownPortalAccess,
    canManageCampaigns: fullWorkspaceAccess,
    canManageQuestionnaires: fullWorkspaceAccess,
    canManageSettings: fullWorkspaceAccess,
    canManageConnections: fullWorkspaceAccess,
    accessiblePortalSlugs: args.accessiblePortalSlugs,
    primaryPortalSlug: args.primaryPortalSlug,
  } satisfies BfnCapabilities;
}

export async function resolveBfnAccessContext(args: {
  db: SupabaseClient;
  tenant: Pick<TenantHostContext, "id" | "slug" | "name" | "ownerUserId" | "status">;
  productConfig: Pick<ResolvedAcceleratorTenantProductConfig, "presetKey" | "rbac"> | null;
  user: BfnAccessUser | null;
}): Promise<ResolvedBfnAccessContext | null> {
  const rbac = resolveBfnTenantRbacConfig(args.productConfig);
  if (!rbac) {
    return null;
  }

  const membership = args.user?.id
    ? await resolveTenantMembership(args.user.id, toTenantHostContext(args.tenant))
    : null;

  const normalizedUserEmail = normalizeEmail(args.user?.email ?? null);
  const isSuperadmin = Boolean(
    isBfnDemoAdminUser(args.user)
    || (
      normalizedUserEmail
      && (rbac.superAdminEmails ?? []).includes(normalizedUserEmail)
    ),
  );
  const isOperator = Boolean(
    membership
    && (rbac.operatorTenantRoles ?? DEFAULT_OPERATOR_TENANT_ROLES).includes(membership.tenantRole),
  );
  const claimedPortals = args.user?.id
    ? await loadClaimedPortalOwnerships({
        db: args.db,
        tenantId: args.tenant.id,
        userId: args.user.id,
        participantRole: rbac.portalOwnerParticipantRole ?? DEFAULT_PORTAL_OWNER_PARTICIPANT_ROLE,
      })
    : [];
  const mentorAssignedPortalSlugs = membership
    ? await loadAcceleratorMentorAssignedPortalSlugsForUser({
        db: args.db,
        tenantId: args.tenant.id,
        userEmail: normalizedUserEmail,
      })
    : [];
  const accessiblePortalSlugs = [...new Set([
    ...claimedPortals.map((portal) => portal.portalSlug),
    ...mentorAssignedPortalSlugs,
  ])];
  const primaryPortalSlug = accessiblePortalSlugs[0] ?? null;
  const persona: BfnPersona = isSuperadmin
    ? "superadmin"
    : isOperator
      ? "operator"
      : accessiblePortalSlugs.length > 0
        ? "portal_owner"
        : "none";
  const fieldScopes = await resolveAcceleratorUserFieldScopes({
    db: args.db,
    tenantId: args.tenant.id,
    userId: args.user?.id ?? null,
    tenantRole: membership?.tenantRole ?? null,
    productConfig: {
      rbac,
    },
    includeAllScopes: isSuperadmin,
  });

  return {
    persona,
    fieldScopes,
    membership: membership
      ? {
          tenantRole: membership.tenantRole,
          isPlatformAdmin: membership.isPlatformAdmin,
        }
      : null,
    tenantRole: isSuperadmin ? "owner" : membership?.tenantRole ?? null,
    capabilities: buildBfnCapabilities({
      persona,
      accessiblePortalSlugs,
      primaryPortalSlug,
    }),
  };
}

export function canBfnAccessPortalSlug(args: {
  access: Pick<ResolvedBfnAccessContext, "persona" | "capabilities">;
  portalSlug: string | null | undefined;
}) {
  if (!args.portalSlug) {
    return false;
  }

  if (args.access.persona === "superadmin" || args.access.persona === "operator") {
    return true;
  }

  return args.access.capabilities.accessiblePortalSlugs.includes(args.portalSlug);
}
