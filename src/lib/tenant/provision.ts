import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACCELERATOR_FLEET_SEEDS } from "@/lib/accelerator/contracts";
import { seedDefaultAcceleratorTemplateForTenant } from "@/lib/accelerator/repositories/template-repository";
import { resolvePortalRuntimeDescriptorFromTenant, type PortalRuntimeFamily } from "@/lib/portal/runtime-family";
import { type TenantVerticalPreset } from "@/lib/portal-vertical/types";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  normalizeTenantProvisioningType,
  resolveTenantIdentityVerticalPreset,
  resolveTenantVerticalPresetForProvisioningType,
  resolveTenantProvisioningTypeFromTenant,
  type TenantProvisioningType,
  usesAcceleratorProductizationForProvisioningType,
} from "./provisioning-types";
import { normalizeHostname } from "./resolve";

export type TenantManagementMode = "platform_managed" | "customer_managed";

type TenantRow = {
  id: string;
  name?: string | null;
  slug?: string | null;
  owner_user_id?: string | null;
  status?: string | null;
  settings?: Record<string, unknown> | null;
  metadata?: Record<string, unknown> | null;
  created_at?: string | null;
};

type TenantDomainRow = {
  dns_target?: string | null;
  tenant_id?: string | null;
  hostname?: string | null;
  is_primary?: boolean | null;
  kind?: string | null;
  ssl_status?: string | null;
  verification_token?: string | null;
  verified_at?: string | null;
};

type FleetRow = {
  tenant_id?: string | null;
};

type PortalRow = {
  tenant_id?: string | null;
};

type TenantMemberRow = {
  tenant_id?: string | null;
};

const DEFAULT_TENANT_FLEETS = [
  { name: "Sales Fleet", slug: "sales", category: "sales", sortOrder: 10 },
  { name: "Onboarding Fleet", slug: "onboarding", category: "onboarding", sortOrder: 20 },
  { name: "Engagement Fleet", slug: "engagement", category: "engagement", sortOrder: 30 },
  { name: "Renewal Fleet", slug: "renewal", category: "renewal", sortOrder: 40 },
] as const;

const RESERVED_TENANT_SLUGS = new Set([
  "dashboard",
  "fleets",
  "portal",
  "auth",
  "admin",
  "directory",
  "pathwai",
  "founder-intake",
  "owner-intake",
  "intake",
]);

const COARRAY_CANONICAL_DOMAIN_SUFFIX = ".coarray.com";

function toPlainRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

export function getSeededFleetDefinitionsForVertical(verticalPreset: TenantVerticalPreset) {
  if (verticalPreset === "accelerator") {
    return ACCELERATOR_FLEET_SEEDS.map((fleet) => ({
      name: fleet.name,
      slug: fleet.slug,
      category: fleet.category,
      sortOrder: fleet.sortOrder,
      metadata: fleet.metadata,
    }));
  }

  return DEFAULT_TENANT_FLEETS.map((fleet) => ({
    name: fleet.name,
    slug: fleet.slug,
    category: fleet.category,
    sortOrder: fleet.sortOrder,
    metadata: null,
  }));
}

export type TenantAdminSummary = {
  id: string;
  name: string;
  slug: string;
  status: string;
  runtimeFamily: PortalRuntimeFamily;
  ownerUserId: string | null;
  managementMode: TenantManagementMode;
  provisioningType: TenantProvisioningType;
  verticalPreset: TenantVerticalPreset;
  primaryHostname: string | null;
  hostnames: string[];
  counts: {
    members: number;
    fleets: number;
    portals: number;
  };
  createdAt: string | null;
};

export function normalizeTenantSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50);
}

export function normalizeTenantHostname(value?: string | null, fallbackSlug?: string | null) {
  const normalized = normalizeHostname(value);
  if (normalized) {
    return normalized;
  }

  const normalizedSlug = fallbackSlug ? normalizeTenantSlug(fallbackSlug) : "";
  return normalizedSlug ? `${normalizedSlug}.coarray.com` : null;
}

