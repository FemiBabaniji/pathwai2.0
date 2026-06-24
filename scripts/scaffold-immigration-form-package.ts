import fs from "node:fs/promises";
import path from "node:path";
import {
  buildOfficialImmigrationFormPackageScaffold,
  inspectPdfFormAssetBytes,
  renderOfficialImmigrationFormPackageScaffold,
} from "../src/lib/immigration/smart-intakes/pdf-onboarding";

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

function requiredArg(args: readonly string[], flag: string) {
  const value = readArgValue(args, flag);
  if (!value) {
    throw new Error(`Missing required argument ${flag}.`);
  }
  return value;
}

async function main() {
  const argv = process.argv.slice(2);
  if (hasFlag(argv, "--help")) {
    console.log([
      "Usage:",
      "  node --import tsx scripts/scaffold-immigration-form-package.ts \\",
      "    --form-code \"IMM 0008\" \\",
      "    --asset ./tmp/immigration-forms/imm0008.pdf \\",
      "    --source-url https://www.canada.ca/.../imm0008.pdf \\",
      "    --effective-date 2026-05-08 \\",
      "    --version-label ircc-2026-05-08-xfa \\",
      "    --asset-storage-path storage://immigration-form-assets/ircc/imm0008/2026-05-08/imm0008.pdf \\",
      "    --answer-scope selected_person",
    ].join("\n"));
    return;
  }

  const assetPath = requiredArg(argv, "--asset");
  const formCode = requiredArg(argv, "--form-code");
  const sourceUrl = requiredArg(argv, "--source-url");
  const effectiveDate = requiredArg(argv, "--effective-date");
  const versionLabel = requiredArg(argv, "--version-label");
  const assetStoragePath = requiredArg(argv, "--asset-storage-path");
  const answerScopeStrategy = requiredArg(argv, "--answer-scope");

  if (answerScopeStrategy !== "selected_person" && answerScopeStrategy !== "matter_family") {
    throw new Error(`Unsupported --answer-scope value "${answerScopeStrategy}".`);
  }

  const assetBytes = new Uint8Array(await fs.readFile(path.resolve(assetPath)));
  const inspection = await inspectPdfFormAssetBytes(assetBytes);
  const assetFileName = readArgValue(argv, "--asset-file-name") ?? path.basename(assetPath);
  const packageScaffold = await buildOfficialImmigrationFormPackageScaffold({
    officialFormCode: formCode,
    slug: readArgValue(argv, "--slug"),
    title: readArgValue(argv, "--title"),
    versionLabel,
    effectiveDate,
    sourceUrl,
    assetFileName,
    assetStoragePath,
    answerScopeStrategy,
    workflowKind: readArgValue(argv, "--workflow-kind") as
      | "xfa_dataset_pdf"
      | "acroform_pdf"
      | "validated_xfa_pdf"
      | "validated_barcode_pdf"
      | "manual_supporting_artifact"
      | "external_portal_exception"
      | null,
    inspection,
  });

  const outputDir = path.join(process.cwd(), "tmp", "immigration-form-package-scaffolds");
  await fs.mkdir(outputDir, { recursive: true });

  const scaffoldPath = path.join(outputDir, `${packageScaffold.slug}.ts`);
  const inspectionPath = path.join(outputDir, `${packageScaffold.slug}.inspection.json`);

  await fs.writeFile(scaffoldPath, renderOfficialImmigrationFormPackageScaffold(packageScaffold), "utf8");
  await fs.writeFile(inspectionPath, JSON.stringify(inspection, null, 2), "utf8");

  console.log([
    `Scaffolded ${packageScaffold.officialFormCode}.`,
    `Form technology: ${inspection.formTechnology}.`,
    `XFA paths extracted: ${inspection.xfaPaths.length}.`,
    `AcroForm fields detected: ${inspection.acroFieldNames.length}.`,
    `Barcode signal: ${inspection.hasBarcodeSignal ? "yes" : "no"}.`,
    `Scaffold: ${scaffoldPath}`,
    `Inspection: ${inspectionPath}`,
  ].join("\n"));

  if (inspection.warnings.length > 0) {
    console.log("\nWarnings:");
    inspection.warnings.forEach((warning) => console.log(`- ${warning}`));
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
