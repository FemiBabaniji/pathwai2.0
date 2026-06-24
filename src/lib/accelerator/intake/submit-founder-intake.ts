import { createHash } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import type { AcceleratorIntakePayload } from "@/lib/accelerator/intake/mapping";
import {
  upsertAcceleratorPortalIntakeReview,
  type AcceleratorPortalIntakeReviewStatus,
} from "@/lib/accelerator/intake-review";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import {
  listLowSignalFounderIntakeFieldsForProfile,
  listMissingFounderIntakeFieldsForProfile,
  mapAcceleratorIntakePayloadToPatchForProfile,
  resolveAcceleratorTenantProductConfig,
  resolveAcceleratorIntakeMappingProfileFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  loadPublishedAcceleratorTemplateRowForTenant,
} from "@/lib/accelerator/template-assistant/service";
import {
  buildUpdatedAcceleratorPortalState,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import {
  buildFounderPortalReadyState,
  recordFounderPortalReadyEvents,
  type FounderPortalReadySource,
  type FounderPortalReadyState,
} from "@/lib/accelerator/intake/founder-portal-ready";
import { requestTenantIndexRefresh } from "@/lib/accelerator/background-jobs/request-tenant-index-refresh";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { isLowSignalFounderIntakeText } from "@/lib/accelerator/intake/quality";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { buildPortalUrl, createTenantPortal } from "@/lib/tenant/crud";
import {
  resolveTenantByHostname,
  resolveTenantBySlug,
  resolveTenantPrimaryUserId,
} from "@/lib/tenant/resolve";
import { getSuggestedTenantHostname } from "@/lib/tenant/url";

type JsonRecord = Record<string, unknown>;

export const DEFAULT_FOUNDER_INTAKE_SOURCE_KIND = "intake_form";
export const DEFAULT_FOUNDER_INTAKE_PROVIDER = "coarray_accelerator_founder_intake";
export const DEFAULT_FOUNDER_INTAKE_PORTAL_SOURCE = "accelerator_founder_intake";
export const INTERNAL_INTAKE_METADATA_KEY = "_coarrayIntakeMeta";

type DemoAdminClient = NonNullable<ReturnType<typeof getDemoAdminClient>>;

type ResolvedFounderIntakeTenant = {
  id: string;
  slug: string;
  name: string;
  ownerUserId: string | null;
  status: string | null;
  hostname: string;
  domainKind: string | null;
  isPrimary: boolean;
};

export type FounderIntakeSeedMetadata = {
  seedKind: string;
  batchId?: string | null;
  founderDemoId?: string | null;
  founderIndex?: number | null;
  founderCount?: number | null;
  cohortLabel?: string | null;
  generatedAt?: string | null;
};

export type SubmitFounderIntakeArgs = {
  payload: AcceleratorIntakePayload & JsonRecord;
  requestedTenantSlug?: string | null;
  hostname?: string | null;
  currentHost?: string | null;
  db?: DemoAdminClient | null;
  portalSource?: string | null;
  sourceKind?: string | null;
  provider?: string | null;
  portalReadySource?: FounderPortalReadySource;
  initialIntakeReviewStatus?: AcceleratorPortalIntakeReviewStatus | null;
  sourceConfig?: JsonRecord | null;
  sourceMetadata?: JsonRecord | null;
  seedMetadata?: FounderIntakeSeedMetadata | null;
};

export type SubmitFounderIntakeResult = {
  engagementId: string;
  portalSlug: string | null;
  portalToken: string | null;
  portalUrl: string;
  observationId: string;
  portalReady: FounderPortalReadyState;
};

export class FounderIntakeSubmissionError extends Error {
  status: number;
  response: Record<string, unknown>;

  constructor(status: number, response: Record<string, unknown>) {
    super(typeof response.error === "string" ? response.error : "Founder intake submission failed");
    this.status = status;
    this.response = response;
  }
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function buildFounderName(body: AcceleratorIntakePayload) {
  const derived = [readString(body.firstName), readString(body.lastName)]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .trim();

  return (readString(body.founderName) ?? derived) || "Founder";
}

function buildDerivedIdentityLowSignalFields(args: {
  founderName: string;
  startupName: string;
}) {
  const fields: string[] = [];

  if (isLowSignalFounderIntakeText(args.founderName)) {
    fields.push("founderName");
  }

  if (isLowSignalFounderIntakeText(args.startupName)) {
    fields.push("startupName");
  }

  return fields;
}

function resolveInitialIntakeReviewStatus(args: {
  reviewBeforePublish: boolean;
  override?: AcceleratorPortalIntakeReviewStatus | null;
}) {
  if (
    args.override === "approved"
    || args.override === "pending"
    || args.override === "needs_changes"
    || args.override === "rejected"
  ) {
    return args.override;
  }

  return args.reviewBeforePublish ? "pending" : "approved";
}

function asTenantRecord(value: unknown): ResolvedFounderIntakeTenant | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const id = readString(record.id);
  const slug = readString(record.slug);
  if (!id || !slug) return null;
  return {
    id,
    slug,
    name: readString(record.name) ?? slug,
    ownerUserId: readString(record.ownerUserId),
    status: readString(record.status),
    hostname: readString(record.hostname) ?? getSuggestedTenantHostname(slug),
    domainKind: readString(record.domainKind),
    isPrimary: Boolean(record.isPrimary),
  };
}

async function resolveFounderIntakeTenant(args: {
  requestedTenantSlug?: string | null;
  hostname?: string | null;
}) {
  const requestedSlug = readString(args.requestedTenantSlug)?.toLowerCase() ?? null;
  if (requestedSlug) {
    return asTenantRecord(await resolveTenantBySlug(requestedSlug));
  }

  const hostname = readString(args.hostname);
  if (hostname) {
    const tenant = asTenantRecord(await resolveTenantByHostname(hostname));
    if (tenant) return tenant;
  }

  return null;
}

async function loadPortfolioFleetId(db: DemoAdminClient, tenantId: string) {
  const { data, error } = await db
    .from("fleets")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("slug", "portfolio")
    .maybeSingle();

  if (error) {
    console.error("[founder-intake] fleet lookup error:", error);
    return null;
  }

  return typeof data?.id === "string" ? data.id : null;
}

async function loadReviewerUser(db: DemoAdminClient, userId: string): Promise<User | null> {
  const result = await db.auth.admin.getUserById(userId);
  if (result.error) {
    console.error("[founder-intake] reviewer lookup error:", result.error);
    return null;
  }
  return result.data.user ?? null;
}

function buildInternalIntakeMetadata(args: {
  sourceMetadata?: JsonRecord | null;
  seedMetadata?: FounderIntakeSeedMetadata | null;
}) {
  const metadata: JsonRecord = {};

  if (args.sourceMetadata && Object.keys(args.sourceMetadata).length > 0) {
    metadata.source = args.sourceMetadata;
  }

  if (args.seedMetadata && Object.keys(args.seedMetadata).length > 0) {
    metadata.seed = args.seedMetadata;
  }

  return Object.keys(metadata).length > 0 ? metadata : null;
}

function buildObservationSourceConfig(args: {
  sourceConfig?: JsonRecord | null;
  internalMetadata?: JsonRecord | null;
}) {
  return {
    channel: "public_founder_intake",
    ...(args.sourceConfig ?? {}),
    ...(args.internalMetadata ? { intakeMetadata: args.internalMetadata } : {}),
  } satisfies JsonRecord;
}

function buildRawObservationPayload(args: {
  payload: AcceleratorIntakePayload & JsonRecord;
  internalMetadata?: JsonRecord | null;
}) {
  if (!args.internalMetadata) {
    return args.payload;
  }

  return {
    ...args.payload,
    [INTERNAL_INTAKE_METADATA_KEY]: args.internalMetadata,
  } satisfies JsonRecord;
}

function buildSubmissionError(status: number, response: Record<string, unknown>): never {
  throw new FounderIntakeSubmissionError(status, response);
}

export async function submitFounderIntake(args: SubmitFounderIntakeArgs): Promise<SubmitFounderIntakeResult> {
  const db = args.db ?? getDemoAdminClient();
  if (!db) {
    buildSubmissionError(500, { error: "Supabase service role not configured" });
  }

  const tenant = await resolveFounderIntakeTenant({
    requestedTenantSlug: args.requestedTenantSlug,
    hostname: args.hostname,
  });

  if (!tenant) {
    buildSubmissionError(404, {
      error: "This founder intake path is not provisioned for a live tenant.",
      code: "tenant_not_found",
    });
  }

  const vertical = await loadTenantVertical(db, tenant.id);
  if (vertical !== "accelerator") {
    buildSubmissionError(404, {
      error: "Tenant vertical does not expose founder intake",
      code: "tenant_not_accelerator",
    });
  }

  const loadedProductConfig = await loadAcceleratorTenantProductConfig({
    db,
    tenantId: tenant.id,
  });
  const productConfig = loadedProductConfig ?? resolveAcceleratorTenantProductConfig({
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    metadata: {
      vertical: "accelerator",
    },
    settings: null,
  });
  const intakeProfile = resolveAcceleratorIntakeMappingProfileFromConfig(productConfig);
  const missing = listMissingFounderIntakeFieldsForProfile(args.payload, intakeProfile);
  if (missing.length > 0) {
    buildSubmissionError(400, {
      error: "Missing required fields",
      code: "missing_required_fields",
      missing,
    });
  }

  const lowSignal = listLowSignalFounderIntakeFieldsForProfile(args.payload, intakeProfile);
  if (lowSignal.length > 0) {
    buildSubmissionError(422, {
      error: "Some required answers are too vague or look like placeholders. Please replace them with real founder and startup details.",
      code: "low_signal_fields",
      lowSignal,
    });
  }

  const reviewerUserId = await resolveTenantPrimaryUserId(db, tenant.id);
  if (!reviewerUserId) {
    buildSubmissionError(409, {
      error: "This intake path is blocked until a tenant reviewer is configured.",
      code: "tenant_reviewer_unconfigured",
    });
  }

  const founderName = buildFounderName(args.payload);
  const founderEmail = readString(args.payload.email) ?? readString(args.payload.founderEmail);
  const startupName = readString(args.payload.startupName) ?? readString(args.payload.companyName) ?? "Startup";
  const derivedIdentityLowSignal = buildDerivedIdentityLowSignalFields({
    founderName,
    startupName,
  });
  if (derivedIdentityLowSignal.length > 0) {
    buildSubmissionError(422, {
      error: "Some required answers are too vague or look like placeholders. Please replace them with real founder and startup details.",
      code: "low_signal_fields",
      lowSignal: [...new Set([...lowSignal, ...derivedIdentityLowSignal])],
    });
  }

  const [adminSettings, reviewerUser, templateRow, portfolioFleetId] = await Promise.all([
    loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId: tenant.id,
      tenantName: tenant.name,
    }),
    loadReviewerUser(db, reviewerUserId),
    loadPublishedAcceleratorTemplateRowForTenant(db, tenant.id),
    loadPortfolioFleetId(db, tenant.id),
  ]);

  if (!templateRow) {
    buildSubmissionError(409, {
      error: "No published startup portfolio template is available for this tenant",
      code: "template_not_published",
    });
  }

  const reviewerEmail = typeof reviewerUser?.email === "string" ? reviewerUser.email : null;
  const founderPortalParticipants = founderEmail
    ? [{
        name: founderName,
        email: founderEmail,
        role: "client_contact",
      }]
    : [];

  const portal = await createTenantPortal({
    db,
    context: {
      tenant,
      user: (reviewerUser ?? {
        id: reviewerUserId,
        email: reviewerEmail ?? undefined,
      }) as User,
    },
    name: startupName,
    clientName: startupName,
    clientIndustry: readString(args.payload.industryAffiliation),
    clientWebsite: readString(args.payload.companyWebsite) ?? readString(args.payload.website),
    clientTags: Array.isArray(args.payload.industryAffiliation)
      ? args.payload.industryAffiliation.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
      : null,
    fleetId: portfolioFleetId,
    initialPhase: "intake",
    source: readString(args.portalSource) ?? DEFAULT_FOUNDER_INTAKE_PORTAL_SOURCE,
    portalTemplateId: templateRow.id,
    portalTemplateVersionId: templateRow.active_published_version_id ?? null,
    ownerName: null,
    ownerEmail: reviewerEmail,
    participants: founderPortalParticipants,
  });

  const context = await loadAcceleratorPortalContext({
    db,
    tenantId: tenant.id,
    portalId: portal.id,
  });

  if (!context) {
    buildSubmissionError(500, {
      error: "Portal was created but accelerator context could not be loaded",
    });
  }

  const patch = mapAcceleratorIntakePayloadToPatchForProfile({
    ...args.payload,
    founderName,
    founderEmail,
    startupName,
    website: readString(args.payload.companyWebsite) ?? readString(args.payload.website),
  }, intakeProfile);
  const portalState = buildUpdatedAcceleratorPortalState({
    context,
    patch,
    portalName: startupName,
    updateSource: "founder_intake",
    tenantBranding: {
      tenantName: tenant.name ?? null,
    },
  });

  const { error: updateError } = await db
    .from("engagements")
    .update(buildFounderPortalStateUpdateColumns({
      portalState,
      portalName: startupName,
    }))
    .eq("tenant_id", tenant.id)
    .eq("id", portal.id);

  if (updateError) {
    console.error("[founder-intake] portal update error:", updateError);
    buildSubmissionError(500, { error: "Failed to persist founder intake" });
  }

  const internalMetadata = buildInternalIntakeMetadata({
    sourceMetadata: args.sourceMetadata,
    seedMetadata: args.seedMetadata,
  });
  const { data: source, error: sourceError } = await db
    .from("engagement_observation_sources")
    .insert({
      tenant_id: tenant.id,
      engagement_id: portal.id,
      source_kind: readString(args.sourceKind) ?? DEFAULT_FOUNDER_INTAKE_SOURCE_KIND,
      provider: readString(args.provider) ?? DEFAULT_FOUNDER_INTAKE_PROVIDER,
      status: "active",
      config_json: buildObservationSourceConfig({
        sourceConfig: args.sourceConfig,
        internalMetadata,
      }),
    })
    .select("id")
    .single();
  if (sourceError || !source) {
    console.error("[founder-intake] source insert failed", sourceError);
    buildSubmissionError(500, { error: "Failed to create observation source" });
  }

  const { data: consent, error: consentError } = await db
    .from("consent_grants")
    .insert({
      tenant_id: tenant.id,
      engagement_id: portal.id,
      source_kind: readString(args.sourceKind) ?? DEFAULT_FOUNDER_INTAKE_SOURCE_KIND,
      status: "active",
      scope_json: { fields: Object.keys(args.payload), purpose: "accelerator_founder_profile" },
    })
    .select("id")
    .single();
  if (consentError || !consent) {
    console.error("[founder-intake] consent insert failed", consentError);
    buildSubmissionError(500, { error: "Failed to create consent grant" });
  }

  const rawObservationPayload = buildRawObservationPayload({
    payload: args.payload,
    internalMetadata,
  });
  const rawContentHash = createHash("sha256").update(JSON.stringify(rawObservationPayload)).digest("hex");
  const { data: observation, error: observationError } = await db
    .from("raw_observations")
    .insert({
      tenant_id: tenant.id,
      engagement_id: portal.id,
      source_id: source.id,
      consent_grant_id: consent.id,
      observation_type: "intake_form_submission",
      provider: readString(args.provider) ?? DEFAULT_FOUNDER_INTAKE_PROVIDER,
      occurred_at: new Date().toISOString(),
      raw_content_json: rawObservationPayload,
      raw_content_hash: rawContentHash,
      status: "received",
    })
    .select("id")
    .single();
  if (observationError || !observation) {
    console.error("[founder-intake] observation insert failed", observationError);
    buildSubmissionError(500, { error: "Failed to persist intake observation" });
  }

  const intakeEventPayload: JsonRecord = {
    startupName,
    founderName,
    founderEmail,
    cohort: readString(args.payload.cohortAcceptedInto),
    observationId: observation.id,
    templateVersionId: templateRow.active_published_version_id ?? null,
  };
  if (internalMetadata) {
    intakeEventPayload.intakeMetadata = internalMetadata;
  }

  const { data: intakeEventId } = await db.rpc("insert_engagement_event", {
    p_engagement_id: portal.id,
    p_event_type: "accelerator_founder_intake_received",
    p_payload: intakeEventPayload,
    p_actor_id: reviewerUserId,
    p_actor_type: "user",
    p_automation_account_id: null,
  });

  const initialIntakeReviewStatus = resolveInitialIntakeReviewStatus({
    reviewBeforePublish: adminSettings.reviewBeforePublish,
    override: args.initialIntakeReviewStatus ?? null,
  });
  const intakeReview = await upsertAcceleratorPortalIntakeReview({
    db,
    tenantId: tenant.id,
    portalId: portal.id,
    status: initialIntakeReviewStatus,
    actorUserId: reviewerUserId,
    sourceKind: readString(args.sourceKind) ?? DEFAULT_FOUNDER_INTAKE_SOURCE_KIND,
    sourceRecordId: observation.id,
    lastSyncedAt: new Date().toISOString(),
    metadata: {
      startupName,
      founderName,
      founderEmail,
      observationId: observation.id,
      templateVersionId: templateRow.active_published_version_id ?? null,
      ...(internalMetadata ? { intakeMetadata: internalMetadata } : {}),
    },
  });
  await db.rpc("insert_engagement_event", {
    p_engagement_id: portal.id,
    p_event_type: intakeReview.status === "approved"
      ? "accelerator_founder_intake_review_approved"
      : "accelerator_founder_intake_review_requested",
    p_payload: {
      status: intakeReview.status,
      sourceKind: intakeReview.sourceKind,
      sourceRecordId: intakeReview.sourceRecordId,
      startupName,
      founderName,
      founderEmail,
      observationId: observation.id,
    },
    p_actor_id: reviewerUserId,
    p_actor_type: "user",
    p_automation_account_id: null,
  });

  await requestTenantIndexRefresh({
    db,
    tenantId: tenant.id,
    portalId: portal.id,
    reason: "accelerator_founder_intake_received",
    triggerEventType: "accelerator_founder_intake_received",
    idempotencyKey: `accelerator.tenant-index.refresh:${portal.id}:${typeof intakeEventId === "string" ? intakeEventId : "founder-intake"}`,
  });

  const portalRecord = portal as Record<string, unknown>;
  const shareToken = readString(portalRecord.share_token) ?? readString(portalRecord.shareToken);
  const portalHostname = tenant.hostname ?? getSuggestedTenantHostname(tenant.slug);
  const portalUrl = buildPortalUrl(
    portalHostname,
    typeof portal.slug === "string" ? portal.slug : startupName,
    shareToken,
    args.currentHost ?? null,
  );
  const portalReady = buildFounderPortalReadyState({
    founderName,
    founderEmail,
    startupName,
    portalUrl,
    portalSlug: typeof portal.slug === "string" ? portal.slug : null,
    portalToken: shareToken,
    source: args.portalReadySource ?? "public_founder_intake",
    status: "delivered_in_app",
    terminologyProfileKey: productConfig.terminologyProfileKey,
  });

  await recordFounderPortalReadyEvents({
    db,
    portalId: portal.id,
    actorId: reviewerUserId,
    actorType: "user",
    founderName,
    founderEmail,
    startupName,
    observationId: observation.id,
    templateVersionId: templateRow.active_published_version_id ?? null,
    mode: "created",
    portalReady,
  });

  return {
    engagementId: portal.id,
    portalSlug: typeof portal.slug === "string" ? portal.slug : null,
    portalToken: shareToken,
    portalUrl,
    observationId: observation.id,
    portalReady,
  };
}