export async function listTenantsForAdmin(): Promise<TenantAdminSummary[]> {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const [
    { data: tenantData, error: tenantError },
    { data: domainData, error: domainError },
    { data: fleetData, error: fleetError },
    { data: portalData, error: portalError },
    { data: memberData, error: memberError },
  ] = await Promise.all([
    db.from("tenants").select("id, name, slug, owner_user_id, status, settings, metadata, created_at").order("created_at", { ascending: false }),
    db.from("tenant_domains").select("tenant_id, hostname, is_primary, kind"),
    db.from("fleets").select("tenant_id"),
    db.from("engagements").select("tenant_id"),
    db.from("tenant_members").select("tenant_id"),
  ]);

  if (tenantError) throw new Error(tenantError.message || "Failed to load tenants");
  if (domainError) throw new Error(domainError.message || "Failed to load tenant domains");
  if (fleetError) throw new Error(fleetError.message || "Failed to load tenant fleets");
  if (portalError) throw new Error(portalError.message || "Failed to load tenant portals");
  if (memberError) throw new Error(memberError.message || "Failed to load tenant members");

  const domainsByTenantId = new Map<string, TenantDomainRow[]>();
  for (const domain of (domainData ?? []) as TenantDomainRow[]) {
    if (!domain.tenant_id) continue;
    const current = domainsByTenantId.get(domain.tenant_id) ?? [];
    current.push(domain);
    domainsByTenantId.set(domain.tenant_id, current);
  }

  const counts = {
    fleets: new Map<string, number>(),
    portals: new Map<string, number>(),
    members: new Map<string, number>(),
  };

  for (const row of (fleetData ?? []) as FleetRow[]) {
    if (!row.tenant_id) continue;
    counts.fleets.set(row.tenant_id, (counts.fleets.get(row.tenant_id) ?? 0) + 1);
  }

  for (const row of (portalData ?? []) as PortalRow[]) {
    if (!row.tenant_id) continue;
    counts.portals.set(row.tenant_id, (counts.portals.get(row.tenant_id) ?? 0) + 1);
  }

  for (const row of (memberData ?? []) as TenantMemberRow[]) {
    if (!row.tenant_id) continue;
    counts.members.set(row.tenant_id, (counts.members.get(row.tenant_id) ?? 0) + 1);
  }

  return ((tenantData ?? []) as TenantRow[]).map((tenant) => {
    const tenantDomains = domainsByTenantId.get(tenant.id) ?? [];
    const primaryDomain = tenantDomains.find((domain) => domain.is_primary) ?? tenantDomains[0] ?? null;
    const settings = tenant.settings && typeof tenant.settings === "object" ? tenant.settings : {};
    const metadata = tenant.metadata && typeof tenant.metadata === "object" ? tenant.metadata : {};
    const managementMode = settings.managementMode === "customer_managed"
      ? "customer_managed"
      : "platform_managed";
    const provisioningType = resolveTenantProvisioningTypeFromTenant({
      metadata,
      settings,
    });
    const verticalPreset = resolveTenantIdentityVerticalPreset({
      metadata,
      settings,
    });
    const runtimeFamily = resolvePortalRuntimeDescriptorFromTenant(tenant).runtimeFamily;

    return {
      id: tenant.id,
      name: tenant.name ?? "Untitled tenant",
      slug: tenant.slug ?? tenant.id,
      status: tenant.status ?? "provisioning",
      runtimeFamily,
      ownerUserId: tenant.owner_user_id ?? null,
      managementMode,
      provisioningType,
      verticalPreset,
      primaryHostname: primaryDomain?.hostname ?? null,
      hostnames: tenantDomains
        .map((domain) => domain.hostname)
        .filter((value): value is string => typeof value === "string" && value.length > 0),
      counts: {
        members: counts.members.get(tenant.id) ?? 0,
        fleets: counts.fleets.get(tenant.id) ?? 0,
        portals: counts.portals.get(tenant.id) ?? 0,
      },
      createdAt: tenant.created_at ?? null,
    };
  });
}

