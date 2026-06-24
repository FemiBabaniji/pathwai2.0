import "server-only";

import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import type { AuthContext } from "@/lib/auth/requireAuth";
import {
  BFN_ACCELERATOR_TENANT_SLUG,
} from "@/lib/accelerator/bfn/defaults";
import {
  BFN_DEMO_ADMIN_PROVIDER,
} from "@/lib/accelerator/bfn/demo-admin-identity";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { TenantRole } from "@/lib/tenant/auth";
import {
  resolveTenantBySlug,
  resolveTenantPrimaryUserId,
  type TenantHostContext,
} from "@/lib/tenant/resolve";

export { isBfnDemoAdminUser } from "@/lib/accelerator/bfn/demo-admin-identity";

export const BFN_DEMO_ADMIN_COOKIE_NAME = "coarray-bfn-demo-admin";

const BFN_DEMO_ADMIN_FALLBACK_USER_ID = "00000000-0000-4000-8000-000000000001";
const BFN_DEMO_ADMIN_DEFAULT_EMAIL = "demo@coarray.com";
const BFN_DEMO_ADMIN_DEFAULT_NAME = "BFN Demo Admin";
const BFN_DEMO_ADMIN_DEFAULT_TTL_SECONDS = 6 * 60 * 60;
const DEMO_TENANT_ROLE_PRIORITY: TenantRole[] = ["owner", "admin", "editor", "viewer"];

type CookieStoreLike = {
  get(name: string): { value?: string } | undefined;
};

type BfnDemoAdminSessionPayload = {
  v: 1;
  tenantSlug: string;
  userId: string;
  email: string;
  name: string;
  iat: number;
  exp: number;
};

export type BfnDemoAdminTenantContext = AuthContext & {
  tenant: TenantHostContext;
  tenantRole: TenantRole;
  isPlatformAdmin: false;
};

