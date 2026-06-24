import { assertAuditChainScope } from "@/lib/audit/chain";
import { runAuditArchive } from "@/lib/audit/archival";
import { getLogger, serializeError } from "@/lib/observability/logger";
import { asAdminDb, getDemoAdminClient } from "@/lib/supabase/admin";

function parseFlag(name: string) {
  const prefix = `--${name}=`;
  const match = process.argv.find((argument) => argument.startsWith(prefix));
  return match ? match.slice(prefix.length) : null;
}

function parseNumberFlag(name: string, fallback: number) {
  const value = parseFlag(name);
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseScopes() {
  const raw = parseFlag("scope") ?? parseFlag("scopes");
  if (!raw) return undefined;

  return raw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => assertAuditChainScope(value));
}

async function main() {
  const logger = getLogger({ job: "audit-archive" });
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase admin client is not configured");
  }

  const result = await runAuditArchive(asAdminDb(db), {
    scopes: parseScopes(),
    batchSize: parseNumberFlag("batchSize", 500),
    retentionYears: parseNumberFlag("retentionYears", 7),
  });

  logger.info({ result }, "Audit archive run complete");

  if (result.errors.length > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  getLogger({ job: "audit-archive" }).error({ err: serializeError(error) }, "Audit archive job failed");
  process.exit(1);
});