export async function provisionTenant(args: {
  name: string;
  slug?: string | null;
  primaryHostname?: string | null;
  additionalHostnames?: string[] | null;
  managementMode?: TenantManagementMode | null;
  provisioningType?: TenantProvisioningType | null;
  verticalPreset?: TenantVerticalPreset | null;
  ownerUserId?: string | null;
  settingsOverrides?: Record<string, unknown> | null;
  metadataOverrides?: Record<string, unknown> | null;
  createdBy: string | null;
  db?: SupabaseClient | null;
  notes?: string | null;
}) {
  const db = args.db ?? getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const tenantName = args.name.trim();
  const tenantSlug = normalizeTenantSlug(args.slug || tenantName);
  if (!tenantSlug) {
    throw new Error("A valid tenant slug is required");
  }

  if (RESERVED_TENANT_SLUGS.has(tenantSlug)) {
    throw new Error("That tenant slug is reserved");
  }

  const managementMode = args.managementMode === "customer_managed"
    ? "customer_managed"
    : "platform_managed";
  const provisioningType = normalizeTenantProvisioningType(
    args.provisioningType ?? args.verticalPreset,
  );
  const verticalPreset = resolveTenantVerticalPresetForProvisioningType(provisioningType);
  const usesAcceleratorProductization = usesAcceleratorProductizationForProvisioningType(provisioningType);
  const settingsOverrides = toPlainRecord(args.settingsOverrides);
  const metadataOverrides = toPlainRecord(args.metadataOverrides);

  if (managementMode === "customer_managed" && !args.ownerUserId) {
    throw new Error("customer_managed tenants require an owner user id");
  }

  const canonicalHostname = buildTenantCanonicalHostname(tenantSlug);
  const primaryHostname = normalizeTenantHostname(args.primaryHostname, tenantSlug);
  if (!primaryHostname) {
    throw new Error("A valid primary hostname is required");
  }

  const extraHostnames = (args.additionalHostnames ?? [])
    .map((value) => normalizeTenantHostname(value))
    .filter((value): value is string => typeof value === "string" && value.length > 0 && value !== primaryHostname);

  const uniqueHostnames = Array.from(new Set([primaryHostname, ...extraHostnames, canonicalHostname]));
  assertNoReservedPlatformHostnames({
    canonicalHostname,
    hostnames: uniqueHostnames,
  });

  const [{ data: existingTenant }, { data: existingDomain }] = await Promise.all([
    db.from("tenants").select("id").eq("slug", tenantSlug).maybeSingle(),
    db.from("tenant_domains").select("id").in("hostname", uniqueHostnames),
  ]);

  if (existingTenant) {
    throw new Error("A tenant with that slug already exists");
  }

  if ((existingDomain ?? []).length > 0) {
    throw new Error("One of those hostnames is already assigned to another tenant");
  }

  const tenantSettings = {
    managementMode,
    managedByPlatform: managementMode === "platform_managed",
    ...(verticalPreset === "hospitality"
      ? {
          notifications: {
            hospitalityLifecycle: {
              enabled: true,
            },
          },
        }
      : usesAcceleratorProductization
        ? {
            accelerator: {
              starterTemplate: "startup_portfolio",
              fleetGrouping: "cohort_program_audience",
              product: {
                presetKey: "generic_accelerator",
                overrides: {
                  publicRouteStyle: "tenant_slug",
                },
              },
            },
          }
        : {}),
    ...settingsOverrides,
  };

  const tenantMetadata = {
    ...(usesAcceleratorProductization
      ? {
          accelerator: {
            fleetSemantics: "cohort_program_grouping",
            renderContract: "accelerator",
            product: {
              presetKey: "generic_accelerator",
              overrides: {
                publicRouteStyle: "tenant_slug",
              },
            },
          },
        }
      : {}),
    ...metadataOverrides,
    provisioningType,
    vertical: verticalPreset,
    notes: args.notes || null,
  };

  const { data: tenant, error: tenantError } = await db
    .from("tenants")
    .insert({
      name: tenantName,
      slug: tenantSlug,
      owner_user_id: args.ownerUserId || null,
      status: "active",
      created_by: args.createdBy || null,
      settings: tenantSettings,
      metadata: tenantMetadata,
    })
    .select("id, name, slug, owner_user_id, status, settings, metadata, created_at")
    .single();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message || "Failed to create tenant");
  }

  const domainInserts = uniqueHostnames.map((hostname) => buildTenantDomainInsert({
    canonicalHostname,
    createdBy: args.createdBy,
    hostname,
    isPrimary: hostname === primaryHostname,
    tenantId: tenant.id,
    tenantSlug,
  }));

  const { data: domains, error: domainError } = await db
    .from("tenant_domains")
    .insert(domainInserts)
    .select("tenant_id, hostname, is_primary, kind, verification_token, dns_target, ssl_status, verified_at");

  if (domainError) {
    await db.from("tenants").delete().eq("id", tenant.id);
    throw new Error(domainError.message || "Failed to create tenant domains");
  }

  if (args.ownerUserId) {
    const { error: memberError } = await db
      .from("tenant_members")
      .insert({
        tenant_id: tenant.id,
        user_id: args.ownerUserId,
        role: "owner",
        invited_by: args.createdBy || null,
        joined_at: new Date().toISOString(),
      });

    if (memberError) {
      console.error("Failed to create tenant owner membership:", memberError);
    }
  }

  const { error: fleetError } = await db
    .from("fleets")
    .insert(
      getSeededFleetDefinitionsForVertical(
        usesAcceleratorProductization ? "accelerator" : verticalPreset,
      ).map((fleet) => ({
        tenant_id: tenant.id,
        name: fleet.name,
        slug: fleet.slug,
        category: fleet.category,
        status: "active",
        is_system: true,
        sort_order: fleet.sortOrder,
        metadata: fleet.metadata ?? undefined,
        created_by: args.createdBy || null,
      })),
    );

  if (fleetError) {
    console.error("Failed to seed default tenant fleets:", fleetError);
  }

  if (usesAcceleratorProductization) {
    try {
      await seedDefaultAcceleratorTemplateForTenant({
        db,
        tenantId: tenant.id,
        ownerUserId: tenant.owner_user_id ?? null,
        createdBy: args.createdBy || null,
      });
    } catch (templateSeedError) {
      console.error("Failed to seed accelerator startup template:", templateSeedError);
    }
  }

  return {
    tenant: tenant as TenantRow,
    domains: (domains ?? []) as TenantDomainRow[],
  };
}

