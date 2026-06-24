import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { stableHash } from "@/lib/stable-json";

type IdempotencyRow = {
  tenant_id: string;
  route_key: string;
  idempotency_key: string;
  request_hash: string;
  response_status: number;
  response_body_json: unknown;
};

export function getIdempotencyKey(request: NextRequest) {
  const header = request.headers.get("idempotency-key");
  if (!header) return null;
  const trimmed = header.trim();
  return trimmed || null;
}

export function requireIdempotencyKey(request: NextRequest) {
  const key = getIdempotencyKey(request);
  if (key) return key;

  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Missing Idempotency-Key header",
        details: {
          fields: [
            {
              path: "headers.idempotency-key",
              issue: "required",
            },
          ],
        },
      },
    },
    { status: 400 },
  );
}

export function hashIdempotencyRequest(input: unknown) {
  return stableHash(input);
}

export async function findAutomationIdempotencyRecord(
  db: SupabaseClient,
  tenantId: string,
  routeKey: string,
  idempotencyKey: string,
) {
  const { data, error } = await db
    .from("automation_idempotency_keys")
    .select("tenant_id, route_key, idempotency_key, request_hash, response_status, response_body_json")
    .eq("tenant_id", tenantId)
    .eq("route_key", routeKey)
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load automation idempotency record");
  }

  return (data as IdempotencyRow | null) ?? null;
}

export async function storeAutomationIdempotencyRecord(
  db: SupabaseClient,
  args: {
    tenantId: string;
    routeKey: string;
    idempotencyKey: string;
    requestHash: string;
    responseStatus: number;
    responseBody: unknown;
  },
) {
  const { error } = await db
    .from("automation_idempotency_keys")
    .insert({
      tenant_id: args.tenantId,
      route_key: args.routeKey,
      idempotency_key: args.idempotencyKey,
      request_hash: args.requestHash,
      response_status: args.responseStatus,
      response_body_json: args.responseBody,
    });

  if (error) {
    throw new Error(error.message || "Failed to store automation idempotency record");
  }
}

export function buildAutomationIdempotencyReplayResponse(record: IdempotencyRow) {
  return NextResponse.json(record.response_body_json, {
    status: record.response_status,
    headers: {
      "x-idempotent-replay": "1",
    },
  });
}

export function buildAutomationIdempotencyConflictResponse() {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code: "IDEMPOTENCY_CONFLICT",
        message: "Idempotency key was already used with a different request payload",
      },
    },
    { status: 409 },
  );
}
