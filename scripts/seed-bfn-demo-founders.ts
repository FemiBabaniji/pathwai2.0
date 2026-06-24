import fs from "node:fs/promises";
import path from "node:path";
import { loadLocalEnvFiles } from "./_load-env";
import {
  applyBfnDemoFounderSeed,
  BfnDemoFounderSeedApplyError,
  BfnDemoFounderSeedConflictError,
  cleanupBfnDemoFounderSeed,
  previewBfnDemoFounderSeed,
  type BfnDemoFounderSeedProgressEvent,
} from "@/lib/accelerator/demo/bfn-demo-founder-seeder";

loadLocalEnvFiles();

type CliOptions = {
  apply: boolean;
  cleanup: boolean;
  outPath: string | null;
  tenantSlug: string;
  currentHost: string | null;
  rankQuery: string | null;
};

function readFlag(flag: string) {
  return process.argv.includes(flag);
}

function readStringFlag(flag: string) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  const value = process.argv[index + 1];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function parseCliOptions(): CliOptions {
  const apply = readFlag("--apply");
  const cleanup = readFlag("--cleanup");

  if (apply && cleanup) {
    throw new Error("Choose either --apply or --cleanup, not both.");
  }

  return {
    apply,
    cleanup,
    outPath: readStringFlag("--out"),
    tenantSlug: readStringFlag("--tenant-slug") ?? "bfn-uoft",
    currentHost: readStringFlag("--current-host"),
    rankQuery: readStringFlag("--rank-query"),
  };
}

async function writeJsonOutput(outPath: string, value: unknown) {
  const absolutePath = path.resolve(process.cwd(), outPath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  console.log(`Wrote JSON output to ${absolutePath}`);
}

function logProgress(event: BfnDemoFounderSeedProgressEvent) {
  const prefix = `[${event.index}/${event.total}]`;
  if (event.type === "success") {
    console.log(`${prefix} seeded ${event.record.founderName} · ${event.record.startupName} -> ${event.result.portalUrl}`);
    return;
  }

  console.error(`${prefix} failed ${event.record.founderName} · ${event.record.startupName}: ${event.error.message}`);
}

function printReadinessSummary(readiness: Array<{
  rank: number;
  founderName: string;
  startupName: string;
  readinessScore: number | null;
  readinessLabel: string | null;
}>) {
  console.log("\nReadiness ranking:");
  for (const entry of readiness.slice(0, 10)) {
    const score = typeof entry.readinessScore === "number" ? `${entry.readinessScore}%` : "n/a";
    console.log(`${entry.rank}. ${entry.founderName} · ${entry.startupName} · ${score} · ${entry.readinessLabel ?? "Unlabeled"}`);
  }
}

function printQuerySummary(args: {
  rankQuery: string;
  matches: Array<{
    rank: number;
    founderName: string;
    startupName: string;
    score: number;
    relationshipSummary: string | null;
  }>;
}) {
  console.log(`\nQuery ranking for "${args.rankQuery}":`);
  for (const entry of args.matches.slice(0, 10)) {
    console.log(`${entry.rank}. ${entry.founderName} · ${entry.startupName} · score ${entry.score}`);
    if (entry.relationshipSummary) {
      console.log(`   ${entry.relationshipSummary}`);
    }
  }
}

function printPeerMatchSummary(peerMatches: Array<{
  founderName: string;
  startupName: string;
  matches: Array<{
    rank: number;
    founderName: string;
    startupName: string;
    score: number;
  }>;
}>) {
  console.log("\nPeer match samples:");
  for (const founder of peerMatches.slice(0, 5)) {
    const summary = founder.matches
      .map((match) => `${match.rank}) ${match.founderName} · ${match.startupName} (${match.score})`)
      .join(" | ");
    console.log(`${founder.founderName} · ${founder.startupName} -> ${summary || "no strong matches yet"}`);
  }
}

async function run() {
  const options = parseCliOptions();

  if (options.cleanup) {
    const result = await cleanupBfnDemoFounderSeed({
      tenantSlug: options.tenantSlug,
    });

    console.log(
      `Cleanup complete for ${result.tenant.slug}: `
      + `${result.engagementCount} demo engagements removed, `
      + `${result.deletedClientCount} orphaned clients removed.`,
    );

    if (result.batchIds.length > 0) {
      console.log(`Recovered batch ids: ${result.batchIds.join(", ")}`);
    }

    if (options.outPath) {
      await writeJsonOutput(options.outPath, result);
    }
    return;
  }

  if (!options.apply) {
    const preview = await previewBfnDemoFounderSeed({
      tenantSlug: options.tenantSlug,
    });

    console.log(
      `Dry run complete for ${preview.tenant.slug}: `
      + `${preview.records.length} founders prepared and `
      + `${preview.validation.filter((entry) => entry.isValid).length} passed validation.`,
    );
    console.log("Preview cohort:");
    for (const entry of preview.records.slice(0, 8)) {
      console.log(`- ${entry.founderName} · ${entry.startupName}`);
    }

    if (options.outPath) {
      await writeJsonOutput(options.outPath, preview);
    }
    return;
  }

  try {
    const result = await applyBfnDemoFounderSeed({
      tenantSlug: options.tenantSlug,
      currentHost: options.currentHost,
      rankQuery: options.rankQuery,
      onProgress: logProgress,
    });

    console.log(
      `\nSeed complete for ${result.tenant.slug}: `
      + `${result.created.length} founders created in batch ${result.batchId}.`,
    );

    if (result.ranking) {
      printReadinessSummary(result.ranking.readiness);
      printQuerySummary({
        rankQuery: result.ranking.rankQuery,
        matches: result.ranking.queryMatches,
      });
      printPeerMatchSummary(result.ranking.peerMatches);
    } else if (result.rankingError) {
      console.warn(`Ranking step could not complete: ${result.rankingError}`);
    }

    if (options.outPath) {
      await writeJsonOutput(options.outPath, result);
    }
  } catch (error) {
    if (error instanceof BfnDemoFounderSeedConflictError) {
      console.error(error.message);
      for (const engagement of error.existing) {
        console.error(`- ${engagement.name ?? engagement.slug ?? engagement.id}`);
      }
      process.exitCode = 1;
      return;
    }

    if (error instanceof BfnDemoFounderSeedApplyError) {
      console.error(error.message);
      console.error(`Created before failure: ${error.created.length}`);
      console.error(
        `First failure: ${error.failure.founderName} · ${error.failure.startupName} `
        + `(${error.failure.message})`,
      );
      process.exitCode = 1;
      return;
    }

    throw error;
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
