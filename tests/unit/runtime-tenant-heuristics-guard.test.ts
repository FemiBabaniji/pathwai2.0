import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES } from "@/lib/public-runtime/architecture-doc";

const EXTRA_RUNTIME_FILES = [
  "src/lib/accelerator/ai-highlight.ts",
  "src/lib/accelerator/network-directory/load.ts",
  "src/lib/accelerator/published-snapshot-compat.ts",
  "src/lib/accelerator/update-packet/service.ts",
  "src/app/intake/founder/page.tsx",
  "src/app/founder-intake/page.tsx",
  "src/app/[tenantSlug]/founder-intake/page.tsx",
  "src/lib/accelerator/workspace-page.ts",
  "src/app/[tenantSlug]/dashboard/(accelerator-workspace)/layout.tsx",
  "src/app/[tenantSlug]/dashboard/(accelerator-workspace)/ask/page.tsx",
  "src/app/[tenantSlug]/dashboard/(accelerator-workspace)/questionnaires/page.tsx",
] as const;

const FORBIDDEN_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "tenant slug includes bfn", regex: /tenantSlug\.includes\(\s*["'`]bfn["'`]\s*\)/i },
  { label: "tenant slug includes uoft", regex: /tenantSlug\.includes\(\s*["'`]uoft["'`]\s*\)/i },
  { label: "tenant name includes bfn", regex: /tenantName\.includes\(\s*["'`]bfn["'`]\s*\)/i },
  { label: "tenant name includes black founders network", regex: /tenantName\.includes\(\s*["'`]black founders network["'`]\s*\)/i },
  { label: "hardcoded bfn tenant slug", regex: /["'`]bfn-uoft["'`]/i },
  { label: "legacy bfn tenant fallback id", regex: /legacy-bfn-tenant/i },
  { label: "black founders network branding heuristic", regex: /black founders network/i },
];

describe("runtime tenant heuristics guard", () => {
  it("keeps runtime boundary code free of hardcoded tenant heuristics", () => {
    const files = [...new Set([...PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES, ...EXTRA_RUNTIME_FILES])];
    const matches: string[] = [];

    for (const file of files) {
      const source = fs.readFileSync(path.join(process.cwd(), file), "utf8");

      for (const pattern of FORBIDDEN_PATTERNS) {
        if (pattern.regex.test(source)) {
          matches.push(`${file}: ${pattern.label}`);
        }
      }
    }

    expect(matches).toEqual([]);
  });
});
