import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import { createAutomationApiKeyMaterial } from "@/lib/automation-auth";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

const baseUrl = process.env.LIVE_DEAL_ROOM_AUTOMATION_BASE_URL || process.env.NEXT_PUBLIC_APP_URL;
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const tenantSlug = process.env.LIVE_DEAL_ROOM_AUTOMATION_SMOKE_TENANT_SLUG;
const actingUserId = process.env.LIVE_DEAL_ROOM_AUTOMATION_SMOKE_ACTING_USER_ID;

if (!baseUrl || !supabaseUrl || !serviceRoleKey || !tenantSlug || !actingUserId) {
  console.error("Missing required envs: LIVE_DEAL_ROOM_AUTOMATION_BASE_URL or NEXT_PUBLIC_APP_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, LIVE_DEAL_ROOM_AUTOMATION_SMOKE_TENANT_SLUG, LIVE_DEAL_ROOM_AUTOMATION_SMOKE_ACTING_USER_ID");
  process.exit(1);
}

async function createAutomationFixture(db: ReturnType<typeof createAdminClient>) {
  const { data: tenant, error: tenantError } = await db
    .from("tenants")
    .select("id, slug, owner_user_id")
    .eq("slug", tenantSlug)
    .maybeSingle();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message || `Tenant ${tenantSlug} not found`);
  }

  const { data: member, error: memberError } = await db
    .from("tenant_members")
    .select("user_id")
    .eq("tenant_id", tenant.id)
    .eq("user_id", actingUserId)
    .maybeSingle();

  if (memberError) {
    throw new Error(memberError.message || "Failed to verify automation smoke acting user");
  }

  assert.ok(member || tenant.owner_user_id === actingUserId, `Acting user ${actingUserId} is not a member or owner of tenant ${tenantSlug}`);

  const { data: existing } = await db
    .from("automation_accounts")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("name", "automation-auth-smoke")
    .maybeSingle();

  if (existing) {
    await db.from("automation_api_keys").delete().eq("automation_account_id", existing.id);
    await db.from("automation_accounts").delete().eq("id", existing.id);
  }

  const { data: account, error: accountError } = await db
    .from("automation_accounts")
    .insert({
      tenant_id: tenant.id,
      name: "automation-auth-smoke",
      status: "active",
      acting_user_id: actingUserId,
      created_by: actingUserId,
    })
    .select("id")
    .single();

  if (accountError || !account) {
    throw new Error(accountError?.message || "Failed to create automation smoke account");
  }

  const key = createAutomationApiKeyMaterial();
  const { data: apiKey, error: apiKeyError } = await db
    .from("automation_api_keys")
    .insert({
      tenant_id: tenant.id,
      automation_account_id: account.id,
      name: "smoke",
      key_prefix: key.keyPrefix,
      key_hash: key.keyHash,
      scopes: ["rooms:read"],
    })
    .select("id")
    .single();

  if (apiKeyError || !apiKey) {
    throw new Error(apiKeyError?.message || "Failed to create automation smoke key");
  }

  return {
    tenantId: tenant.id,
    automationAccountId: account.id,
    automationApiKeyId: apiKey.id,
    rawToken: key.rawToken,
  };
}

function createAdminClient() {
  return createClient<Database>(supabaseUrl!, serviceRoleKey!);
}

async function callPing(token?: string) {
  const response = await fetch(`${baseUrl!.replace(/\/$/, "")}/api/automation/v1/ping`, {
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : {},
  });

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  return { response, body };
}

async function main() {
  const db = createAdminClient();
  const fixture = await createAutomationFixture(db);

  console.log("automation-auth-smoke: valid token");
  const valid = await callPing(fixture.rawToken);
  assert.equal(valid.response.status, 200, "Valid token should succeed");

  console.log("automation-auth-smoke: missing token");
  const missing = await callPing();
  assert.equal(missing.response.status, 401, "Missing token should fail");

  console.log("automation-auth-smoke: malformed token");
  const malformed = await callPing("not-a-real-token");
  assert.equal(malformed.response.status, 401, "Malformed token should fail");

  console.log("automation-auth-smoke: revoked token");
  await db
    .from("automation_api_keys")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", fixture.automationApiKeyId);
  const revoked = await callPing(fixture.rawToken);
  assert.equal(revoked.response.status, 401, "Revoked token should fail");

  await db.from("automation_api_keys").delete().eq("automation_account_id", fixture.automationAccountId);
  await db.from("automation_accounts").delete().eq("id", fixture.automationAccountId);

  console.log(JSON.stringify({
    ok: true,
    tenantId: fixture.tenantId,
    automationAccountId: fixture.automationAccountId,
  }, null, 2));
}

main().catch((error) => {
  console.error("automation-auth-smoke: failed");
  console.error(error);
  process.exit(1);
});
