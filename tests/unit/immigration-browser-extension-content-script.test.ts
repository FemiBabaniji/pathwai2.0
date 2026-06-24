// @vitest-environment jsdom

import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fillIrccPage, inspectIrccPage } from "@/browser-extension/content-script-core";
import type { IrccResolvedFieldSuggestion } from "@/lib/immigration/browser-extension/types";

const fixturePath = path.join(process.cwd(), "tests/fixtures/immigration/browser-extension/express-entry-family-member-profile.html");
const fixtureHtml = readFileSync(fixturePath, "utf8");
const pageUrl = "https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile";

function loadFixture() {
  document.body.innerHTML = fixtureHtml;
}

function buildSuggestions(): IrccResolvedFieldSuggestion[] {
  const inspection = inspectIrccPage(document, pageUrl);
  const fieldByKey = new Map(inspection.fields.map((field) => [field.fieldKey, field] as const));
  const familyName = fieldByKey.get("familyName");
  const givenNames = fieldByKey.get("givenNames");
  const dateOfBirth = fieldByKey.get("dateOfBirth");
  const countryOfBirth = fieldByKey.get("countryOfBirth");
  const accompanying = fieldByKey.get("accompanying");
  const declarationAccepted = fieldByKey.get("declarationAccepted");
  if (!familyName || !givenNames || !dateOfBirth || !countryOfBirth || !accompanying || !declarationAccepted) {
    throw new Error("Fixture field detection changed unexpectedly.");
  }

  return [
    {
      fieldKey: "familyName",
      label: familyName.label,
      kind: familyName.kind,
      locator: familyName.locator,
      status: "fill_ready",
      value: "Singh",
      displayValue: "Singh",
      confidence: 0.94,
      verified: true,
      reason: null,
      sourceCanonicalPath: "spouse.full_name",
      sourceKind: "questionnaire_submission",
      confirmationState: "confirmed_by_client",
      hasConflict: false,
      usedMatterFallback: false,
      normalizedLabel: familyName.normalizedLabel,
      nearbyTextHash: familyName.nearbyTextHash,
      optionSignature: familyName.optionSignature,
      evidence: [],
    },
    {
      fieldKey: "givenNames",
      label: givenNames.label,
      kind: givenNames.kind,
      locator: givenNames.locator,
      status: "fill_ready",
      value: "Amit",
      displayValue: "Amit",
      confidence: 0.92,
      verified: true,
      reason: null,
      sourceCanonicalPath: "spouse.full_name",
      sourceKind: "questionnaire_submission",
      confirmationState: "confirmed_by_client",
      hasConflict: false,
      usedMatterFallback: false,
      normalizedLabel: givenNames.normalizedLabel,
      nearbyTextHash: givenNames.nearbyTextHash,
      optionSignature: givenNames.optionSignature,
      evidence: [],
    },
    {
      fieldKey: "dateOfBirth",
      label: dateOfBirth.label,
      kind: dateOfBirth.kind,
      locator: dateOfBirth.locator,
      status: "fill_ready",
      value: "1991-05-10",
      displayValue: "1991-05-10",
      confidence: 0.91,
      verified: true,
      reason: null,
      sourceCanonicalPath: "spouse.dob",
      sourceKind: "questionnaire_submission",
      confirmationState: "confirmed_by_client",
      hasConflict: false,
      usedMatterFallback: false,
      normalizedLabel: dateOfBirth.normalizedLabel,
      nearbyTextHash: dateOfBirth.nearbyTextHash,
      optionSignature: dateOfBirth.optionSignature,
      evidence: [],
    },
    {
      fieldKey: "countryOfBirth",
      label: countryOfBirth.label,
      kind: countryOfBirth.kind,
      locator: countryOfBirth.locator,
      status: "fill_ready",
      value: "India",
      displayValue: "India",
      confidence: 0.96,
      verified: true,
      reason: null,
      sourceCanonicalPath: "spouse.country_of_birth",
      sourceKind: "questionnaire_submission",
      confirmationState: "confirmed_by_client",
      hasConflict: false,
      usedMatterFallback: false,
      normalizedLabel: countryOfBirth.normalizedLabel,
      nearbyTextHash: countryOfBirth.nearbyTextHash,
      optionSignature: countryOfBirth.optionSignature,
      evidence: [],
    },
    {
      fieldKey: "accompanying",
      label: accompanying.label,
      kind: accompanying.kind,
      locator: accompanying.locator,
      status: "fill_ready",
      value: "yes",
      displayValue: "yes",
      confidence: 0.9,
      verified: true,
      reason: null,
      sourceCanonicalPath: "spouse.accompanying",
      sourceKind: "questionnaire_submission",
      confirmationState: "confirmed_by_client",
      hasConflict: false,
      usedMatterFallback: false,
      normalizedLabel: accompanying.normalizedLabel,
      nearbyTextHash: accompanying.nearbyTextHash,
      optionSignature: accompanying.optionSignature,
      evidence: [],
    },
    {
      fieldKey: "declarationAccepted",
      label: declarationAccepted.label,
      kind: declarationAccepted.kind,
      locator: declarationAccepted.locator,
      status: "fill_ready",
      value: true,
      displayValue: "Yes",
      confidence: 0.88,
      verified: true,
      reason: null,
      sourceCanonicalPath: "matter.ircc_extension_acknowledged",
      sourceKind: "consultant_override",
      confirmationState: "confirmed_by_rcic",
      hasConflict: false,
      usedMatterFallback: true,
      normalizedLabel: declarationAccepted.normalizedLabel,
      nearbyTextHash: declarationAccepted.nearbyTextHash,
      optionSignature: declarationAccepted.optionSignature,
      evidence: [],
    },
  ];
}

