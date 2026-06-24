import fs from "node:fs/promises";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  buildOfficialImmigrationFormPackageScaffold,
  inspectPdfFormAssetBytes,
  renderOfficialImmigrationFormPackageScaffold,
} from "../src/lib/immigration/smart-intakes/pdf-onboarding";
import {
  IRCC_ONBOARDING_MANIFEST,
  type IrccOnboardingEntry,
} from "../src/lib/immigration/smart-intakes/ircc-onboarding-manifest";
import {
  loadLiveIrccFormsIndex,
  resolvePrimaryPdfLinkForLiveIrccForm,
} from "../src/lib/immigration/smart-intakes/ircc-live-form-sources";

type BatchSummaryEntry =
  | {
      bankFormCode: string;
      mode: "scaffold_pdf";
      status: "scaffolded" | "failed";
      liveIrccFormCode: string;
      liveIrccTitle: string | null;
      pageUrl: string | null;
      pdfUrl: string | null;
      assetPath: string | null;
      scaffoldPath: string | null;
      inspectionPath: string | null;
      message: string | null;
    }
  | {
      bankFormCode: string;
      mode: "manual_supporting" | "exception_only" | "needs_normalization";
      status: "skipped";
      liveIrccFormCode?: string | null;
      normalizedTargetFormCode?: string | null;
      normalizedTargetTitle?: string | null;
      notes: readonly string[];
    };

function readArgValue(args: readonly string[], flag: string) {
  const index = args.indexOf(flag);
  if (index < 0) {
    return null;
  }
  return args[index + 1] ?? null;
}

function hasFlag(args: readonly string[], flag: string) {
  return args.includes(flag);
}

