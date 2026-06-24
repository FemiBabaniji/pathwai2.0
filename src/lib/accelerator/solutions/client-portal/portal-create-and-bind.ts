import type { SupabaseClient } from "@supabase/supabase-js";
import type { TenantMembershipContext } from "@/lib/tenant/auth";
import { createTenantPortal, loadTenantPortal } from "@/lib/tenant/crud";
import type { AcceleratorConnectorBindingInput } from "@/lib/accelerator/state-engine";
import { bindClientPortalSolutionDraftToPortal } from "./draft-mutations";
import {
  assertMatchingClientPortalSolutionPortalCreateIntent,
  buildPortalCreateIntentSlug,
  createClientPortalSolutionPortalCreateIntent,
  loadClientPortalSolutionPortalCreateIntent,
  markClientPortalSolutionPortalCreateIntentCreated,
  markClientPortalSolutionPortalCreateIntentCreating,
  markClientPortalSolutionPortalCreateIntentFailed,
  type ClientPortalSolutionPortalCreateIntent,
} from "./portal-create-intent";
import { saveClientPortalSolutionDraftIfUnchanged } from "./repository";
import type { ClientPortalSolutionDraft } from "./types";

const PORTAL_CREATE_INTENT_STALE_MS = 10 * 60 * 1000;

export class ClientPortalSolutionPortalCreateAttemptError extends Error {
  readonly code = "CLIENT_PORTAL_SOLUTION_PORTAL_CREATE_ATTEMPT_FAILED";

  constructor(message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ClientPortalSolutionPortalCreateAttemptError";
  }
}

export function isClientPortalSolutionPortalCreateAttemptError(
  error: unknown,
): error is ClientPortalSolutionPortalCreateAttemptError {
  return error instanceof ClientPortalSolutionPortalCreateAttemptError
    || (
      Boolean(error)
      && typeof error === "object"
      && (error as { code?: unknown }).code === "CLIENT_PORTAL_SOLUTION_PORTAL_CREATE_ATTEMPT_FAILED"
    );
}

export async function createAndBindClientPortalSolutionPortal(args: {
  actorUserId: string;
  boundAt?: string | null;
  connectorBindings?: readonly AcceleratorConnectorBindingInput[] | null;
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  expectedUpdatedAt: string | null;
  idempotencyKey: string;
  portalDescription?: string | null;
  portalName?: string | null;
  portalSlug?: string | null;
  tenantContext: Pick<TenantMembershipContext, "tenant" | "user">;
}) {
  if (args.draft.status !== "draft" && args.draft.status !== "validated") {
    throw new Error("Only draft or validated solutions can create and bind a portal.");
  }
  if (args.expectedUpdatedAt !== (args.draft.updatedAt ?? null)) {
    throw new Error("Portal creation expectedUpdatedAt does not match the current solution version.");
  }

  const portalName = args.portalName ?? args.draft.title;
  const portalSlug = args.portalSlug ?? buildPortalCreateIntentSlug(args.draft.solutionSlug, args.idempotencyKey);
  const portal = await resolveOrCreatePortal({
    actorUserId: args.actorUserId,
    db: args.db,
    draft: args.draft,
    idempotencyKey: args.idempotencyKey,
    portalDescription: args.portalDescription,
    portalName,
    portalSlug,
    tenantContext: args.tenantContext,
  });
  const portalId = readRequiredString((portal as Record<string, unknown>).id, "portal id");
  const bound = bindClientPortalSolutionDraftToPortal({
    boundAt: args.boundAt,
    connectorBindings: args.connectorBindings ?? null,
    draft: args.draft,
    portalId,
  });
  const saved = await saveClientPortalSolutionDraftIfUnchanged({
    actorUserId: args.actorUserId,
    db: args.db,
    draft: bound,
    expectedStatus: args.draft.status,
    expectedUpdatedAt: args.expectedUpdatedAt,
  });

  return {
    portal,
    portalId,
    solution: saved,
  } as const;
}