function readEnvString(name: string) {
  const value = process.env[name];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function readDemoTenantSlug() {
  return readEnvString("BFN_DEMO_ADMIN_TENANT_SLUG") ?? BFN_ACCELERATOR_TENANT_SLUG;
}

function normalizeTenantSlug(value?: string | null) {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim().toLowerCase()
    : null;
}

function readDemoPassword() {
  return readEnvString("BFN_DEMO_ADMIN_PASSWORD");
}

function readCookieSecret() {
  return (
    readEnvString("BFN_DEMO_ADMIN_COOKIE_SECRET")
    ?? readEnvString("SUPABASE_SERVICE_ROLE_KEY")
    ?? readDemoPassword()
  );
}

function readSessionTtlSeconds() {
  const raw = readEnvString("BFN_DEMO_ADMIN_TTL_SECONDS");
  if (!raw) return BFN_DEMO_ADMIN_DEFAULT_TTL_SECONDS;

  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : BFN_DEMO_ADMIN_DEFAULT_TTL_SECONDS;
}

function isProductionRuntime() {
  return process.env.NODE_ENV === "production";
}

function timingSafeEqualString(left: string, right: string) {
  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");
  return leftBuffer.length === rightBuffer.length
    && crypto.timingSafeEqual(leftBuffer, rightBuffer);
}

function encodePayload(payload: BfnDemoAdminSessionPayload) {
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

function decodePayload(value: string): BfnDemoAdminSessionPayload | null {
  try {
    const parsed = JSON.parse(Buffer.from(value, "base64url").toString("utf8")) as Partial<BfnDemoAdminSessionPayload>;
    if (
      parsed.v !== 1
      || typeof parsed.tenantSlug !== "string"
      || typeof parsed.userId !== "string"
      || typeof parsed.email !== "string"
      || typeof parsed.name !== "string"
      || typeof parsed.iat !== "number"
      || typeof parsed.exp !== "number"
    ) {
      return null;
    }

    return parsed as BfnDemoAdminSessionPayload;
  } catch {
    return null;
  }
}

function signPayload(encodedPayload: string) {
  const secret = readCookieSecret();
  if (!secret) return null;
  return crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
}

function parseSessionCookie(value?: string | null) {
  if (!value) return null;
  const [encodedPayload, signature] = value.split(".", 2);
  if (!encodedPayload || !signature) return null;

  const expectedSignature = signPayload(encodedPayload);
  if (!expectedSignature || !timingSafeEqualString(signature, expectedSignature)) {
    return null;
  }

  const payload = decodePayload(encodedPayload);
  if (!payload || payload.exp <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  if (normalizeTenantSlug(payload.tenantSlug) !== normalizeTenantSlug(readDemoTenantSlug())) {
    return null;
  }

  return payload;
}

function buildUserFromSession(session: BfnDemoAdminSessionPayload): User {
  const now = new Date(session.iat * 1000).toISOString();

  return {
    id: session.userId,
    aud: "authenticated",
    role: "authenticated",
    email: session.email,
    email_confirmed_at: now,
    phone: "",
    confirmed_at: now,
    last_sign_in_at: now,
    app_metadata: {
      provider: BFN_DEMO_ADMIN_PROVIDER,
      providers: [BFN_DEMO_ADMIN_PROVIDER],
    },
    user_metadata: {
      full_name: session.name,
      name: session.name,
    },
    identities: [],
    created_at: now,
    updated_at: now,
    is_anonymous: false,
  } as User;
}

function resolveDemoTenantRole(allowedRoles: readonly TenantRole[]): TenantRole | null {
  return DEMO_TENANT_ROLE_PRIORITY.find((role) => allowedRoles.includes(role)) ?? null;
}

async function buildContextFromSession(args: {
  allowedRoles: readonly TenantRole[];
  session: BfnDemoAdminSessionPayload | null;
  supabase?: SupabaseClient;
  tenant: TenantHostContext;
}): Promise<BfnDemoAdminTenantContext | null> {
  if (!args.session) return null;
  if (normalizeTenantSlug(args.session.tenantSlug) !== normalizeTenantSlug(args.tenant.slug)) {
    return null;
  }

  const tenantRole = resolveDemoTenantRole(args.allowedRoles);
  if (!tenantRole) return null;

  return {
    user: buildUserFromSession(args.session),
    supabase: args.supabase ?? await createClient(args.tenant.hostname),
    tenant: args.tenant,
    tenantRole,
    isPlatformAdmin: false,
  };
}

async function buildContextFromSessionOrDevBypass(args: {
  allowedRoles: readonly TenantRole[];
  session: BfnDemoAdminSessionPayload | null;
  supabase?: SupabaseClient;
  tenant: TenantHostContext;
}): Promise<BfnDemoAdminTenantContext | null> {
  const cookieContext = await buildContextFromSession(args);
  if (cookieContext) return cookieContext;

  return buildContextFromSession({
    ...args,
    session: await createBfnDemoAdminDevBypassSession(args.tenant),
  });
}

async function readPageSessionCookie() {
  const cookieStore = await cookies();
  return parseSessionCookie(cookieStore.get(BFN_DEMO_ADMIN_COOKIE_NAME)?.value);
}

function readRequestSessionCookie(request: NextRequest) {
  return parseSessionCookie(request.cookies.get(BFN_DEMO_ADMIN_COOKIE_NAME)?.value);
}

export function isBfnDemoAdminGateEnabled() {
  if (process.env.BFN_DEMO_ADMIN_ENABLED === "false") return false;
  return Boolean(readDemoPassword() && readCookieSecret());
}

export function isBfnDemoAdminTenantSlug(tenantSlug?: string | null) {
  return normalizeTenantSlug(tenantSlug) === normalizeTenantSlug(readDemoTenantSlug());
}

export function isBfnDemoAdminGateEnabledForTenant(tenantSlug?: string | null) {
  return isBfnDemoAdminGateEnabled() && isBfnDemoAdminTenantSlug(tenantSlug);
}

export function isBfnDemoAdminDevBypassEnabled() {
  if (process.env.BFN_DEMO_ADMIN_DEV_BYPASS === "false") return false;
  return !isProductionRuntime();
}

export function isBfnDemoAdminDevBypassEnabledForTenant(tenantSlug?: string | null) {
  return isBfnDemoAdminDevBypassEnabled() && isBfnDemoAdminTenantSlug(tenantSlug);
}

function isBfnDemoAdminAccessEnabledForTenant(tenantSlug?: string | null) {
  return isBfnDemoAdminGateEnabledForTenant(tenantSlug)
    || isBfnDemoAdminDevBypassEnabledForTenant(tenantSlug);
}

export function verifyBfnDemoAdminPassword(password: string) {
  const expectedPassword = readDemoPassword();
  return Boolean(expectedPassword && timingSafeEqualString(password, expectedPassword));
}

export function normalizeBfnDemoAdminNextPath(nextPath: string | null | undefined, tenantSlug: string) {
  const fallbackPath = `/${tenantSlug}/dashboard`;
  if (!nextPath || !nextPath.startsWith("/") || nextPath.startsWith("//")) {
    return fallbackPath;
  }
  return nextPath;
}

export function buildBfnDemoAdminLoginPath(tenant: TenantHostContext, nextPath: string) {
  if (!isBfnDemoAdminGateEnabledForTenant(tenant.slug)) return null;

  const params = new URLSearchParams({
    next: normalizeBfnDemoAdminNextPath(nextPath, tenant.slug),
  });
  return `/${tenant.slug}/demo-admin?${params.toString()}`;
}

export async function resolveBfnDemoAdminIdentity(tenant: TenantHostContext) {
  const configuredUserId = readEnvString("BFN_DEMO_ADMIN_USER_ID");
  const configuredEmail = readEnvString("BFN_DEMO_ADMIN_EMAIL");
  const configuredName = readEnvString("BFN_DEMO_ADMIN_NAME");
  const db = getDemoAdminClient();

  const userId = configuredUserId
    ?? (db ? await resolveTenantPrimaryUserId(db, tenant.id) : null)
    ?? BFN_DEMO_ADMIN_FALLBACK_USER_ID;

  return {
    userId,
    email: configuredEmail ?? BFN_DEMO_ADMIN_DEFAULT_EMAIL,
    name: configuredName ?? BFN_DEMO_ADMIN_DEFAULT_NAME,
  };
}

async function createBfnDemoAdminSessionPayload(tenant: TenantHostContext) {
  const now = Math.floor(Date.now() / 1000);
  const ttlSeconds = readSessionTtlSeconds();
  const identity = await resolveBfnDemoAdminIdentity(tenant);

  return {
    v: 1,
    tenantSlug: tenant.slug,
    userId: identity.userId,
    email: identity.email,
    name: identity.name,
    iat: now,
    exp: now + ttlSeconds,
  } satisfies BfnDemoAdminSessionPayload;
}

async function createBfnDemoAdminDevBypassSession(tenant: TenantHostContext) {
  if (!isBfnDemoAdminDevBypassEnabledForTenant(tenant.slug)) return null;
  return createBfnDemoAdminSessionPayload(tenant);
}

export async function createBfnDemoAdminCookieValue(tenant: TenantHostContext) {
  const payload = await createBfnDemoAdminSessionPayload(tenant);
  const ttlSeconds = readSessionTtlSeconds();
  const encodedPayload = encodePayload(payload);
  const signature = signPayload(encodedPayload);
  if (!signature) return null;

  return {
    value: `${encodedPayload}.${signature}`,
    maxAge: ttlSeconds,
  };
}

export async function resolveBfnDemoAdminPageContext(args: {
  allowedRoles: readonly TenantRole[];
  supabase?: SupabaseClient;
  tenant: TenantHostContext;
}) {
  if (!isBfnDemoAdminAccessEnabledForTenant(args.tenant.slug)) return null;

  return buildContextFromSessionOrDevBypass({
    ...args,
    session: await readPageSessionCookie(),
  });
}

export async function resolveBfnDemoAdminPageSnapshot(args: {
  supabase: SupabaseClient;
  tenant: TenantHostContext;
}) {
  return resolveBfnDemoAdminPageContext({
    allowedRoles: DEMO_TENANT_ROLE_PRIORITY,
    supabase: args.supabase,
    tenant: args.tenant,
  });
}

export async function resolveBfnDemoAdminRequestContext(args: {
  allowedRoles: readonly TenantRole[];
  request: NextRequest;
  tenant: TenantHostContext;
}) {
  if (!isBfnDemoAdminAccessEnabledForTenant(args.tenant.slug)) return null;

  return buildContextFromSessionOrDevBypass({
    allowedRoles: args.allowedRoles,
    session: readRequestSessionCookie(args.request),
    tenant: args.tenant,
  });
}

export async function resolveBfnDemoAdminRequestTenant(request: NextRequest) {
  if (!isBfnDemoAdminGateEnabled()) return null;

  const session = readRequestSessionCookie(request);
  if (!session) return null;

  return resolveTenantBySlug(session.tenantSlug);
}

export async function hasBfnDemoAdminPageSession(tenantSlug: string) {
  if (!isBfnDemoAdminGateEnabledForTenant(tenantSlug)) return false;
  const session = await readPageSessionCookie();
  return normalizeTenantSlug(session?.tenantSlug) === normalizeTenantSlug(tenantSlug);
}

export function readBfnDemoAdminSessionFromCookieStore(cookieStore: CookieStoreLike) {
  return parseSessionCookie(cookieStore.get(BFN_DEMO_ADMIN_COOKIE_NAME)?.value);
}
