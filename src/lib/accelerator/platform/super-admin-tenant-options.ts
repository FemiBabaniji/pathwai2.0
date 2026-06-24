import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  AcceleratorSolutionsTenantOption,
  AcceleratorTenantDomainProvisioningSummary,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { provisionTenant } from "@/lib/tenant/provision";

type TenantRow = {
  id?: string | null;
  metadata?: unknown;
  name?: string | null;
  settings?: unknown;
  slug?: string | null;
  status?: string | null;
};

type TenantDomainRow = TenantDomainSummaryInput & {
  tenant_id?: string | null;
};

export function buildSuperAdminTenantOption(row: {
  domains?: readonly TenantDomainSummaryInput[] | null;
  id: string;
  name: string;
  slug: string;
  tenantEnvironment?: "production" | "demo";
}): AcceleratorSolutionsTenantOption {
  return {
    domains: summarizeTenantDomains(row.domains ?? []),
    initials: initialsForName(row.name),
    tenantEnvironment: row.tenantEnvironment ?? "production",
    tenantId: row.id,
    tenantName: row.name,
    tenantSlug: row.slug,
  };
}

export function buildCurrentSuperAdminTenantOption(args: {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
}) {
  return buildSuperAdminTenantOption({
    id: args.tenantId,
    name: args.tenantName,
    slug: args.tenantSlug,
  });
}

export async function listSuperAdminAcceleratorTenantOptions(args: {
  current: AcceleratorSolutionsTenantOption;
  db: SupabaseClient;
}) {
  const [
    { data, error },
    { data: domainData, error: domainError },
  ] = await Promise.all([
    args.db
      .from("tenants")
      .select("id, slug, name, status, metadata, settings")
      .eq("status", "active")
      .order("name", { ascending: true }),
    args.db
      .from("tenant_domains")
      .select("tenant_id, hostname, kind, is_primary, verification_token, dns_target, ssl_status, verified_at"),
  ]);

  if (error) throw new Error(error.message || "Failed to list accelerator tenants.");
  if (domainError) throw new Error(domainError.message || "Failed to list accelerator tenant domains.");

  const rows = Array.isArray(data) ? data as TenantRow[] : [];
  const domainsByTenantId = groupTenantDomains(domainData);
  const options = rows
    .filter(isActiveAcceleratorTenantRow)
    .map((row) => buildSuperAdminTenantOption({
      domains: domainsByTenantId.get(row.id ?? "") ?? [],
      id: row.id ?? "",
      name: row.name ?? row.slug ?? "Untitled tenant",
      slug: row.slug ?? "",
      tenantEnvironment: asRecord(row.metadata)?.demo === true ? "demo" : "production",
    }))
    .filter((option) => option.tenantId && option.tenantSlug);

  return uniqueTenantOptions([...options, args.current]);
}

export async function createDemoAcceleratorTenant(args: {
  actorUserId: string | null;
  additionalHostnames?: readonly string[] | null;
  db: SupabaseClient;
  generatedAt?: string | null;
  name?: string | null;
  primaryHostname?: string | null;
  slug?: string | null;
}) {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const name = normalizeTenantName(args.name) ?? "Demo Tenant";
  const slug = normalizeTenantName(args.slug)
    ? slugifyTenantName(args.slug ?? "")
    : buildSuperAdminDemoTenantSlug({ generatedAt, name });
  const result = await provisionTenant({
    db: args.db,
    name,
    slug,
    primaryHostname: args.primaryHostname ?? `${slug}.coarray.com`,
    additionalHostnames: [...(args.additionalHostnames ?? [])],
    provisioningType: "accelerator",
    verticalPreset: "accelerator",
    ownerUserId: null,
    createdBy: args.actorUserId,
    metadataOverrides: {
      createdAtFromSuperAdmin: generatedAt,
      createdByPlatformAdminUserId: args.actorUserId,
      createdFromSurface: "super_admin_solutions_dashboard",
      demo: true,
    },
    notes: "Provisioned from the Super Admin solutions dashboard.",
  });

  const row = result.tenant;
  if (!row.id || !row.slug) {
    throw new Error("Demo tenant was created without a usable id or slug.");
  }

  return buildSuperAdminTenantOption({
    domains: result.domains,
    id: row.id,
    name: row.name ?? name,
    slug: row.slug,
    tenantEnvironment: "demo",
  });
}

export function buildSuperAdminDemoTenantSlug(args: {
  generatedAt?: string | null;
  name?: string | null;
}) {
  const generatedAt = args.generatedAt ?? new Date().toISOString();
  const name = normalizeTenantName(args.name) ?? "Demo Tenant";
  return `${slugifyTenantName(name)}-${buildTenantSuffix(generatedAt)}`;
}

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function buildTenantSuffix(value: string) {
  const time = Date.parse(value);
  return Number.isFinite(time)
    ? Math.abs(time).toString(36).slice(-6)
    : Date.now().toString(36).slice(-6);
}

function initialsForName(value: string) {
  const initials = value.split(/\s+/).filter(Boolean).slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
  return initials || "DT";
}

function isActiveAcceleratorTenantRow(row: TenantRow) {
  if (!row.id || !row.slug || row.status !== "active") return false;
  const metadata = asRecord(row.metadata);
  const settings = asRecord(row.settings);
  return metadata?.vertical === "accelerator" || settings?.vertical === "accelerator";
}

function normalizeTenantName(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function slugifyTenantName(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 42) || "demo-tenant";
}

function uniqueTenantOptions(options: readonly AcceleratorSolutionsTenantOption[]) {
  const seen = new Set<string>();
  return options.filter((option) => {
    if (seen.has(option.tenantSlug)) return false;
    seen.add(option.tenantSlug);
    return true;
  });
}

function groupTenantDomains(value: unknown) {
  const domainsByTenantId = new Map<string, TenantDomainRow[]>();
  for (const domain of Array.isArray(value) ? value as TenantDomainRow[] : []) {
    if (!domain.tenant_id) continue;
    domainsByTenantId.set(domain.tenant_id, [
      ...(domainsByTenantId.get(domain.tenant_id) ?? []),
      domain,
    ]);
  }
  return domainsByTenantId;
}

type TenantDomainSummaryInput = {
  dns_target?: string | null;
  hostname?: string | null;
  is_primary?: boolean | null;
  kind?: string | null;
  ssl_status?: string | null;
  verification_token?: string | null;
  verified_at?: string | null;
};

function summarizeTenantDomains(
  domains: readonly TenantDomainSummaryInput[],
): AcceleratorTenantDomainProvisioningSummary[] {
  return domains
    .map(summarizeTenantDomain)
    .filter((domain): domain is AcceleratorTenantDomainProvisioningSummary => Boolean(domain));
}

function summarizeTenantDomain(
  domain: TenantDomainSummaryInput,
): AcceleratorTenantDomainProvisioningSummary | null {
  if (!domain.hostname) return null;
  return {
    dnsTarget: typeof domain.dns_target === "string" ? domain.dns_target : null,
    hostname: domain.hostname,
    isPrimary: domain.is_primary === true,
    kind: domain.kind === "custom" ? "custom" : "subdomain",
    sslStatus: domain.ssl_status === "active" || domain.ssl_status === "failed" ? domain.ssl_status : "pending",
    verificationToken: typeof domain.verification_token === "string" ? domain.verification_token : null,
    verifiedAt: typeof domain.verified_at === "string" ? domain.verified_at : null,
  };
}
