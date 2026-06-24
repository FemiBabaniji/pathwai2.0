import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/types";
import {
  AUTOMATION_SCOPES,
  createAutomationApiKeyMaterial,
} from "@/lib/automation-auth";
import { loadLocalEnvFiles } from "./_load-env";

loadLocalEnvFiles();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

type ParsedArgs = {
  tenantSlug: string;
  name: string;
  actingUserId: string;
  scopes: string[];
};

function parseArgs(argv: string[]): ParsedArgs {
  const result: Partial<ParsedArgs> = {};

  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    const next = argv[index + 1];

    if (current === "--tenant" && next) {
      result.tenantSlug = next.trim();
      index += 1;
      continue;
    }

    if (current === "--name" && next) {
      result.name = next.trim();
      index += 1;
      continue;
    }

    if (current === "--acting-user" && next) {
      result.actingUserId = next.trim();
      index += 1;
      continue;
    }

    if (current === "--scopes" && next) {
      result.scopes = next
        .split(",")
        .map((value) => value.trim())
        .filter(Boolean);
      index += 1;
    }
  }

  if (!result.tenantSlug || !result.name || !result.actingUserId) {
    throw new Error("Usage: tsx scripts/issue-automation-key.ts --tenant <slug> --name <name> --acting-user <user-id> [--scopes scope1,scope2]");
  }

  const scopes = (result.scopes ?? ["rooms:read"]).filter((scope) => AUTOMATION_SCOPES.includes(scope as typeof AUTOMATION_SCOPES[number]));
  if (scopes.length === 0) {
    throw new Error(`At least one valid scope is required. Valid scopes: ${AUTOMATION_SCOPES.join(", ")}`);
  }

  return {
    tenantSlug: result.tenantSlug,
    name: result.name,
    actingUserId: result.actingUserId,
    scopes,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const db = createClient<Database>(supabaseUrl!, serviceRoleKey!);

  const { data: tenant, error: tenantError } = await db
    .from("tenants")
    .select("id, slug, owner_user_id")
    .eq("slug", args.tenantSlug)
    .maybeSingle();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message || `Tenant ${args.tenantSlug} not found`);
  }

  const { data: member, error: memberError } = await db
    .from("tenant_members")
    .select("user_id")
    .eq("tenant_id", tenant.id)
    .eq("user_id", args.actingUserId)
    .maybeSingle();

  if (memberError) {
    throw new Error(memberError.message || "Failed to verify acting user");
  }

  const isTenantOwner = tenant.owner_user_id === args.actingUserId;
  assert.ok(member || isTenantOwner, `Acting user ${args.actingUserId} is not a member or owner of tenant ${args.tenantSlug}`);

  const { data: existingAccount } = await db
    .from("automation_accounts")
    .select("id")
    .eq("tenant_id", tenant.id)
    .eq("name", args.name)
    .maybeSingle();

  const automationAccountId = existingAccount?.id ?? null;

  const { data: account, error: accountError } = automationAccountId
    ? await db
        .from("automation_accounts")
        .update({
          status: "active",
          acting_user_id: args.actingUserId,
        })
        .eq("id", automationAccountId)
        .select("id")
        .single()
    : await db
        .from("automation_accounts")
        .insert({
          tenant_id: tenant.id,
          name: args.name,
          status: "active",
          acting_user_id: args.actingUserId,
          created_by: args.actingUserId,
        })
        .select("id")
        .single();

  if (accountError || !account) {
    throw new Error(accountError?.message || "Failed to create automation account");
  }

  const keyMaterial = createAutomationApiKeyMaterial();
  const { data: apiKey, error: keyError } = await db
    .from("automation_api_keys")
    .insert({
      tenant_id: tenant.id,
      automation_account_id: account.id,
      name: "default",
      key_prefix: keyMaterial.keyPrefix,
      key_hash: keyMaterial.keyHash,
      scopes: args.scopes,
    })
    .select("id")
    .single();

  if (keyError || !apiKey) {
    throw new Error(keyError?.message || "Failed to create automation API key");
  }

  console.log(JSON.stringify({
    ok: true,
    tenantId: tenant.id,
    tenantSlug: tenant.slug,
    automationAccountId: account.id,
    automationApiKeyId: apiKey.id,
    scopes: args.scopes,
    token: keyMaterial.rawToken,
    note: "Store this token now. It will not be shown again.",
  }, null, 2));
}

main().catch((error) => {
  console.error("issue-automation-key: failed");
  console.error(error);
  process.exit(1);
});
