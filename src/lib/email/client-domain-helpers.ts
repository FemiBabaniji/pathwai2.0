import type { DomainRecords, Tag } from "resend";
import type { EmailSuppressionDb } from "./suppression";

export type TenantSendingDomainSummary = {
  id: string;
  domain: string;
  providerDomainId: string | null;
  status: string;
  region: string | null;
  isDefault: boolean;
  dmarcRecord: string | null;
  spfStatus: string | null;
  dkimStatus: string | null;
  lastError: string | null;
  lastSyncedAt: string | null;
  verifiedAt: string | null;
  dnsRecords: Array<Record<string, unknown>>;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type DomainDb = EmailSuppressionDb & { from: (table: string) => any };

export function mapDomain(row: Record<string, unknown>): TenantSendingDomainSummary {
  return {
    id: String(row.id),
    domain: String(row.domain),
    providerDomainId: typeof row.provider_domain_id === "string" ? row.provider_domain_id : null,
    status: typeof row.status === "string" ? row.status : "pending",
    region: typeof row.region === "string" ? row.region : null,
    isDefault: row.is_default === true,
    dmarcRecord: typeof row.dmarc_record === "string" ? row.dmarc_record : null,
    spfStatus: typeof row.spf_status === "string" ? row.spf_status : null,
    dkimStatus: typeof row.dkim_status === "string" ? row.dkim_status : null,
    lastError: typeof row.last_error === "string" ? row.last_error : null,
    lastSyncedAt: typeof row.last_synced_at === "string" ? row.last_synced_at : null,
    verifiedAt: typeof row.verified_at === "string" ? row.verified_at : null,
    dnsRecords: Array.isArray(row.dns_records)
      ? row.dns_records.filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object" && !Array.isArray(entry))
      : [],
    metadata: row.metadata && typeof row.metadata === "object" && !Array.isArray(row.metadata)
      ? row.metadata as Record<string, unknown>
      : {},
    createdAt: String(row.created_at ?? new Date(0).toISOString()),
    updatedAt: String(row.updated_at ?? new Date(0).toISOString()),
  };
}

export function buildDmarcRecord(domain: string) {
  return `v=DMARC1; p=quarantine; adkim=s; aspf=s; rua=mailto:dmarc@${domain}`;
}

export function deriveRecordStatus(records: DomainRecords[], recordType: "SPF" | "DKIM") {
  const filtered = records.filter((record) => record.record === recordType);
  if (filtered.length === 0) return null;
  return filtered.every((record) => record.status === "verified")
    ? "verified"
    : filtered.some((record) => record.status === "failed")
      ? "failed"
      : "pending";
}

function parseFrom(value?: string | null) {
  const trimmed = value?.trim();
  if (!trimmed) return { label: null, localPart: "noreply" };
  const match = trimmed.match(/^(.*)<([^>]+)>$/);
  if (!match) return { label: null, localPart: (trimmed.split("@")[0] || "noreply").toLowerCase() };
  const email = match[2]?.trim().toLowerCase() || "noreply";
  return {
    label: match[1]?.trim().replace(/^"|"$/g, "") || null,
    localPart: email.split("@")[0] || "noreply",
  };
}

export function buildFromAddress(args: { fallbackFrom?: string; fromName?: string | null; domain?: string | null }) {
  if (!args.domain) {
    return args.fallbackFrom || "CoArray <noreply@artefact.so>";
  }
  const parsed = parseFrom(args.fallbackFrom);
  return `${args.fromName?.trim() || parsed.label || "CoArray"} <${parsed.localPart}@${args.domain}>`;
}

export function buildTags(args: { tenantId?: string | null; tags?: Tag[] }) {
  const values = new Map<string, string>();
  if (args.tenantId) values.set("tenant_id", args.tenantId);
  for (const tag of args.tags ?? []) {
    if (tag?.name && typeof tag.value === "string") values.set(tag.name, tag.value);
  }
  return Array.from(values.entries()).map(([name, value]) => ({ name, value }));
}

export async function clearDefaultDomain(db: DomainDb, tenantId: string, keepId?: string | null) {
  const { data, error } = await db.from("email_sending_domains").select("*").eq("tenant_id", tenantId).eq("is_default", true);
  if (error) throw new Error(error.message || "Failed to inspect default sending domains");
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    if (keepId && row.id === keepId) continue;
    await db.from("email_sending_domains").update({ is_default: false }).eq("id", row.id);
  }
}
