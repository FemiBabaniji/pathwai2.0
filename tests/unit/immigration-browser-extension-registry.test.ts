import { describe, expect, it } from "vitest";
import { isAllowedIrccPageUrl } from "@/lib/immigration/browser-extension/registry";

describe("immigration browser extension registry", () => {
  it("allows local browser-extension test pages", () => {
    expect(isAllowedIrccPageUrl("http://immigration-workspace-demo.lvh.me:3000/browser-extension-test")).toBe(true);
    expect(isAllowedIrccPageUrl("http://localhost:3000/browser-extension-test")).toBe(true);
  });

  it("continues to allow supported IRCC hosts and reject unrelated sites", () => {
    expect(isAllowedIrccPageUrl("https://onlineservices-servicesenligne.cic.gc.ca/express-entry/family-member/profile")).toBe(true);
    expect(isAllowedIrccPageUrl("https://example.com/questionnaire")).toBe(false);
    expect(isAllowedIrccPageUrl("chrome-extension://abcdefg/sidepanel.html")).toBe(false);
  });
});
