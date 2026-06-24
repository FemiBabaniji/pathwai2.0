import { describe, expect, it } from "vitest";
import {
  readHospitalityTokenValue,
  resolveHospitalityTemplateSegments,
  resolveHospitalityTemplateText,
} from "@/lib/hospitality/token-resolver";

describe("hospitality token resolver", () => {
  const context = {
    intake: {
      company: "Meridian Labs",
      markets: ["Toronto", "Miami"],
      volume: 15,
    },
    datapack: {
      corporate: {
        proposal: {
          pricingRows: [
            {
              title: "The Junction Residence",
              total: "$12,400",
            },
          ],
        },
      },
    },
    customer: {
      name: "Meridian Labs",
      logo: "https://example.com/customer-logo.png",
    },
    owner: {
      name: "David Chen",
    },
  } as const;

  it("resolves dotted and indexed paths against the typed namespaces", () => {
    expect(readHospitalityTokenValue(context, "intake.company")).toBe("Meridian Labs");
    expect(readHospitalityTokenValue(context, "datapack.corporate.proposal.pricingRows[0].title")).toBe("The Junction Residence");
    expect(resolveHospitalityTemplateText("Buyer: {{customer.name}}", context)).toBe("Buyer: Meridian Labs");
    expect(resolveHospitalityTemplateText("Markets: {{intake.markets}}", context)).toBe("Markets: Toronto, Miami");
  });

  it("preserves unresolved tokens for the renderer to expose inline", () => {
    const segments = resolveHospitalityTemplateSegments(
      "Status: {{datapack.corporate.proposal.missing_field}}",
      context,
    );

    expect(segments).toContainEqual({
      type: "token",
      token: "datapack.corporate.proposal.missing_field",
      value: null,
    });
    expect(resolveHospitalityTemplateText("Status: {{datapack.corporate.proposal.missing_field}}", context)).toBe(
      "Status: {{datapack.corporate.proposal.missing_field}}",
    );
  });
});
