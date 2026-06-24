import fs from "node:fs/promises";
import path from "node:path";
import { loadLocalEnvFiles } from "./_load-env";
import {
  applyBfnDirectoryDataQualityCleanup,
  previewBfnDirectoryDataQualityCleanup,
  type BfnDirectoryDataQualityDecision,
} from "@/lib/accelerator/data-quality/bfn-directory-data-quality";

loadLocalEnvFiles();

type CliOptions = {
  apply: boolean;
  tenantSlug: string;
  outPath: string | null;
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
  return {
    apply: readFlag("--apply"),
    tenantSlug: readStringFlag("--tenant-slug") ?? "bfn-uoft",
    outPath: readStringFlag("--out"),
  };
}

async function writeJsonOutput(outPath: string, value: unknown) {
  const absolutePath = path.resolve(process.cwd(), outPath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  console.log(`Wrote JSON output to ${absolutePath}`);
}

function printDecisionSummary(decisions: readonly BfnDirectoryDataQualityDecision[]) {
  const buckets = {
    keep: decisions.filter((decision) => decision.action === "keep"),
    archive: decisions.filter((decision) => decision.action === "archive"),
    skip: decisions.filter((decision) => decision.action === "skip"),
  };

  console.log(
    `Audit summary: ${buckets.keep.length} keep, `
    + `${buckets.archive.length} archive, `
    + `${buckets.skip.length} skip.`,
  );

  for (const action of ["keep", "archive", "skip"] as const) {
    if (buckets[action].length === 0) continue;

    console.log(`\n${action.toUpperCase()}:`);
    for (const decision of buckets[action]) {
      const founder = decision.founderName ?? "Unknown founder";
      const duplicateLabel = decision.canonicalPortalId && decision.canonicalPortalId !== decision.portalId
        ? ` -> ${decision.canonicalPortalId}`
        : "";
      console.log(
        `- ${founder} · ${decision.startupName} `
        + `(${decision.portalSlug}) `
        + `[${decision.reason}${duplicateLabel}]`,
      );
    }
  }
}

async function run() {
  const options = parseCliOptions();

  if (!options.apply) {
    const preview = await previewBfnDirectoryDataQualityCleanup({
      tenantSlug: options.tenantSlug,
    });

    console.log(
      `Dry run complete for ${preview.tenant.slug}: `
      + `${preview.records.length} records inspected.`,
    );
    printDecisionSummary(preview.decisions);

    if (options.outPath) {
      await writeJsonOutput(options.outPath, preview);
    }
    return;
  }

  const result = await applyBfnDirectoryDataQualityCleanup({
    tenantSlug: options.tenantSlug,
  });

  console.log(
    `Cleanup complete for ${result.tenant.slug}: `
    + `${result.archivedPortalIds.length} records archived.`,
  );
  printDecisionSummary(result.decisions);

  if (result.sync) {
    console.log(
      `\nProjection sync complete: `
      + `${result.sync.recordCount} visible records, `
      + `${result.sync.matchEdgeCount} founder match edges.`,
    );
  }

  if (options.outPath) {
    await writeJsonOutput(options.outPath, result);
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
