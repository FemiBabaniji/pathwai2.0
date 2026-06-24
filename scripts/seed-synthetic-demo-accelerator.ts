import fs from "node:fs/promises";
import path from "node:path";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  applySyntheticDemoAcceleratorSeed,
  buildSyntheticDemoAcceleratorSeed,
  hashSyntheticDemoSeed,
  SYNTHETIC_DEMO_ACCELERATOR_FOUNDER_COUNT,
} from "@/lib/accelerator/demo/synthetic-demo-accelerator";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

function readFlag(flag: string) {
  return process.argv.includes(flag);
}

function readStringFlag(flag: string) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return null;
  const value = process.argv[index + 1];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

async function writeJsonOutput(outPath: string, value: unknown) {
  const absolutePath = path.resolve(process.cwd(), outPath);
  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  console.log(`Wrote JSON output to ${absolutePath}`);
}

async function run() {
  const apply = readFlag("--apply");
  const outPath = readStringFlag("--out");
  const count = Number(readStringFlag("--count") ?? SYNTHETIC_DEMO_ACCELERATOR_FOUNDER_COUNT);
  const generatedAt = readStringFlag("--generated-at") ?? undefined;

  if (!Number.isInteger(count)) {
    throw new Error("--count must be an integer.");
  }

  if (!apply) {
    const seed = buildSyntheticDemoAcceleratorSeed({ count, generatedAt });
    const preview = {
      tenant: seed.tenant,
      seedDescriptor: seed.seedDescriptor,
      counts: {
        founders: seed.founders.length,
        managedObjects: seed.managedObjects.length,
        contextPackets: seed.contextPackets.length,
        toolConnections: seed.toolConnections.length,
        capabilityGrants: seed.capabilityGrants.length,
      },
      seedHash: hashSyntheticDemoSeed(seed),
    };
    console.log(
      `Dry run complete: ${preview.counts.founders} synthetic founders, `
      + `${preview.counts.managedObjects} managed objects, `
      + `${preview.counts.contextPackets} context packets.`,
    );
    if (outPath) await writeJsonOutput(outPath, preview);
    return;
  }

  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role not configured.");
  }

  const result = await applySyntheticDemoAcceleratorSeed({
    db,
    count,
    generatedAt,
  });

  console.log(
    `Seed complete for ${result.seed.seedDescriptor.tenant_id}: `
    + `${result.counts.founders} founders, `
    + `${result.counts.managedObjects} managed objects, `
    + `${result.counts.contextPackets} context packets.`,
  );
  if (outPath) {
    await writeJsonOutput(outPath, {
      tenant: result.seed.tenant,
      seedDescriptor: result.seed.seedDescriptor,
      counts: result.counts,
      seedHash: hashSyntheticDemoSeed(result.seed),
    });
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
