import { afterEach, describe, expect, it } from "vitest";
import { evaluateEmployeeIdentity } from "../../src/lib/admin/employee";
import { canUseDevelopmentPlatformAdminBypassForHost } from "../../src/lib/platform-admin";

const originalAllowedDomains = process.env.ADMIN_ALLOWED_EMAIL_DOMAINS;
const originalAllowedProviders = process.env.ADMIN_ALLOWED_AUTH_PROVIDERS;
const originalNodeEnv = process.env.NODE_ENV;
const originalDevBypass = process.env.PLATFORM_ADMIN_DEV_BYPASS;

describe("evaluateEmployeeIdentity", () => {
  afterEach(() => {
    process.env.ADMIN_ALLOWED_EMAIL_DOMAINS = originalAllowedDomains;
    process.env.ADMIN_ALLOWED_AUTH_PROVIDERS = originalAllowedProviders;
    process.env.NODE_ENV = originalNodeEnv;
    process.env.PLATFORM_ADMIN_DEV_BYPASS = originalDevBypass;
  });

  it("allows company-domain Google users", () => {
    process.env.ADMIN_ALLOWED_EMAIL_DOMAINS = "coarray.com";
    process.env.ADMIN_ALLOWED_AUTH_PROVIDERS = "google,sso";

    const result = evaluateEmployeeIdentity({
      email: "ops@coarray.com",
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [{ provider: "google" }],
    } as never);

    expect(result.allowed).toBe(true);
    expect(result.emailDomain).toBe("coarray.com");
  });

  it("rejects non-company domains", () => {
    process.env.ADMIN_ALLOWED_EMAIL_DOMAINS = "coarray.com";
    process.env.ADMIN_ALLOWED_AUTH_PROVIDERS = "google,sso";

    const result = evaluateEmployeeIdentity({
      email: "user@example.com",
      app_metadata: { provider: "google", providers: ["google"] },
      identities: [{ provider: "google" }],
    } as never);

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("unapproved_email_domain");
  });

  it("rejects users who authenticated without an approved SSO provider", () => {
    process.env.ADMIN_ALLOWED_EMAIL_DOMAINS = "coarray.com";
    process.env.ADMIN_ALLOWED_AUTH_PROVIDERS = "google,sso";

    const result = evaluateEmployeeIdentity({
      email: "ops@coarray.com",
      app_metadata: { provider: "email", providers: ["email"] },
      identities: [{ provider: "email" }],
    } as never);

    expect(result.allowed).toBe(false);
    expect(result.reason).toBe("unapproved_auth_provider");
  });

  it("allows local development Super Admin bypass only on local dev hosts", () => {
    process.env.NODE_ENV = "development";
    delete process.env.PLATFORM_ADMIN_DEV_BYPASS;

    expect(canUseDevelopmentPlatformAdminBypassForHost("lvh.me:3000")).toBe(true);
    expect(canUseDevelopmentPlatformAdminBypassForHost("bfn-uoft.lvh.me:3000")).toBe(true);
    expect(canUseDevelopmentPlatformAdminBypassForHost("localhost:3000")).toBe(true);
    expect(canUseDevelopmentPlatformAdminBypassForHost("coarray.com")).toBe(false);
  });

  it("disables development Super Admin bypass in production or when explicitly opted out", () => {
    process.env.NODE_ENV = "production";
    delete process.env.PLATFORM_ADMIN_DEV_BYPASS;
    expect(canUseDevelopmentPlatformAdminBypassForHost("lvh.me:3000")).toBe(false);

    process.env.NODE_ENV = "development";
    process.env.PLATFORM_ADMIN_DEV_BYPASS = "false";
    expect(canUseDevelopmentPlatformAdminBypassForHost("lvh.me:3000")).toBe(false);
  });
});
