import type { User } from "@supabase/supabase-js";
import { BFN_DEMO_ADMIN_PROVIDER } from "@/lib/accelerator/bfn/demo-admin-identity";

type EmployeeIdentityUser = Pick<User, "app_metadata" | "email" | "identities">;

export type EmployeeIdentityDecision = {
  allowed: boolean;
  emailDomain: string | null;
  providers: readonly string[];
  reason: "missing_email" | "unapproved_auth_provider" | "unapproved_email_domain" | null;
};

export function evaluateEmployeeIdentity(user: EmployeeIdentityUser): EmployeeIdentityDecision {
  const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  const emailDomain = readEmailDomain(email);
  if (!emailDomain) {
    return deny("missing_email", null, readUserProviders(user));
  }

  const allowedDomains = readCsvEnv("ADMIN_ALLOWED_EMAIL_DOMAINS", ["coarray.com"]);
  if (!allowedDomains.includes(emailDomain)) {
    return deny("unapproved_email_domain", emailDomain, readUserProviders(user));
  }

  const providers = readUserProviders(user);
  const allowedProviders = readAllowedProviders();
  if (!providers.some((provider) => allowedProviders.includes(provider))) {
    return deny("unapproved_auth_provider", emailDomain, providers);
  }

  return {
    allowed: true,
    emailDomain,
    providers,
    reason: null,
  };
}

function deny(
  reason: NonNullable<EmployeeIdentityDecision["reason"]>,
  emailDomain: string | null,
  providers: readonly string[],
): EmployeeIdentityDecision {
  return {
    allowed: false,
    emailDomain,
    providers,
    reason,
  };
}

function readAllowedProviders() {
  const defaults = process.env.NODE_ENV === "production"
    ? ["google", "sso"]
    : ["google", "sso", BFN_DEMO_ADMIN_PROVIDER];
  return readCsvEnv("ADMIN_ALLOWED_AUTH_PROVIDERS", defaults);
}

function readCsvEnv(name: string, fallback: readonly string[]) {
  const raw = process.env[name];
  const values = typeof raw === "string"
    ? raw.split(",").map((item) => item.trim().toLowerCase()).filter(Boolean)
    : [];
  return values.length ? values : [...fallback];
}

function readEmailDomain(email: string) {
  const at = email.lastIndexOf("@");
  return at > -1 ? email.slice(at + 1) : null;
}

function readUserProviders(user: EmployeeIdentityUser) {
  const providers = new Set<string>();
  const provider = readString(user.app_metadata?.provider);
  if (provider) providers.add(provider);

  if (Array.isArray(user.app_metadata?.providers)) {
    for (const item of user.app_metadata.providers) {
      const value = readString(item);
      if (value) providers.add(value);
    }
  }

  if (Array.isArray(user.identities)) {
    for (const identity of user.identities) {
      const value = readString(identity.provider);
      if (value) providers.add(value);
    }
  }

  return [...providers];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}
