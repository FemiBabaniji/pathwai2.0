import { describe, expect, it } from "vitest";
import { buildContactCardHref } from "@/components/accelerator/shell/ContactWidget";

describe("ContactWidget links", () => {
  it("uses canonical external hrefs for compact website and schedule values", () => {
    expect(buildContactCardHref({
      kind: "website",
      label: "Website",
      value: "northline.example.com",
      href: "https://northline.example.com",
      draftKey: "startupWebsite",
      placeholder: "Add website",
    })).toBe("https://northline.example.com");

    expect(buildContactCardHref({
      kind: "schedule",
      label: "Schedule URL",
      value: "cal.com/ada",
      href: "https://cal.com/ada",
      draftKey: "scheduleUrl",
      placeholder: "Add booking link",
    })).toBe("https://cal.com/ada");
  });

  it("normalizes founder profile links without a protocol", () => {
    expect(buildContactCardHref({
      kind: "linkedin",
      label: "LinkedIn or primary profile",
      value: "linkedin.com/in/ada-nwosu",
      href: null,
      draftKey: "founderLink",
      placeholder: "Add profile link",
    })).toBe("https://linkedin.com/in/ada-nwosu");
  });
});
