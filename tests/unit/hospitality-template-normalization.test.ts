import { describe, expect, it } from "vitest";
import { shouldUseBuiltInHospitalityPresentationFallback } from "@/lib/hospitality/templates";

describe("hospitality template normalization", () => {
  it("detects the legacy owner draft stage labels for built-in fallback", () => {
    expect(shouldUseBuiltInHospitalityPresentationFallback("owner", {
      stages: [
        { slug: "inquiry", label: "Inquiry", role: "intake", widgets: [], outputs: [] },
        { slug: "revenue_fit", label: "Revenue Fit", role: "scoping", widgets: [], outputs: [] },
        { slug: "management_agreement", label: "Management Agreement", role: "decision", widgets: [], outputs: [] },
        { slug: "unit_onboarding", label: "Unit Onboarding", role: "delivery", widgets: [], outputs: [] },
      ],
    })).toBe(true);
  });

  it("does not trigger the fallback for the current owner stage labels", () => {
    expect(shouldUseBuiltInHospitalityPresentationFallback("owner", {
      stages: [
        { slug: "inquiry", label: "Review", role: "intake", widgets: [], outputs: [] },
        { slug: "revenue_fit", label: "Proposal", role: "scoping", widgets: [], outputs: [] },
        { slug: "management_agreement", label: "Agreement", role: "decision", widgets: [], outputs: [] },
        { slug: "unit_onboarding", label: "Onboarding", role: "delivery", widgets: [], outputs: [] },
      ],
    })).toBe(false);
  });
});
