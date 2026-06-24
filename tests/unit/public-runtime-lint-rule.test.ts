import path from "node:path";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

async function lintRuntimeImport(args: {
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

describe("public runtime lint rules", () => {
  it("blocks hospitality surfaces from importing founder-family runtime code", async () => {
    const result = await lintRuntimeImport({
      filePath: "src/app/portal/example-hospitality-page.tsx",
      importSource: "@/lib/public-runtime/accelerator/page",
    });

    expect(result.errorCount).toBeGreaterThan(0);
    expect(result.messages.some((message) => (
      message.ruleId === "no-restricted-imports"
      && message.message.includes("Hospitality public surfaces")
    ))).toBe(true);
  });

  it("blocks accelerator surfaces from importing immigration runtime code", async () => {
    const result = await lintRuntimeImport({
      filePath: "src/app/t/portal/example-accelerator-page.tsx",
      importSource: "@/lib/public-runtime/immigration/page",
    });

    expect(result.errorCount).toBeGreaterThan(0);
    expect(result.messages.some((message) => (
      message.ruleId === "no-restricted-imports"
      && message.message.includes("Accelerator public surfaces")
    ))).toBe(true);
  });

  it("blocks immigration surfaces from importing accelerator runtime code", async () => {
    const result = await lintRuntimeImport({
      filePath: "src/app/i/portal/example-immigration-page.tsx",
      importSource: "@/lib/public-runtime/accelerator/page",
    });

    expect(result.errorCount).toBeGreaterThan(0);
    expect(result.messages.some((message) => (
      message.ruleId === "no-restricted-imports"
      && message.message.includes("Immigration public surfaces")
    ))).toBe(true);
  });

  it("blocks hospitality surfaces from importing founder shared UI", async () => {
    const result = await lintRuntimeImport({
      filePath: "src/lib/public-runtime/hospitality/example-ui.tsx",
      importSource: "@/components/portal/founder/FounderPortalPageClient",
    });

    expect(result.errorCount).toBeGreaterThan(0);
    expect(result.messages.some((message) => (
      message.ruleId === "no-restricted-imports"
      && message.message.includes("Hospitality public surfaces")
    ))).toBe(true);
  });
});
