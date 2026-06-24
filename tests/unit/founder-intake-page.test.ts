import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FounderIntakePageContent } from "@/app/intake/founder/page";

describe("founder intake page", () => {
  it("renders the BFN intake shell framing", () => {
    const html = renderToStaticMarkup(createElement(FounderIntakePageContent, {
      tenantSlug: "bfn-uoft",
      brandName: "BFN Incubator UofT",
      productLabel: "BFN networking intake",
    }));

    expect(html).toContain("BFN Incubator UofT");
    expect(html).toContain("BFN networking intake");
    expect(html).toContain("Step 1 of 6");
    expect(html).toContain("Founder and personal context");
    expect(html).toContain("First name");
    expect(html).not.toContain("Section rail");
    expect(html).not.toContain("Founder profile-ready intake");
  });
});
