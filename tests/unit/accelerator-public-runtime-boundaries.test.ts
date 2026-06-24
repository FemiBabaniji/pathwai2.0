import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ACCELERATOR_PUBLIC_RUNTIME_FILES = [
  "src/lib/public-runtime/accelerator/page.tsx",
  "src/lib/public-runtime/accelerator/mentors-page.tsx",
  "src/lib/public-runtime/accelerator/claim-route.ts",
  "src/lib/public-runtime/accelerator/read-route.ts",
  "src/lib/public-runtime/accelerator/access-route.ts",
  "src/lib/public-runtime/accelerator/assistant-route.ts",
  "src/lib/public-runtime/accelerator/founder-profile-route.ts",
  "src/lib/public-runtime/accelerator/questionnaire-route.ts",
  "src/lib/public-runtime/accelerator/access.ts",
  "src/lib/public-runtime/accelerator/loader.ts",
  "src/lib/accelerator/public-api.ts",
  "src/lib/accelerator/public-access.ts",
] as const;

const ACCELERATOR_API_ROUTE_FILES = [
  "src/app/api/t/portal/[slug]/discord/unlink/route.ts",
] as const;

describe("accelerator public runtime boundaries", () => {
  it("keeps accelerator public-runtime handlers free of hospitality, founder, and shared founder imports", () => {
    for (const file of ACCELERATOR_PUBLIC_RUNTIME_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/hospitality"), file).toBe(false);
      expect(source.includes("@/lib/portal/accelerator-public-api"), file).toBe(false);
      expect(source.includes("@/lib/founder/"), file).toBe(false);
      expect(source.includes("public-runtime/shared/founder-"), file).toBe(false);
    }
  });

  it("keeps accelerator api routes out of founder runtime imports", () => {
    for (const file of ACCELERATOR_API_ROUTE_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/founder/"), file).toBe(false);
    }
  });
});
