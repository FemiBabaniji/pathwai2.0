import { afterEach, describe, expect, it } from "vitest";
import { getPreferredAuthOrigin, isLocalNetworkHost } from "@/lib/tenant/url";

const originalAppUrl = process.env.NEXT_PUBLIC_APP_URL;

afterEach(() => {
  if (originalAppUrl === undefined) {
    delete process.env.NEXT_PUBLIC_APP_URL;
    return;
  }

  process.env.NEXT_PUBLIC_APP_URL = originalAppUrl;
});

describe("getPreferredAuthOrigin", () => {
  it("uses the configured public app URL when the runtime host is local", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://preview.coarray.test";

    expect(getPreferredAuthOrigin("http://localhost:3000")).toBe(
      "https://preview.coarray.test",
    );
  });

  it("keeps the current public host when already running on a public origin", () => {
    process.env.NEXT_PUBLIC_APP_URL = "https://preview.coarray.test";

    expect(getPreferredAuthOrigin("https://coaray.app.n8n.cloud")).toBe(
      "https://coaray.app.n8n.cloud",
    );
  });

  it("prefers the configured local app URL when the runtime host is a stale public host", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

    expect(getPreferredAuthOrigin("https://internationally-ribbon-liberal-diagnosis.trycloudflare.com")).toBe(
      "http://localhost:3000",
    );
  });

  it("keeps the current local tenant host when both origins are local", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

    expect(getPreferredAuthOrigin("http://thehospitalitybrand.lvh.me:3000")).toBe(
      "http://thehospitalitybrand.lvh.me:3000",
    );
  });

  it("keeps the current LAN host when local development is opened from another device", () => {
    process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

    expect(getPreferredAuthOrigin("http://192.168.68.69:3000")).toBe(
      "http://192.168.68.69:3000",
    );
  });

  it("falls back to the current host when no public app URL is configured", () => {
    delete process.env.NEXT_PUBLIC_APP_URL;

    expect(getPreferredAuthOrigin("http://localhost:3000")).toBe("http://localhost:3000");
  });
});

describe("isLocalNetworkHost", () => {
  it("detects RFC1918 LAN IP addresses", () => {
    expect(isLocalNetworkHost("192.168.68.69:3000")).toBe(true);
    expect(isLocalNetworkHost("10.0.0.42")).toBe(true);
    expect(isLocalNetworkHost("172.20.10.5")).toBe(true);
  });

  it("distinguishes loopback hosts from LAN hosts", () => {
    expect(isLocalNetworkHost("localhost:3000")).toBe(false);
    expect(isLocalNetworkHost("bfn-uoft.lvh.me:3000")).toBe(false);
  });
});