function normalizeFormCodeForFileName(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

async function downloadBytes(url: string) {
  const result = spawnSync("curl", [
    "-L",
    "--silent",
    "--show-error",
    "--max-time",
    "120",
    url,
  ], {
    encoding: "buffer",
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(Buffer.isBuffer(result.stderr) ? result.stderr.toString("utf8") : `curl exited with ${result.status}`);
  }
  return Buffer.from(result.stdout);
}

async function scaffoldLiveEntry(args: {
  entry: Extract<IrccOnboardingEntry, { mode: "scaffold_pdf" }>;
  outputDir: string;
  assetDir: string;
  liveIndex: Awaited<ReturnType<typeof loadLiveIrccFormsIndex>>;
}) : Promise<BatchSummaryEntry> {
  const preferredCode = args.entry.liveIrccFormCode ?? args.entry.bankFormCode;
  const exact = args.liveIndex.find((entry) => entry.formCode === preferredCode.toUpperCase());
  const livePage = exact ?? args.liveIndex.find((entry) => (
    entry.formCode.replace(/[^A-Z0-9]+/g, "") === preferredCode.toUpperCase().replace(/[^A-Z0-9]+/g, "")
  ));

  if (!livePage) {
    return {
      bankFormCode: args.entry.bankFormCode,
      mode: "scaffold_pdf",
      status: "failed",
      liveIrccFormCode: preferredCode,
      liveIrccTitle: null,
      pageUrl: null,
      pdfUrl: null,
      assetPath: null,
      scaffoldPath: null,
      inspectionPath: null,
      message: "The live IRCC forms index did not include this form code.",
    };
  }

  try {
    const pdfLink = await resolvePrimaryPdfLinkForLiveIrccForm({
      formPageUrl: livePage.pageUrl,
      preferredFormCode: livePage.formCode,
    });
    if (!pdfLink) {
      throw new Error("The live IRCC form page did not expose a direct PDF link.");
    }

    const pdfBytes = await downloadBytes(pdfLink.href);
    const inspection = await inspectPdfFormAssetBytes(pdfBytes);

    const fileStem = normalizeFormCodeForFileName(args.entry.bankFormCode);
    const pdfFileName = path.basename(new URL(pdfLink.href).pathname) || `${fileStem}.pdf`;
    const assetPath = path.join(args.assetDir, pdfFileName);
    await fs.writeFile(assetPath, pdfBytes);

    const dateStamp = livePage.dateModified
      ?? new Date().toISOString().slice(0, 10);
    const packageScaffold = await buildOfficialImmigrationFormPackageScaffold({
      officialFormCode: livePage.formCode,
      title: livePage.title,
      versionLabel: `ircc-${dateStamp}${inspection.formTechnology === "xfa" || inspection.formTechnology === "xfa_and_acroform" ? "-xfa" : ""}`,
      effectiveDate: dateStamp.length === 7 ? `${dateStamp}-01` : dateStamp,
      sourceUrl: pdfLink.href,
      assetFileName: pdfFileName,
      assetStoragePath: `storage://immigration-form-assets/ircc/${fileStem}/${dateStamp}/${pdfFileName}`,
      answerScopeStrategy: args.entry.answerScopeStrategy,
      workflowKind: args.entry.workflowKind ?? undefined,
      capabilityNotes: args.entry.notes ?? [],
      inspection,
    });

    const scaffoldPath = path.join(args.outputDir, `${packageScaffold.slug}.ts`);
    const inspectionPath = path.join(args.outputDir, `${packageScaffold.slug}.inspection.json`);
    await fs.writeFile(scaffoldPath, renderOfficialImmigrationFormPackageScaffold(packageScaffold), "utf8");
    await fs.writeFile(inspectionPath, JSON.stringify(inspection, null, 2), "utf8");

    return {
      bankFormCode: args.entry.bankFormCode,
      mode: "scaffold_pdf",
      status: "scaffolded",
      liveIrccFormCode: livePage.formCode,
      liveIrccTitle: livePage.title,
      pageUrl: livePage.pageUrl,
      pdfUrl: pdfLink.href,
      assetPath,
      scaffoldPath,
      inspectionPath,
      message: null,
    };
  } catch (error) {
    return {
      bankFormCode: args.entry.bankFormCode,
      mode: "scaffold_pdf",
      status: "failed",
      liveIrccFormCode: livePage.formCode,
      liveIrccTitle: livePage.title,
      pageUrl: livePage.pageUrl,
      pdfUrl: null,
      assetPath: null,
      scaffoldPath: null,
      inspectionPath: null,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

async function main() {
  const argv = process.argv.slice(2);
  if (hasFlag(argv, "--help")) {
    console.log([
      "Usage:",
      "  node --import tsx scripts/batch-scaffold-ircc-form-packages.ts",
      "",
      "Options:",
      "  --only FORM_CODE   Limit the run to a single bank form code.",
    ].join("\n"));
    return;
  }

  const onlyFormCode = readArgValue(argv, "--only")?.toUpperCase() ?? null;
  const outputDir = path.join(process.cwd(), "tmp", "immigration-form-package-scaffolds");
  const assetDir = path.join(process.cwd(), "tmp", "immigration-forms");
  await fs.mkdir(outputDir, { recursive: true });
  await fs.mkdir(assetDir, { recursive: true });

  const entries = IRCC_ONBOARDING_MANIFEST.filter((entry) => (
    !onlyFormCode || entry.bankFormCode.toUpperCase() === onlyFormCode
  ));
  const liveIndex = await loadLiveIrccFormsIndex();

  const results: BatchSummaryEntry[] = [];
  for (const entry of entries) {
    if (entry.mode === "scaffold_pdf") {
      results.push(await scaffoldLiveEntry({
        entry,
        outputDir,
        assetDir,
        liveIndex,
      }));
      continue;
    }

    results.push({
      bankFormCode: entry.bankFormCode,
      mode: entry.mode,
      status: "skipped",
      normalizedTargetFormCode: entry.mode === "needs_normalization" ? entry.normalizedTargetFormCode ?? null : undefined,
      normalizedTargetTitle: entry.mode === "needs_normalization" ? entry.normalizedTargetTitle ?? null : undefined,
      notes: entry.notes,
    });
  }

  const summaryPath = path.join(outputDir, "batch-summary.json");
  await fs.writeFile(summaryPath, JSON.stringify({
    generatedAt: new Date().toISOString(),
    totalEntries: results.length,
    scaffoldedCount: results.filter((entry) => entry.mode === "scaffold_pdf" && entry.status === "scaffolded").length,
    failedCount: results.filter((entry) => entry.mode === "scaffold_pdf" && entry.status === "failed").length,
    skippedCount: results.filter((entry) => entry.status === "skipped").length,
    results,
  }, null, 2), "utf8");

  console.log([
    `Processed ${results.length} IRCC onboarding entries.`,
    `Scaffolded: ${results.filter((entry) => entry.mode === "scaffold_pdf" && entry.status === "scaffolded").length}`,
    `Failed: ${results.filter((entry) => entry.mode === "scaffold_pdf" && entry.status === "failed").length}`,
    `Skipped: ${results.filter((entry) => entry.status === "skipped").length}`,
    `Summary: ${summaryPath}`,
  ].join("\n"));
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
