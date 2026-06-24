import { afterEach, describe, expect, it } from "vitest";
import {
  DEFAULT_AUTH_NEXT_PATH,
  buildAuthCallbackUrl,
  normalizeAuthNextPath,
} from "@/lib/auth/redirect";

const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

afterEach(() => {
  if (originalAppUrl === undefined) {
    delete process.env.NEXT_PUBLIC_APP_URL;
    return;
  }

  process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
});

describe("normalizeAuthNextPath", () => {
  it("keeps internal paths with query strings", () => {
    expect(normalizeAuthNextPath("/bfn-uoft/directory?q=health&from=atlas")).toBe(
      "/bfn-uoft/directory?q=health&from=atlas",
    );
  });

  it("decodes cookie-encoded internal paths", () => {
    expect(normalizeAuthNextPath("%2Fbfn-uoft%2Fdashboard%3Ftab%3Dteam")).toBe(
      "/bfn-uoft/dashboard?tab=team",
    );
  });

  it("falls back for external, protocol-relative, and encoded-slash paths", () => {
    expect(normalizeAuthNextPath("https://evil.example/dashboard")).toBe(DEFAULT_AUTH_NEXT_PATH);
    expect(normalizeAuthNextPath("//evil.example/dashboard")).toBe(DEFAULT_AUTH_NEXT_PATH);
    expect(normalizeAuthNextPath("/%2Fevil.example/dashboard")).toBe(DEFAULT_AUTH_NEXT_PATH);
    expect(normalizeAuthNextPath("/\\evil.example\\dashboard")).toBe(DEFAULT_AUTH_NEXT_PATH);
  });
});

describe("buildAuthCallbackUrl", () => {
  it("uses the configured public app URL for local browser origins", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://preview.coarray.test";

    expect(buildAuthCallbackUrl("/bfn-uoft/dashboard", "http://localhost:3000")).toBe(
      "https://preview.coarray.test/auth/callback?next=%2Fbfn-uoft%2Fdashboard",
    );
  });
});
