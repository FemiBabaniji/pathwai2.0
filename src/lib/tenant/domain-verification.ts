import { resolveCname, resolveTxt } from "node:dns/promises";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeHostname } from "./resolve";

export type TenantDomainDnsResolver = {
  resolveCname: (hostname: string) => Promise<string[]>;
  resolveTxt: (hostname: string) => Promise<string[][]>;
};

type TenantDomainVerificationRow = {
  dns_target?: string | null;
  hostname?: string | null;
  is_primary?: boolean | null;
  kind?: string | null;
  ssl_status?: string | null;
  tenant_id?: string | null;
  verification_token?: string | null;
  verified_at?: string | null;
};

const DEFAULT_DNS_RESOLVER: TenantDomainDnsResolver = {
  resolveCname,
  resolveTxt,
};

export async function verifyTenantDomainDns(args: {
  db: SupabaseClient;
  hostname: string;
  now?: string;
  resolver?: TenantDomainDnsResolver;
  tenantId: string;
}) {
  const hostname = normalizeHostname(args.hostname);
  if (!hostname) throw new Error("A valid hostname is required.");

  const { data, error } = await args.db
    .from("tenant_domains")
    .select("tenant_id, hostname, kind, is_primary, verification_token, dns_target, ssl_status, verified_at")
    .eq("tenant_id", args.tenantId)
    .eq("hostname", hostname)
    .maybeSingle();

  if (error) throw new Error(error.message || "Failed to load tenant domain.");
  const domain = data as TenantDomainVerificationRow | null;
  if (!domain?.hostname || !domain.tenant_id) {
    throw new Error("Domain not found for this tenant.");
  }
  if (domain.kind !== "custom") {
    return buildVerificationResult({ checks: buildActivePlatformChecks(), domain });
  }

  const verificationToken = readString(domain.verification_token);
  const dnsTarget = normalizeHostname(domain.dns_target);
  if (!verificationToken || !dnsTarget) {
    throw new Error("Custom domain is missing DNS verification instructions.");
  }

  const checks = await inspectCustomDomainDns({
    dnsTarget,
    hostname,
    resolver: args.resolver ?? DEFAULT_DNS_RESOLVER,
    verificationToken,
  });
  if (!checks.ready) return buildVerificationResult({ checks, domain });

  const verifiedAt = args.now ?? new Date().toISOString();
  const { data: updated, error: updateError } = await args.db
    .from("tenant_domains")
    .update({
      ssl_status: "active",
      verified_at: verifiedAt,
    })
    .eq("tenant_id", args.tenantId)
    .eq("hostname", hostname)
    .eq("verification_token", verificationToken)
    .eq("dns_target", dnsTarget)
    .select("tenant_id, hostname, kind, is_primary, verification_token, dns_target, ssl_status, verified_at")
    .maybeSingle();

  if (updateError) throw new Error(updateError.message || "Failed to activate verified custom domain.");
  if (!updated) throw new Error("Custom domain verification changed; retry DNS verification.");
  return buildVerificationResult({ checks, domain: updated as TenantDomainVerificationRow });
}

async function inspectCustomDomainDns(args: {
  dnsTarget: string;
  hostname: string;
  resolver: TenantDomainDnsResolver;
  verificationToken: string;
}) {
  const [hostTxt, delegatedTxt, cname] = await Promise.all([
    safeResolveTxt(args.resolver, args.hostname),
    safeResolveTxt(args.resolver, `_coarray.${args.hostname}`),
    safeResolveCname(args.resolver, args.hostname),
  ]);
  const txtRecords = [...hostTxt, ...delegatedTxt].map((record) => record.join(""));
  const cnameTargets = cname.map(normalizeDnsName).filter(Boolean);
  const tokenPresent = txtRecords.includes(args.verificationToken);
  const targetPresent = cnameTargets.includes(normalizeDnsName(args.dnsTarget));

  return {
    cnameTargets,
    dnsTarget: args.dnsTarget,
    ready: tokenPresent && targetPresent,
    txtRecords,
    verificationToken: args.verificationToken,
    checks: {
      cnameTargetPresent: targetPresent,
      txtTokenPresent: tokenPresent,
    },
  };
}

async function safeResolveTxt(resolver: TenantDomainDnsResolver, hostname: string) {
  try {
    return await resolver.resolveTxt(hostname);
  } catch {
    return [];
  }
}

async function safeResolveCname(resolver: TenantDomainDnsResolver, hostname: string) {
  try {
    return await resolver.resolveCname(hostname);
  } catch {
    return [];
  }
}

function buildVerificationResult(args: {
  checks: ReturnType<typeof buildActivePlatformChecks> | Awaited<ReturnType<typeof inspectCustomDomainDns>>;
  domain: TenantDomainVerificationRow;
}) {
  const kind = args.domain.kind === "custom" ? "custom" : "subdomain";
  const sslStatus = args.domain.ssl_status === "active" || args.domain.ssl_status === "failed" ? args.domain.ssl_status : "pending";
  const verifiedAt = readString(args.domain.verified_at);
  return {
    checks: args.checks,
    domain: {
      dnsTarget: normalizeHostname(args.domain.dns_target),
      hostname: args.domain.hostname ?? "",
      isPrimary: args.domain.is_primary === true,
      kind,
      sslStatus,
      tenantId: args.domain.tenant_id ?? "",
      verificationToken: readString(args.domain.verification_token),
      verifiedAt,
    },
    ready: kind !== "custom" || (sslStatus === "active" && Boolean(verifiedAt)),
  };
}

function buildActivePlatformChecks() {
  return {
    cnameTargets: [],
    dnsTarget: null,
    ready: true,
    txtRecords: [],
    verificationToken: null,
    checks: {
      cnameTargetPresent: true,
      txtTokenPresent: true,
    },
  };
}

function normalizeDnsName(value?: string | null) {
  return normalizeHostname(value?.replace(/\.$/, "") ?? null) ?? "";
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
