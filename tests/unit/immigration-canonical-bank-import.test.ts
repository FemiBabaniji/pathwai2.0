import { describe, expect, it } from "vitest";
import { loadCanonicalImmigrationBankDocument } from "@/lib/immigration/smart-intakes/canonical-bank-import";

describe("canonical immigration bank import parser", () => {
  it("parses the forms catalog and canonical question bank from docs", async () => {
    const document = await loadCanonicalImmigrationBankDocument();

    expect(document.forms.length).toBe(27);
    expect(document.questions.length).toBe(172);

    const familyName = document.questions.find((question) => question.canonicalIdentifier === "client.family_name");
    expect(familyName?.prompt).toContain("family name");
    expect(familyName?.formCodes.length).toBe(27);

    const spouseFamilyName = document.questions.find((question) => question.canonicalIdentifier === "spouse.family_name");
    expect(spouseFamilyName?.prompt.toLowerCase()).toContain("spouse");
    expect(spouseFamilyName?.formCodes).toEqual([
      "IMM 0008",
      "IMM 5645",
      "IMM 5406",
      "IMM 1344",
      "IMM 5532",
      "IMM 5409",
    ]);

    const cityOfBirth = document.questions.find((question) => question.canonicalIdentifier === "client.city_of_birth");
    expect(cityOfBirth?.formCodes).not.toContain("IMM 5476");
    expect(cityOfBirth?.formCodes).not.toContain("IMM 5409");

    const workPermitOffer = document.questions.find((question) => question.canonicalIdentifier === "client.work_permit_offer_details");
    expect(workPermitOffer?.formCodes).toEqual(["IMM 1295", "IMM 5710"]);

    const cit0003 = document.forms.find((form) => form.officialFormCode === "CIT 0003");
    expect(cit0003?.title).toContain("Minors");
  });
});