async function resolveOrCreatePortal(args: {
  actorUserId: string;
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  idempotencyKey: string;
  portalDescription?: string | null;
  portalName: string;
  portalSlug: string;
  tenantContext: Pick<TenantMembershipContext, "tenant" | "user">;
}) {
  if (args.draft.portalId) {
    const existingPortal = await loadTenantPortal(args.db, args.tenantContext.tenant.id, args.draft.portalId);
    if (!existingPortal) throw new Error("Bound portal no longer belongs to this tenant.");
    return existingPortal;
  }

  const existingIntent = await loadClientPortalSolutionPortalCreateIntent({
    db: args.db,
    solutionId: args.draft.solutionId,
    tenantId: args.tenantContext.tenant.id,
  });
  if (existingIntent) {
    return resolvePortalFromIntent({ ...args, intent: existingIntent });
  }

  const createdIntent = await createClientPortalSolutionPortalCreateIntent({
    actorUserId: args.actorUserId,
    db: args.db,
    idempotencyKey: args.idempotencyKey,
    portalName: args.portalName,
    portalSlug: args.portalSlug,
    solutionId: args.draft.solutionId,
    solutionSlug: args.draft.solutionSlug,
    tenantId: args.tenantContext.tenant.id,
  });
  if (!createdIntent.created && createdIntent.intent) {
    return resolvePortalFromIntent({ ...args, intent: createdIntent.intent });
  }
  return createPortalForIntent({
    ...args,
    expectedIntentUpdatedAt: createdIntent.intent?.updatedAt ?? null,
  });
}

async function resolvePortalFromIntent(args: {
  actorUserId: string;
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  idempotencyKey: string;
  intent: ClientPortalSolutionPortalCreateIntent;
  portalDescription?: string | null;
  portalName: string;
  portalSlug: string;
  tenantContext: Pick<TenantMembershipContext, "tenant" | "user">;
}) {
  assertMatchingClientPortalSolutionPortalCreateIntent(args.intent, args.idempotencyKey);
  const existingPortal = await loadPortalForIntent(args);
  if (existingPortal) {
    const portalId = readRequiredString((existingPortal as Record<string, unknown>).id, "portal id");
    await markClientPortalSolutionPortalCreateIntentCreated({
      db: args.db,
      portalId,
      portalSlug: readString((existingPortal as Record<string, unknown>).slug) ?? args.intent.portalSlug,
      solutionId: args.draft.solutionId,
      tenantId: args.tenantContext.tenant.id,
    });
    return existingPortal;
  }
  if (args.intent.status === "creating") {
    if (!isStalePortalCreateIntent(args.intent)) {
      throw new Error("Portal creation for this solution is already in progress. Retry after the existing create intent completes.");
    }
    const leaseUpdatedAt = new Date().toISOString();
    const claimed = await markClientPortalSolutionPortalCreateIntentCreating({
      actorUserId: args.actorUserId,
      db: args.db,
      expectedStatus: "creating",
      expectedUpdatedAt: args.intent.updatedAt,
      leaseUpdatedAt,
      portalName: args.intent.portalName,
      portalSlug: args.intent.portalSlug,
      solutionId: args.draft.solutionId,
      tenantId: args.tenantContext.tenant.id,
    });
    if (!claimed) {
      throw new Error("Portal creation for this solution is already in progress. Retry after the existing create intent completes.");
    }
    return createPortalForIntent({
      ...args,
      expectedIntentUpdatedAt: leaseUpdatedAt,
      portalName: args.intent.portalName,
      portalSlug: args.intent.portalSlug,
    });
  }
  if (args.intent.status === "created") {
    throw new Error("Portal create intent references a portal that no longer belongs to this tenant. Repair the solution binding before publishing.");
  }
  const leaseUpdatedAt = new Date().toISOString();
  const claimed = await markClientPortalSolutionPortalCreateIntentCreating({
    actorUserId: args.actorUserId,
    db: args.db,
    expectedStatus: "failed",
    expectedUpdatedAt: args.intent.updatedAt,
    leaseUpdatedAt,
    portalName: args.portalName,
    portalSlug: args.portalSlug,
    solutionId: args.draft.solutionId,
    tenantId: args.tenantContext.tenant.id,
  });
  if (!claimed) {
    throw new Error("Portal creation for this solution is already in progress. Retry after the existing create intent completes.");
  }
  return createPortalForIntent({ ...args, expectedIntentUpdatedAt: leaseUpdatedAt });
}

