import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { isEdgeProtectedPath, proxy } from "@/proxy";

function buildRequest(url: string, headers: Record<string, string> = {}) {
  return new NextRequest(url, { headers });
}

describe("middleware edge protection", () => {
  beforeEach(() => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.CF_EDGE_TRUST_ENFORCED = "true";
    process.env.CF_EDGE_TRUST_HEADER_NAME = "x-coarray-edge-auth";
    process.env.CF_EDGE_TRUST_HEADER_VALUE = "edge-secret";
  });

  afterEach(() => {
    delete process.env.CF_EDGE_TRUST_ENFORCED;
    delete process.env.CF_EDGE_TRUST_HEADER_NAME;
    delete process.env.CF_EDGE_TRUST_HEADER_VALUE;
  });

  it("marks public portal, intake, and webhook routes as edge protected", () => {
    expect(isEdgeProtectedPath("/portal/fife")).toBe(true);
    expect(isEdgeProtectedPath("/api/webhooks/stripe")).toBe(true);
    expect(isEdgeProtectedPath("/intake/owner")).toBe(true);
    expect(isEdgeProtectedPath("/dashboard")).toBe(false);
  });

  it("rejects direct origin access to protected routes even if Cloudflare headers are spoofed", async () => {
    const response = await proxy(buildRequest("https://coarray.example/portal/fife", {
      "cf-ray": "spoofed-ray",
    }));

    expect(response.status).toBe(403);
    expect(response.headers.get("x-coarray-edge-block")).toBe("edge-trust");
  });

  it("does not require edge trust when the protection is not explicitly enabled", async () => {
    delete process.env.CF_EDGE_TRUST_ENFORCED;

    const response = await proxy(buildRequest("https://coarray.example/portal/fife"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-coarray-edge-block")).toBeNull();
  });

  it("blocks known attack patterns before they reach the app", async () => {
    const response = await proxy(buildRequest(
      "https://coarray.example/portal/fife?redirect=%3Cscript%3Ealert(1)%3C%2Fscript%3E",
      {
        "cf-ray": "ray-1",
        "x-coarray-edge-auth": "edge-secret",
      },
    ));

    expect(response.status).toBe(403);
    expect(response.headers.get("x-coarray-edge-block")).toBe("waf");
    expect(response.headers.get("x-coarray-edge-rule")).toBe("xss-script-tag");
  });

  it("allows trusted edge traffic to protected routes", async () => {
    const response = await proxy(buildRequest("https://coarray.example/api/portal/fife/access", {
      "cf-ray": "ray-2",
      "x-coarray-edge-auth": "edge-secret",
    }));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-coarray-edge-block")).toBeNull();
  });

  it("leaves unprotected routes alone", async () => {
    const response = await proxy(buildRequest("https://coarray.example/"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-coarray-edge-block")).toBeNull();
  });
});
