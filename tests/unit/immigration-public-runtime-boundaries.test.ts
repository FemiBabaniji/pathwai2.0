import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const IMMIGRATION_PUBLIC_RUNTIME_FILES = [
  "src/lib/public-runtime/immigration/page.tsx",
  "src/lib/public-runtime/immigration/mentors-page.tsx",
  "src/lib/public-runtime/immigration/claim-route.ts",
  "src/lib/public-runtime/immigration/read-route.ts",
  "src/lib/public-runtime/immigration/access-route.ts",
  "src/lib/public-runtime/immigration/assistant-route.ts",
  "src/lib/public-runtime/immigration/booking-route.ts",
  "src/lib/public-runtime/immigration/booking-repository.ts",
  "src/lib/public-runtime/immigration/profile-route.ts",
  "src/lib/public-runtime/immigration/questionnaire-route.ts",
  "src/lib/public-runtime/immigration/request-acknowledgement-route.ts",
  "src/lib/public-runtime/immigration/request-acknowledgement-repository.ts",
  "src/lib/public-runtime/immigration/access.ts",
  "src/lib/public-runtime/immigration/loader.ts",
  "src/lib/immigration/public-api.ts",
] as const;

const IMMIGRATION_COMPONENT_FILES = [
  "src/components/portal/immigration/ImmigrationPortalPageClient.tsx",
  "src/components/portal/immigration/ImmigrationAssignedMentorsPageClient.tsx",
] as const;

const IMMIGRATION_API_ROUTE_FILES = [
  "src/app/api/i/portal/[slug]/claim/route.ts",
  "src/app/api/i/portal/[slug]/booking/route.ts",
  "src/app/api/i/portal/[slug]/discord/link/route.ts",
  "src/app/api/i/portal/[slug]/discord/unlink/route.ts",
  "src/app/api/i/portal/[slug]/founder-network/feedback/route.ts",
  "src/app/api/i/portal/[slug]/founder-network/route.ts",
  "src/app/api/i/portal/[slug]/profile/document-access/route.ts",
  "src/app/api/i/portal/[slug]/profile/document-delete/route.ts",
  "src/app/api/i/portal/[slug]/profile/document-process/route.ts",
  "src/app/api/i/portal/[slug]/profile/document-upload/route.ts",
  "src/app/api/i/portal/[slug]/profile/enrichment/route.ts",
  "src/app/api/i/portal/[slug]/profile/questionnaire/route.ts",
  "src/app/api/i/portal/[slug]/profile/reviews/route.ts",
  "src/app/api/i/portal/[slug]/profile/route.ts",
  "src/app/api/i/portal/[slug]/mentors/route.ts",
  "src/app/api/i/portal/[slug]/requests/acknowledge/route.ts",
  "src/app/api/i/portal/discord/callback/route.ts",
] as const;

describe("immigration public runtime boundaries", () => {
  it("keeps the immigration public-runtime handlers free of accelerator namespace imports", () => {
    for (const file of IMMIGRATION_PUBLIC_RUNTIME_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/portal/accelerator-public-api"), file).toBe(false);
      expect(source.includes("@/lib/portal/accelerator-access"), file).toBe(false);
      expect(source.includes("@/lib/portal/load-published-portal-runtime"), file).toBe(false);
      expect(source.includes("@/components/portal/accelerator"), file).toBe(false);
      expect(source.includes("@/lib/founder/"), file).toBe(false);
      expect(source.includes("public-runtime/shared/founder-"), file).toBe(false);
    }
  });

  it("keeps immigration page clients out of the accelerator component namespace", () => {
    for (const file of IMMIGRATION_COMPONENT_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/components/portal/accelerator"), file).toBe(false);
    }
  });

  it("keeps immigration api routes out of direct accelerator namespace imports", () => {
    for (const file of IMMIGRATION_API_ROUTE_FILES) {
      const source = readFileSync(resolve(process.cwd(), file), "utf8");
      expect(source.includes("@/lib/accelerator"), file).toBe(false);
      expect(source.includes("@/lib/portal/accelerator-access"), file).toBe(false);
      expect(source.includes("@/lib/portal/accelerator-discord-callback"), file).toBe(false);
      expect(source.includes("@/lib/founder/"), file).toBe(false);
    }
  });
});
