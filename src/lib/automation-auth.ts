import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import {
  hashAutomationApiKey,
  parseAutomationBearerToken,
  timingSafeEqualString,
} from "./automation-auth-crypto";
export {
  createAutomationApiKeyMaterial,
  decryptAutomationWebhookSecret,
  encryptAutomationWebhookSecret,
} from "./automation-auth-crypto";

export const AUTOMATION_SCOPES = [
  "rooms:write",
  "rooms:read",
  "observations:write",
  "signals:read",
  "documents:write",
  "documents:read",
  "webhooks:write",
  "webhooks:read",
  "stages:promote",
] as const;

export type AutomationScope = typeof AUTOMATION_SCOPES[number];

type AutomationApiKeyRow = {
  id: string;
  tenant_id: string;
  automation_account_id: string;
  key_hash: string;
  scopes: string[] | null;
  revoked_at: string | null;
  automation_accounts?: {
    status?: string | null;
    acting_user_id?: string | null;
  } | null;
};

export type AutomationAuthContext = {
  db: SupabaseClient;
  tenantId: string;
  automationAccountId: string;
  automationApiKeyId: string;
  actingUserId: string;
  scopes: AutomationScope[];
  rawToken: string;
};

export type AutomationAuthResult =
  | { success: true; context: AutomationAuthContext }
  | { success: false; response: NextResponse };
function getAutomationDb() {
  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Supabase service role client is not configured");
  }
  return db;
}

function unauthorized(message = "Automation authentication required") {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "UNAUTHORIZED",
        message,
      },
    },
    { status: 401 },
  );
}

function forbidden(message = "Missing required automation scope") {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "FORBIDDEN",
        message,
      },
    },
    { status: 403 },
  );
}

function normalizeScopes(value: string[] | null | undefined): AutomationScope[] {
  if (!Array.isArray(value)) return [];
  return value.filter((scope): scope is AutomationScope => (
    AUTOMATION_SCOPES.includes(scope as AutomationScope)
  ));
}

export async function requireAutomationAuth(
  request: NextRequest,
  requiredScopes: AutomationScope[] = [],
): Promise<AutomationAuthResult> {
  const token = parseAutomationBearerToken(request);
  if (!token) {
    return {
      success: false,
      response: unauthorized(),
    };
  }

  let db: SupabaseClient;
  try {
    db = getAutomationDb();
  } catch (error) {
    console.error("Automation DB configuration error:", error);
    return {
      success: false,
      response: NextResponse.json(
        {
          ok: false,
          error: {
            code: "INTERNAL_ERROR",
            message: "Automation auth is not configured",
          },
        },
        { status: 500 },
      ),
    };
  }

  const { data, error } = await db
    .from("automation_api_keys")
    .select("id, tenant_id, automation_account_id, key_hash, scopes, revoked_at, automation_accounts(status, acting_user_id)")
    .eq("key_prefix", token.keyPrefix)
    .maybeSingle();

  if (error) {
    console.error("Automation API key lookup failed:", error);
    return {
      success: false,
      response: unauthorized("Invalid automation credentials"),
    };
  }

  const row = data as AutomationApiKeyRow | null;
  if (!row || row.revoked_at) {
    return {
      success: false,
      response: unauthorized("Invalid automation credentials"),
    };
  }

  const computedHash = hashAutomationApiKey(token.rawToken);
  if (!timingSafeEqualString(row.key_hash, computedHash)) {
    return {
      success: false,
      response: unauthorized("Invalid automation credentials"),
    };
  }

  if (row.automation_accounts?.status !== "active" || !row.automation_accounts.acting_user_id) {
    return {
      success: false,
      response: unauthorized("Automation account is disabled"),
    };
  }

  const scopes = normalizeScopes(row.scopes);
  const missingScopes = requiredScopes.filter((scope) => !scopes.includes(scope));
  if (missingScopes.length > 0) {
    return {
      success: false,
      response: forbidden(`Missing required automation scope: ${missingScopes.join(", ")}`),
    };
  }

  const { error: touchError } = await db
    .from("automation_api_keys")
    .update({ last_used_at: new Date().toISOString() })
    .eq("id", row.id);

  if (touchError) {
    console.error("Failed to update automation API key last_used_at:", touchError);
  }

  return {
    success: true,
    context: {
      db,
      tenantId: row.tenant_id,
      automationAccountId: row.automation_account_id,
      automationApiKeyId: row.id,
      actingUserId: row.automation_accounts.acting_user_id,
      scopes,
      rawToken: token.rawToken,
    },
  };
}

export async function requireAutomationRoomAccess(
  db: SupabaseClient,
  tenantId: string,
  roomId: string,
) {
  const { data, error } = await db
    .from("engagements")
    .select("id, tenant_id, slug, name, phase")
    .eq("id", roomId)
    .eq("tenant_id", tenantId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to verify automation room access");
  }

  return data ?? null;
}
