import { createClient } from "@supabase/supabase-js";
import { hydrateHospitalityRoom } from "@/lib/hospitality/automation-room";
import { loadHospitalityTemplateForTenant } from "@/lib/hospitality/repositories/template-repository";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

type Persona = "corporate" | "owner" | "investor";

type ParsedArgs = {
  tenantSlug: string | null;
  engagementId: string | null;
  persona: Persona | null;
  latest: boolean;
  all: boolean;
  dryRun: boolean;
};

type EngagementRow = {
  id: string;
  tenant_id: string | null;
  owner_id: string | null;
  name: string | null;
  phase: string | null;
  updated_at: string | null;
  persona: string | null;
  source: string | null;
  share_token: string | null;
  share_token_expires_at: string | null;
  share_token_revoked_at: string | null;
  portal_state: unknown;
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: ParsedArgs = {
    tenantSlug: null,
    engagementId: null,
    persona: null,
    latest: false,
    all: false,
    dryRun: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    const next = argv[index + 1];

    if (current === "--tenant" && next) {
      result.tenantSlug = next.trim();
      index += 1;
      continue;
    }

    if (current === "--engagement" && next) {
      result.engagementId = next.trim();
      index += 1;
      continue;
    }

    if (current === "--persona" && next) {
      const value = next.trim();
      if (value === "corporate" || value === "owner" || value === "investor") {
        result.persona = value;
      } else {
        throw new Error("--persona must be one of: corporate, owner, investor");
      }
      index += 1;
      continue;
    }

    if (current === "--latest") {
      result.latest = true;
      continue;
    }

    if (current === "--all") {
      result.all = true;
      continue;
    }

    if (current === "--dry-run") {
      result.dryRun = true;
    }
  }

  if (!result.engagementId && !result.tenantSlug) {
    throw new Error("Usage: tsx scripts/rehydrate-hospitality-room.ts --tenant <slug> [--persona corporate|owner|investor] [--latest|--all] [--dry-run]\n   or: tsx scripts/rehydrate-hospitality-room.ts --engagement <id> [--dry-run]");
  }

  if (!result.engagementId && !result.all) {
    result.latest = true;
  }

  return result;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function derivePersona(row: Pick<EngagementRow, "persona" | "source" | "portal_state">): Persona | null {
  if (row.persona === "corporate" || row.persona === "owner" || row.persona === "investor") {
    return row.persona;
  }

  const portalState = asRecord(row.portal_state);
  const hospitalityTemplate = asRecord(portalState?.hospitalityTemplate);
  const templateSlug = readString(hospitalityTemplate?.slug);
  if (templateSlug === "corporate" || templateSlug === "owner" || templateSlug === "investor") {
    return templateSlug;
  }

  if (row.source?.includes("corporate")) return "corporate";
  if (row.source?.includes("owner")) return "owner";
  if (row.source?.includes("investor")) return "investor";
  return null;
}

function extractTemplateRef(row: Pick<EngagementRow, "portal_state" | "persona" | "source">) {
  const portalState = asRecord(row.portal_state);
  const hospitalityTemplate = asRecord(portalState?.hospitalityTemplate);
  const explicitRef = readString(hospitalityTemplate?.ref);
  if (explicitRef) return explicitRef;

  const persona = derivePersona(row);
  return persona ? `hospitality-${persona}-v1` : null;
}

function extractSeedData(row: Pick<EngagementRow, "portal_state">) {
  const portalState = asRecord(row.portal_state);
  const hospitalityTemplate = asRecord(portalState?.hospitalityTemplate);
  const intakeContext = asRecord(hospitalityTemplate?.intakeContext);
  return (
    asRecord(hospitalityTemplate?.rawSeedData)
    ?? asRecord(intakeContext?.rawSeedData)
    ?? asRecord(hospitalityTemplate?.seedData)
    ?? asRecord(intakeContext?.seedData)
    ?? {}
  );
}

function extractPublishedBy(row: Pick<EngagementRow, "portal_state">) {
  const portalState = asRecord(row.portal_state);
  return asRecord(portalState?.publishedBy);
}

function extractOwnerName(row: Pick<EngagementRow, "portal_state">) {
  const portalState = asRecord(row.portal_state);
  const presentation = asRecord(portalState?.revenueRoomPresentation);
  const stageOverrides = asRecord(presentation?.stageOverrides);
  for (const stageId of ["discovery", "recommendation", "decision", "delivery"]) {
    const stageOverride = asRecord(stageOverrides?.[stageId]);
    const owner = readString(stageOverride?.owner);
    if (owner) return owner;
  }

  const publishedBy = extractPublishedBy(row);
  return readString(publishedBy?.name) ?? "Hospitality Team";
}

async function resolveTenantId(
  db: ReturnType<typeof createClient>,
  args: ParsedArgs,
  engagementRow?: Pick<EngagementRow, "tenant_id"> | null,
) {
  if (engagementRow?.tenant_id) return engagementRow.tenant_id;
  if (!args.tenantSlug) {
    throw new Error("Tenant slug is required when the engagement row does not include tenant_id");
  }

  const { data: tenant, error } = await db
    .from("tenants")
    .select("id")
    .eq("slug", args.tenantSlug)
    .maybeSingle();

  if (error || !tenant?.id) {
    throw new Error(error?.message || `Tenant '${args.tenantSlug}' not found`);
  }

  return tenant.id as string;
}

async function loadTargetEngagements(db: ReturnType<typeof createClient>, args: ParsedArgs) {
  const engagementSelect = [
    "id",
    "tenant_id",
    "owner_id",
    "name",
    "phase",
    "updated_at",
    "persona",
    "source",
    "share_token",
    "share_token_expires_at",
    "share_token_revoked_at",
    "portal_state",
  ].join(", ");

  if (args.engagementId) {
    const { data, error } = await db
      .from("engagements")
      .select(engagementSelect)
      .eq("id", args.engagementId)
      .maybeSingle();

    if (error || !data) {
      throw new Error(error?.message || `Engagement '${args.engagementId}' not found`);
    }

    return [data as EngagementRow];
  }

  const tenantId = await resolveTenantId(db, args, null);
  const { data, error } = await db
    .from("engagements")
    .select(engagementSelect)
    .eq("tenant_id", tenantId)
    .order("updated_at", { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message || "Failed to load engagements");
  }

  const rows = ((data ?? []) as EngagementRow[]).filter((row) => {
    const persona = derivePersona(row);
    if (!persona) return false;
    if (args.persona && persona !== args.persona) return false;
    return Boolean(extractTemplateRef(row));
  });

  if (rows.length === 0) {
    throw new Error(`No Hospitality engagements found for tenant '${args.tenantSlug}'${args.persona ? ` and persona '${args.persona}'` : ""}`);
  }

  return args.all ? rows : [rows[0]];
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = createClient(supabaseUrl!, serviceRoleKey!);
  const engagements = await loadTargetEngagements(db, args);
  const summaries: Array<Record<string, unknown>> = [];

  for (const engagement of engagements) {
    const tenantId = await resolveTenantId(db, args, engagement);
    const templateRef = extractTemplateRef(engagement);
    const persona = derivePersona(engagement);

    if (!templateRef) {
      throw new Error(`Engagement '${engagement.id}' does not contain a Hospitality template ref`);
    }

    if (!persona) {
      throw new Error(`Engagement '${engagement.id}' is not recognized as a Hospitality room`);
    }

    const template = await loadHospitalityTemplateForTenant(db, tenantId, templateRef);
    if (!template) {
      throw new Error(`Hospitality template '${templateRef}' could not be loaded`);
    }

    const seedData = extractSeedData(engagement);
    const publishedBy = extractPublishedBy(engagement);
    const actorId = readString(publishedBy?.id) ?? readString(engagement.owner_id);
    if (!actorId) {
      throw new Error(`Engagement '${engagement.id}' does not have an actor id available for hydration`);
    }

    const ownerName = extractOwnerName(engagement);
    const actorEmail = readString(publishedBy?.email);
    const summary: Record<string, unknown> = {
      engagementId: engagement.id,
      name: engagement.name,
      persona,
      updatedAt: engagement.updated_at,
      templateRef,
      ownerName,
      preservedShareToken: Boolean(engagement.share_token),
      seedKeys: Object.keys(seedData).sort(),
    };

    if (args.dryRun) {
      summaries.push(summary);
      continue;
    }

    const result = await hydrateHospitalityRoom({
      db,
      tenantId,
      engagementId: engagement.id,
      template,
      roomName: engagement.name ?? `${persona} workspace`,
      currentPhase: engagement.phase,
      actorId,
      actorEmail,
      ownerName,
      seedData,
      accessState: {
        shareToken: engagement.share_token,
        shareTokenExpiresAt: engagement.share_token_expires_at,
        shareTokenRevokedAt: engagement.share_token_revoked_at,
      },
    });

    const revenueRoom = asRecord(result.portalState.revenueRoom);
    const currentStage = readString(revenueRoom?.currentStage) ?? "discovery";
    const stageConfigs = asRecord(revenueRoom?.stageConfigs);
    const currentStageConfig = asRecord(stageConfigs?.[currentStage]);
    const widgetCount = Array.isArray(currentStageConfig?.widgets) ? currentStageConfig.widgets.length : 0;

    summaries.push({
      ...summary,
      ok: true,
      currentStage,
      widgetCount,
      shareTokenPreserved: result.shareToken === engagement.share_token,
    });
  }

  console.log(JSON.stringify(summaries, null, 2));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