function buildTenantCanonicalHostname(tenantSlug: string) {
  return `${tenantSlug}${COARRAY_CANONICAL_DOMAIN_SUFFIX}`;
}

function buildTenantDomainInsert(args: {
  canonicalHostname: string;
  createdBy: string | null;
  hostname: string;
  isPrimary: boolean;
  tenantId: string;
  tenantSlug: string;
}) {
  const isPlatformSubdomain = args.hostname === args.canonicalHostname;
  return {
    tenant_id: args.tenantId,
    hostname: args.hostname,
    kind: isPlatformSubdomain ? "subdomain" : "custom",
    is_primary: args.isPrimary,
    verification_token: isPlatformSubdomain ? null : buildTenantDomainVerificationToken(args.tenantSlug),
    dns_target: isPlatformSubdomain ? null : args.canonicalHostname,
    ssl_status: isPlatformSubdomain ? "active" : "pending",
    verified_at: isPlatformSubdomain ? new Date().toISOString() : null,
    created_by: args.createdBy || null,
  };
}

function assertNoReservedPlatformHostnames(args: {
  canonicalHostname: string;
  hostnames: readonly string[];
}) {
  const reservedHostname = args.hostnames.find((hostname) => (
    isPlatformOwnedHostname(hostname) && hostname !== args.canonicalHostname
  ));
  if (reservedHostname) {
    throw new Error(`Platform hostnames must use the tenant canonical hostname (${args.canonicalHostname}).`);
  }
}

function isPlatformOwnedHostname(hostname: string) {
  return hostname === "coarray.com" || hostname.endsWith(COARRAY_CANONICAL_DOMAIN_SUFFIX);
}

function buildTenantDomainVerificationToken(tenantSlug: string) {
  return `coarray-domain-verification=${tenantSlug}-${randomUUID()}`;
}
