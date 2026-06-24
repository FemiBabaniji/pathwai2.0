import path from "node:path";
import fs from "node:fs";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

async function lintImmigrationLibraryImport(args: {
  filePath: string;
  importSource: string;
}) {
  const eslint = new ESLint({ cwd: process.cwd() });
  const [result] = await eslint.lintText(
    `import value from "${args.importSource}";\nexport default value;\n`,
    {
      filePath: path.join(process.cwd(), args.filePath),
    },
  );

  return result;
}

const STRUCTURAL_BOUNDARY_ROOTS = [
  "src/components/portal/immigration",
  "src/lib/immigration",
  "src/app/api/i",
  "src/app/[tenantSlug]/dashboard/smart-intakes",
] as const;

const STRUCTURAL_BOUNDARY_FORBIDDEN_IMPORTS = [
  "@/components/accelerator/",
  "@/lib/accelerator/",
  "@/lib/portal/accelerator-access",
  "@/components/dashboard/accelerator/settings/BfnSettingsUi",
  "@/components/portal/AcceleratorPortalAccessGate",
] as const;

function listSourceFiles(root: string): string[] {
  const absoluteRoot = path.join(process.cwd(), root);
  const entries = fs.readdirSync(absoluteRoot, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const absolutePath = path.join(absoluteRoot, entry.name);
    const relativePath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...listSourceFiles(relativePath));
      continue;
    }
    if (relativePath.endsWith(".ts") || relativePath.endsWith(".tsx")) {
      files.push(relativePath);
    }
  }

  return files;
}

function findForbiddenImports(filePath: string) {
  const source = fs.readFileSync(path.join(process.cwd(), filePath), "utf8");
  return STRUCTURAL_BOUNDARY_FORBIDDEN_IMPORTS.filter((specifier) => source.includes(specifier));
}

describe("immigration library import boundary", () => {
  it("blocks immigration library modules from importing accelerator modules directly", async () => {
    const result = await lintImmigrationLibraryImport({
      filePath: "src/lib/immigration/assistant/example-module.ts",
      importSource: "@/lib/accelerator/assistant/portfolio-assistant",
    });

    expect(result.errorCount).toBeGreaterThan(0);
    expect(result.messages.some((message) => (
      message.ruleId === "no-restricted-imports"
      && message.message.includes("Immigration library modules")
    ))).toBe(true);
  });

  it("keeps temporary immigration bridge modules exempt while the migration is in progress", async () => {
    const result = await lintImmigrationLibraryImport({
      filePath: "src/lib/immigration/founder-document-classification.ts",
      importSource: "@/lib/accelerator/founder-document-classification",
    });

    expect(result.errorCount).toBe(0);
  });

  it("keeps immigration runtime entrypoints free of direct accelerator-owned imports", () => {
    const offenders = STRUCTURAL_BOUNDARY_ROOTS.flatMap((root) => (
      listSourceFiles(root).flatMap((filePath) => {
        const forbiddenImports = findForbiddenImports(filePath);
        return forbiddenImports.map((specifier) => `${filePath} -> ${specifier}`);
      })
    ));

    expect(offenders).toEqual([]);
  });
});
