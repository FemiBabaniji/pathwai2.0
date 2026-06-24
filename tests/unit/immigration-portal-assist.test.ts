import { describe, expect, it } from "vitest";
import {
  chooseBestPortalAssistCatalogMatch,
  formatPortalAssistResolvedValue,
  readPortalAssistProfileValue,
} from "@/lib/immigration/portal-assist/matching";

describe("immigration portal assist matching", () => {
  it("matches a short IRCC portal label against the canonical bank prompt", () => {
    const match = chooseBestPortalAssistCatalogMatch({
      field: {
        label: "Family name",
      },
      questions: [
        {
          canonicalPath: "client.family_name",
          prompt: "What is your family name (last name) as shown on your passport?",
          inputType: "text",
        },
        {
          canonicalPath: "client.country_of_citizenship",
          prompt: "What is your country of citizenship?",
          inputType: "text",
        },
      ],
    });

    expect(match?.canonicalPath).toBe("client.family_name");
    expect(match?.confidence ?? 0).toBeGreaterThan(0.84);
  });

  it("falls back to the legacy full_name field for family and given names", () => {
    const familyName = readPortalAssistProfileValue({
      profile: {
        client: {
          full_name: "Priya Sharma",
        },
      },
      canonicalPath: "client.family_name",
    });
    const givenNames = readPortalAssistProfileValue({
      profile: {
        client: {
          full_name: "Priya Sharma",
        },
      },
      canonicalPath: "client.given_names",
    });

    expect(familyName?.value).toBe("Sharma");
    expect(givenNames?.value).toBe("Priya");
    expect(familyName?.warning).toContain("legacy full_name");
  });

  it("maps a resolved select label onto the live option value", () => {
    const formatted = formatPortalAssistResolvedValue({
      field: {
        fieldKey: "select-citizenship",
        label: "Country of citizenship",
        type: "select",
        options: [
          { value: "USA", text: "United States" },
          { value: "IND", text: "India" },
        ],
      },
      rawValue: "India",
      inputType: "text",
    });

    expect(formatted).toEqual({
      value: "IND",
      displayValue: "India",
    });
  });
});
