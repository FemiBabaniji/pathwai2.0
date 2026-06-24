import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const FAMILY_READMES = {
  hospitality: "src/lib/public-runtime/hospitality/README.md",
  accelerator: "src/lib/public-runtime/accelerator/README.md",
  immigration: "src/lib/public-runtime/immigration/README.md",
} as const;

const THIN_ENTRYPOINTS = {
  "src/app/portal/[slug]/page.tsx": 'export { default } from "@/lib/public-runtime/hospitality/page";\n',
  "src/app/t/portal/[slug]/page.tsx": 'export { default } from "@/lib/public-runtime/accelerator/page";\n',
  "src/app/t/portal/[slug]/directory/page.tsx": 'export { default } from "@/lib/public-runtime/accelerator/directory-page";\n',
  "src/app/i/portal/[slug]/page.tsx": 'export { default } from "@/lib/public-runtime/immigration/page";\n',
  "src/app/api/portal/[slug]/route.ts": 'export { GET } from "@/lib/public-runtime/hospitality/read-route";\n',
  "src/app/api/portal/[slug]/access/route.ts": 'export { GET } from "@/lib/public-runtime/hospitality/access-route";\n',
  "src/app/api/portal/[slug]/claim/route.ts": 'export { POST } from "@/lib/public-runtime/hospitality/claim-route";\n',
  "src/app/api/t/portal/[slug]/route.ts": 'export { GET } from "@/lib/public-runtime/accelerator/read-route";\n',
  "src/app/api/t/portal/[slug]/access/route.ts": 'export { GET } from "@/lib/public-runtime/accelerator/access-route";\n',
  "src/app/api/t/portal/[slug]/assistant/route.ts": 'export { POST } from "@/lib/public-runtime/accelerator/assistant-route";\n',
  "src/app/api/t/portal/[slug]/claim/route.ts": 'export { POST } from "@/lib/public-runtime/accelerator/claim-route";\n',
  "src/app/api/i/portal/[slug]/route.ts": 'export { GET } from "@/lib/public-runtime/immigration/read-route";\n',
  "src/app/api/i/portal/[slug]/access/route.ts": 'export { GET } from "@/lib/public-runtime/immigration/access-route";\n',
  "src/app/api/i/portal/[slug]/assistant/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/assistant-route";\n',
  "src/app/api/i/portal/[slug]/booking/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/booking-route";\n',
  "src/app/api/i/portal/[slug]/claim/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/claim-route";\n',
  "src/app/api/t/portal/[slug]/founder-profile/document-access/route.ts": 'export { GET } from "@/lib/public-runtime/accelerator/documents/access-route";\n',
  "src/app/api/t/portal/[slug]/founder-profile/document-delete/route.ts": 'export { POST } from "@/lib/public-runtime/accelerator/documents/delete-route";\n',
  "src/app/api/t/portal/[slug]/founder-profile/document-process/route.ts": 'export { POST } from "@/lib/public-runtime/accelerator/documents/process-route";\n',
  "src/app/api/t/portal/[slug]/founder-profile/document-upload/route.ts": 'export { POST } from "@/lib/public-runtime/accelerator/documents/upload-route";\n',
  "src/app/api/t/portal/[slug]/founder-profile/questionnaire/route.ts": 'export { POST } from "@/lib/public-runtime/accelerator/questionnaire-route";\n',
  "src/app/api/i/portal/[slug]/profile/route.ts": 'export { GET, POST } from "@/lib/public-runtime/immigration/profile-route";\n',
  "src/app/api/i/portal/[slug]/profile/document-access/route.ts": 'export { GET } from "@/lib/public-runtime/immigration/documents/access-route";\n',
  "src/app/api/i/portal/[slug]/profile/document-delete/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/documents/delete-route";\n',
  "src/app/api/i/portal/[slug]/profile/document-process/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/documents/process-route";\n',
  "src/app/api/i/portal/[slug]/profile/document-upload/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/documents/upload-route";\n',
  "src/app/api/i/portal/[slug]/profile/questionnaire/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/questionnaire-route";\n',
  "src/app/api/i/portal/[slug]/requests/acknowledge/route.ts": 'export { POST } from "@/lib/public-runtime/immigration/request-acknowledgement-route";\n',
} as const;

describe("public runtime navigation", () => {
  it("keeps family READMEs and the runtime index aligned to the family-owned code roots", () => {
    const indexPath = path.join(process.cwd(), "docs/architecture/PUBLIC_RUNTIME_INDEX.md");
    const indexDoc = fs.readFileSync(indexPath, "utf8");

    expect(indexDoc).toContain("Use runtime family as the first navigation axis.");

    for (const [family, relativeReadmePath] of Object.entries(FAMILY_READMES)) {
      const readmePath = path.join(process.cwd(), relativeReadmePath);
      const readme = fs.readFileSync(readmePath, "utf8");

      expect(readme).toContain("Canonical routes");
      expect(readme).toContain(`src/lib/public-runtime/${family}/...`);
      expect(indexDoc).toContain(relativeReadmePath);
      expect(indexDoc).toContain(`src/lib/public-runtime/${family}/...`);
    }

    expect(indexDoc).toContain("src/lib/public-runtime/accelerator/documents/");
    expect(indexDoc).toContain("src/lib/public-runtime/immigration/documents/");
  });

  it("keeps the canonical public runtime entrypoints thin", () => {
    for (const [relativePath, expectedSource] of Object.entries(THIN_ENTRYPOINTS)) {
      const actual = fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
      expect(actual).toBe(expectedSource);
    }
  });

  it("keeps live claim handlers free of accelerator snapshot parsing on canonical routes", () => {
    const claimFiles = [
      "src/app/api/portal/[slug]/claim/route.ts",
      "src/app/api/t/portal/[slug]/claim/route.ts",
      "src/app/api/i/portal/[slug]/claim/route.ts",
      "src/lib/public-runtime/hospitality/claim-route.ts",
      "src/lib/public-runtime/accelerator/claim-route.ts",
      "src/lib/public-runtime/immigration/claim-route.ts",
    ];

    for (const relativePath of claimFiles) {
      const actual = fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
      expect(actual.includes("parseAcceleratorPublishedSnapshot("), relativePath).toBe(false);
    }
  });

  it("keeps founder-family public runtime adapters out of shared founder modules", () => {
    const founderFamilyFiles = [
      "src/lib/accelerator/public-api.ts",
      "src/lib/immigration/public-api.ts",
      "src/lib/public-runtime/accelerator/claim-route.ts",
      "src/lib/public-runtime/immigration/claim-route.ts",
      "src/lib/public-runtime/accelerator/founder-profile-route.ts",
      "src/lib/public-runtime/immigration/profile-route.ts",
      "src/lib/public-runtime/immigration/booking-route.ts",
      "src/lib/public-runtime/immigration/request-acknowledgement-route.ts",
      "src/lib/public-runtime/accelerator/questionnaire-route.ts",
      "src/lib/public-runtime/immigration/questionnaire-route.ts",
    ];

    for (const relativePath of founderFamilyFiles) {
      const actual = fs.readFileSync(path.join(process.cwd(), relativePath), "utf8");
      expect(actual.includes("@/lib/founder/"), relativePath).toBe(false);
      expect(actual.includes("public-runtime/shared/founder-"), relativePath).toBe(false);
    }
  });
});
