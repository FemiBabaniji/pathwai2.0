import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  BfnTenantIntakeError,
  loadBfnTenantIntakeAutomationConfig,
  processBfnTenantIntakeWebhook,
} from "@/lib/accelerator/bfn/tenant-intake-automation";
import { getLogger, serializeError, withRequestObservability } from "@/lib/observability/logger";
import { getDemoAdminClient } from "@/lib/supabase/admin";

function readProvidedSecret(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim();
  }

  return request.headers.get("x-airtable-webhook-secret")
    ?? request.headers.get("x-airtable-intake-secret")
    ?? request.headers.get("x-bfn-airtable-webhook-secret");
}

function isAuthorized(request: NextRequest, expectedSecret: string) {
  const providedSecret = readProvidedSecret(request);
  if (!providedSecret) {
    return false;
  }

  const expected = Buffer.from(expectedSecret);
  const provided = Buffer.from(providedSecret);
  return expected.length === provided.length && timingSafeEqual(expected, provided);
}

function responseStatusForResult(status: string) {
  if (status === "provisioned") return 201;
  if (status === "needs_review") return 422;
  if (status === "in_progress") return 202;
  return 200;
}

export async function POST(request: NextRequest) {
  return withRequestObservability(
    {
      headers: request.headers,
      route: "/api/webhooks/airtable/tenant-intake",
    },
    async () => {
      const logger = getLogger({ component: "bfn.tenant-intake.route" });

      let config;
      try {
        config = loadBfnTenantIntakeAutomationConfig();
      } catch (error) {
        const status = error instanceof BfnTenantIntakeError ? error.status : 500;
        logger.error({ err: serializeError(error) }, "BFN tenant intake webhook config error");
        return NextResponse.json(
          {
            error: error instanceof Error ? error.message : "BFN tenant intake webhook is not configured",
          },
          { status },
        );
      }

      if (!isAuthorized(request, config.webhookSecret)) {
        return NextResponse.json({ error: "Invalid Airtable tenant intake webhook secret" }, { status: 401 });
      }

      const db = getDemoAdminClient();
      if (!db) {
        return NextResponse.json({ error: "Supabase service role not configured" }, { status: 500 });
      }

      let body: Record<string, unknown>;
      try {
        body = await request.json() as Record<string, unknown>;
      } catch {
        return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
      }

      try {
        const result = await processBfnTenantIntakeWebhook({
          db,
          body,
          config,
          logger,
        });

        return NextResponse.json(result, { status: responseStatusForResult(result.status) });
      } catch (error) {
        const status = error instanceof BfnTenantIntakeError ? error.status : 500;
        logger.error({ err: serializeError(error) }, "BFN tenant intake webhook failed");
        return NextResponse.json(
          {
            error: error instanceof Error ? error.message : "Failed to process BFN tenant intake webhook",
            code: error instanceof BfnTenantIntakeError ? error.code : "bfn_tenant_intake_failed",
          },
          { status },
        );
      }
    },
  );
}
