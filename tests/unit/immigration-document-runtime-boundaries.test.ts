import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const IMMIGRATION_DOCUMENT_RUNTIME_FILES = [
  "src/lib/public-runtime/immigration/documents/access-route.ts",
  "src/lib/public-runtime/immigration/documents/delete-route.ts",
  "src/lib/public-runtime/immigration/documents/process-route.ts",
  "src/lib/public-runtime/immigration/documents/upload-route.ts",
  "src/lib/immigration/document-audit.ts",
  "src/lib/immigration/document-policy.ts",
  "src/lib/immigration/document-security.ts",
  "src/lib/immigration/secure-founder-document-access.ts",
] as const;

describe("immigration document runtime boundaries", () => {
  it("keeps immigration document handlers free of direct accelerator and hospitality namespace imports", () => {
    for (const file of IMMIGRATION_DOCUMENT_RUNTIME_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/hospitality"), file).toBe(false);
      expect(source.includes("@/lib/public-runtime/accelerator"), file).toBe(false);
    }
  });

  it("routes immigration document mutations through the immigration policy and audit layers", () => {
    const routeFiles = [
      "src/lib/public-runtime/immigration/documents/delete-route.ts",
      "src/lib/public-runtime/immigration/documents/process-route.ts",
      "src/lib/public-runtime/immigration/documents/upload-route.ts",
    ] as const;

    for (const file of routeFiles) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/immigration/document-audit"), file).toBe(true);
    }
  });
});