function isStalePortalCreateIntent(intent: ClientPortalSolutionPortalCreateIntent) {
  const updatedAt = intent.updatedAt ? Date.parse(intent.updatedAt) : NaN;
  return Number.isFinite(updatedAt) && Date.now() - updatedAt > PORTAL_CREATE_INTENT_STALE_MS;
}

async function loadPortalForIntent(args: {
  db: SupabaseClient;
  intent: ClientPortalSolutionPortalCreateIntent;
  tenantContext: Pick<TenantMembershipContext, "tenant" | "user">;
}) {
  return args.intent.portalId
    ? await loadTenantPortal(args.db, args.tenantContext.tenant.id, args.intent.portalId)
    : null;
}

async function createPortalForIntent(args: {
  actorUserId: string;
  db: SupabaseClient;
  draft: ClientPortalSolutionDraft;
  expectedIntentUpdatedAt: string | null;
  portalDescription?: string | null;
  portalName: string;
  portalSlug: string;
  tenantContext: Pick<TenantMembershipContext, "tenant" | "user">;
}) {
  let createdPortalId: string | null = null;
  let createdPortalSlug: string | null = null;
  try {
    const portal = await createTenantPortal({
      db: args.db,
      context: args.tenantContext,
      name: args.portalName,
      slug: args.portalSlug,
      description: args.portalDescription ?? `Generated from Super Admin solution: ${args.draft.title}`,
      source: "super_admin_solution_portal_create",
    });
    const portalRecord = portal as Record<string, unknown>;
    const portalId = readRequiredString(portalRecord.id, "created portal id");
    const portalSlug = readString(portalRecord.slug) ?? args.portalSlug;
    createdPortalId = portalId;
    createdPortalSlug = portalSlug;
    const marked = await markClientPortalSolutionPortalCreateIntentCreated({
      db: args.db,
      expectedStatus: "creating",
      expectedUpdatedAt: args.expectedIntentUpdatedAt,
      portalId,
      portalSlug,
      solutionId: args.draft.solutionId,
      tenantId: args.tenantContext.tenant.id,
    });
    if (!marked) {
      await deleteSupersededCreatedPortal({
        db: args.db,
        portalId,
        tenantId: args.tenantContext.tenant.id,
      });
      throw new Error("Portal create intent lease changed before the created portal could be recorded. Retry with the active create intent.");
    }
    return portal;
  } catch (error) {
    await markClientPortalSolutionPortalCreateIntentFailed({
      db: args.db,
      errorMessage: error instanceof Error ? error.message : "Portal creation failed.",
      expectedStatus: "creating",
      expectedUpdatedAt: args.expectedIntentUpdatedAt,
      portalId: createdPortalId,
      portalSlug: createdPortalSlug,
      solutionId: args.draft.solutionId,
      tenantId: args.tenantContext.tenant.id,
    });
    throw new ClientPortalSolutionPortalCreateAttemptError(
      error instanceof Error ? error.message : "Portal creation failed.",
      { cause: error },
    );
  }
}

async function deleteSupersededCreatedPortal(args: {
  db: SupabaseClient;
  portalId: string;
  tenantId: string;
}) {
  const { error } = await args.db
    .from("engagements")
    .delete()
    .eq("tenant_id", args.tenantId)
    .eq("id", args.portalId)
    .eq("source", "super_admin_solution_portal_create");
  if (error) {
    throw new Error(error.message || "Failed to clean up superseded portal create attempt.");
  }
}

function readRequiredString(value: unknown, label: string) {
  const stringValue = readString(value);
  if (!stringValue) throw new Error(`${label} is required.`);
  return stringValue;
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}