describe("immigration browser extension content script", () => {
  it("detects the supported IRCC page and reports dynamic field snapshots", () => {
    loadFixture();

    const inspection = inspectIrccPage(document, pageUrl);
    expect(inspection.hostAllowed).toBe(true);
    expect(inspection.pageSignature).toContain("/express-entry/family-member/profile");
    expect(inspection.fields.find((field) => field.fieldKey === "familyName")?.isBlank).toBe(true);
    expect(inspection.fields.find((field) => field.fieldKey === "countryOfBirth")?.kind).toBe("select");
  });

  it("fills blank text, select, radio, and checkbox controls and dispatches browser events", () => {
    loadFixture();

    const familyName = document.querySelector<HTMLInputElement>('input[name="familyName"]');
    const countrySelect = document.querySelector<HTMLSelectElement>('select[name="countryOfBirth"]');
    const declaration = document.querySelector<HTMLInputElement>('input[name="declarationAccepted"]');
    let inputEvents = 0;
    let changeEvents = 0;
    let blurEvents = 0;
    familyName?.addEventListener("input", () => { inputEvents += 1; });
    countrySelect?.addEventListener("change", () => { changeEvents += 1; });
    declaration?.addEventListener("blur", () => { blurEvents += 1; });

    const result = fillIrccPage({
      document,
      pageUrl,
      suggestions: buildSuggestions(),
    });

    expect(result.supported).toBe(true);
    expect(result.pageSignature).toBeTruthy();
    expect(result.filledCount).toBe(6);
    expect(familyName?.value).toBe("Singh");
    expect(document.querySelector<HTMLInputElement>('input[name="givenNames"]')?.value).toBe("Amit");
    expect(document.querySelector<HTMLInputElement>('input[name="dateOfBirth"]')?.value).toBe("1991-05-10");
    expect(countrySelect?.value).toBe("India");
    expect(document.querySelector<HTMLInputElement>('input[name="accompanying"][value="yes"]')?.checked).toBe(true);
    expect(declaration?.checked).toBe(true);
    expect(inputEvents).toBeGreaterThan(0);
    expect(changeEvents).toBeGreaterThan(0);
    expect(blurEvents).toBeGreaterThan(0);
  });

  it("skips fields that already contain a value", () => {
    loadFixture();
    const familyName = document.querySelector<HTMLInputElement>('input[name="familyName"]');
    if (familyName) {
      familyName.value = "Existing";
    }

    const result = fillIrccPage({
      document,
      pageUrl,
      suggestions: buildSuggestions(),
    });

    expect(result.results.find((entry) => entry.fieldKey === "familyName")?.status).toBe("skipped_populated");
    expect(familyName?.value).toBe("Existing");
  });

  it("fills accepted review suggestions when they are explicitly passed in", () => {
    loadFixture();

    const suggestions = buildSuggestions();
    const reviewSuggestion = {
      ...suggestions[0]!,
      status: "suggest_only" as const,
      confidence: 0.74,
      reason: "Lower-confidence but valid scoped value.",
    };

    const result = fillIrccPage({
      document,
      pageUrl,
      suggestions: [reviewSuggestion],
    });

    expect(result.filledCount).toBe(1);
    expect(result.results.find((entry) => entry.fieldKey === reviewSuggestion.fieldKey)?.status).toBe("filled");
    expect(document.querySelector<HTMLInputElement>('input[name="familyName"]')?.value).toBe("Singh");
  });
});
