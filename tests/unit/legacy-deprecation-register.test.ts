import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  LEGACY_DEPRECATION_REGISTER,
  LEGACY_DEPRECATION_REGISTER_MAP,
} from "@/lib/portal/legacy-deprecation-register";
import { renderLegacyDeprecationRegisterMarkdown } from "@/lib/portal/legacy-deprecation-markdown";

describe("legacy deprecation register", () => {
  it("stays empty once runtime cleanup is complete", () => {
    expect(LEGACY_DEPRECATION_REGISTER).toEqual([]);
    expect(LEGACY_DEPRECATION_REGISTER_MAP).toEqual({});
  });

  it("keeps the human-facing deprecation doc synced to the registry", () => {
    const docPath = path.join(process.cwd(), "docs/architecture/LEGACY_DEPRECATION_REGISTER.md");
    const actual = fs.readFileSync(docPath, "utf8");

    expect(actual).toBe(renderLegacyDeprecationRegisterMarkdown());
  });

  it("renders an explicit zero-seam message", () => {
    const markdown = renderLegacyDeprecationRegisterMarkdown();
    expect(markdown).toContain("No active legacy seams remain.");
  });
});
