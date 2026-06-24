import { describe, expect, it } from "vitest";
import {
  extractPdfLinksFromIrccFormPage,
  parseLiveIrccFormsIndex,
} from "@/lib/immigration/smart-intakes/ircc-live-form-sources";
import { IRCC_ONBOARDING_MANIFEST } from "@/lib/immigration/smart-intakes/ircc-onboarding-manifest";

describe("IRCC live form source helpers", () => {
  it("parses live IRCC form table rows into code/title/page entries", () => {
    const entries = parseLiveIrccFormsIndex({
      baseUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides.html",
      html: `
        <table>
          <tr>
            <td class="col-md-2">IMM 5406</td>
            <td class="col-md-8">
              <a href="/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm5406.html">Additional Family Information Form – Permanent Residence</a>
            </td>
            <td class="col-md-2">2025-04</td>
          </tr>
          <tr>
            <td class="col-md-2">CIT 0002</td>
            <td class="col-md-8">
              <a href="/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0002.html">Application for Canadian Citizenship – Adults</a>
            </td>
            <td class="col-md-2">2026-02</td>
          </tr>
        </table>
      `,
    });

    expect(entries).toEqual([
      {
        formCode: "IMM 5406",
        title: "Additional Family Information Form – Permanent Residence",
        pageUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm5406.html",
        dateModified: "2025-04",
      },
      {
        formCode: "CIT 0002",
        title: "Application for Canadian Citizenship – Adults",
        pageUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/cit0002.html",
        dateModified: "2026-02",
      },
    ]);
  });

  it("extracts direct PDF links from a live IRCC form page", () => {
    const pdfLinks = extractPdfLinksFromIrccFormPage({
      pageUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/application-forms-guides/imm5406.html",
      html: `
        <main>
          <a href="/content/dam/ircc/documents/pdf/english/kits/forms/imm5406/01-04-2025/imm5406e.pdf">Additional Family Information [IMM 5406] (PDF, 1.77 MB)</a>
          <a href="/en/services/foo.html">Other link</a>
        </main>
      `,
    });

    expect(pdfLinks).toEqual([
      {
        label: "Additional Family Information [IMM 5406] (PDF, 1.77 MB)",
        href: "https://www.canada.ca/content/dam/ircc/documents/pdf/english/kits/forms/imm5406/01-04-2025/imm5406e.pdf",
      },
    ]);
  });

  it("tracks every canonical bank entry in the onboarding manifest", () => {
    expect(IRCC_ONBOARDING_MANIFEST).toHaveLength(27);
    expect(IRCC_ONBOARDING_MANIFEST.map((entry) => entry.bankFormCode)).toContain("IMM 5562");
    expect(IRCC_ONBOARDING_MANIFEST.map((entry) => entry.bankFormCode)).toContain("CIT 0003");
    expect(IRCC_ONBOARDING_MANIFEST.map((entry) => entry.bankFormCode)).toContain("IMM 5710 RES");
  });
});
