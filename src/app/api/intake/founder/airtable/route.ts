import { NextResponse, type NextRequest } from "next/server";
import { createHash, timingSafeEqual } from "node:crypto";
import type { User } from "@supabase/supabase-js";
import {
  mapAirtableFounderRecordToPayload,
  parseAirtableFounderRecordEnvelope,
} from "@/lib/accelerator/intake/airtable";
import {
  type AcceleratorIntakePayload,
} from "@/lib/accelerator/intake/mapping";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import {
  loadPublishedAcceleratorTemplateRowForTenant,
} from "@/lib/accelerator/template-assistant/service";
import {
  buildUpdatedAcceleratorPortalState,
  loadAcceleratorPortalContext,
} from "@/lib/accelerator/update-packet/service";
import {
  buildDefaultAcceleratorQuestionnaireTemplates,
  loadAcceleratorQuestionnaireTemplates,
  mergeAcceleratorQuestionnaireTemplatesWithDefaults,
  mergeAcceleratorSourceMappingProfileWithQuestionnaireTemplate,
  selectLivePublicIntakeQuestionnaireTemplate,
} from "@/lib/accelerator/questionnaire-templates";
import {
  buildFounderPortalReadyState,
  recordFounderPortalReadyEvents,
} from "@/lib/accelerator/intake/founder-portal-ready";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import { upsertAcceleratorPortalIntakeReview } from "@/lib/accelerator/intake-review";
import { requestTenantIndexRefresh } from "@/lib/accelerator/background-jobs/request-tenant-index-refresh";
import {
  listLowSignalFounderIntakeFieldsForProfile,
  listMissingFounderIntakeFieldsForProfile,
  mapAcceleratorIntakePayloadToPatchForProfile,
  resolveAcceleratorTenantProductConfig,
  resolveAcceleratorIntakeMappingProfileFromConfig,
  resolveAcceleratorSourceMappingProfileFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { buildFounderPortalStateUpdateColumns } from "@/lib/founder/published-runtime-repository";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { buildPortalUrl, createTenantPortal } from "@/lib/tenant/crud";
import { resolveTenantBySlug, resolveTenantPrimaryUserId } from "@/lib/tenant/resolve";

const SOURCE_KIND = "airtable_ingestion";
const PROVIDER = "airtable_founder_intake";
const SOURCE = "airtable_founder_ingestion";
const OBSERVATION_TYPE = "intake_form_submission";

type JsonRecord = Record<string, unknown>;
type DemoAdminClient = NonNullable<ReturnType<typeof getDemoAdminClient>>;
type TenantContext = NonNullable<Awaited<ReturnType<typeof resolveTenantBySlug>>>;
type ExistingPortalSummary = {
  id: string;
  slug: string | null;
  shareToken: string | null;
  name: string;
};
type ObservationSourceRow = {
  id: string;
  engagement_id: string;
  connection_ref?: string | null;
  config_json?: unknown;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function getProvidedSecret(request: NextRequest) {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith("Bearer ")) {
    return authorization.slice("Bearer ".length).trim();
  }

  return request.headers.get("x-airtable-ingestion-secret");
}

function isAuthorized(request: NextRequest) {
  const expected = process.env.AIRTABLE_INGESTION_SECRET;
  if (!expected) {
    return {
      ok: false as const,
      status: 500,
      message: "AIRTABLE_INGESTION_SECRET is not configured",
    };
  }

  const provided = getProvidedSecret(request);
  if (!provided) {
    return {
      ok: false as const,
      status: 401,
      message: "Missing Airtable ingestion secret",
    };
  }

  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);
  if (
    expectedBuffer.length !== providedBuffer.length
    || !timingSafeEqual(expectedBuffer, providedBuffer)
  ) {
    return {
      ok: false as const,
      status: 401,
      message: "Invalid Airtable ingestion secret",
    };
  }

  return { ok: true as const };
}

function buildFounderName(body: AcceleratorIntakePayload) {
  const derived = [readString(body.firstName), readString(body.lastName)]
    .filter((value): value is string => Boolean(value))
    .join(" ")
    .trim();

  return (readString(body.founderName) ?? derived) || "Founder";
}

function buildConnectionRef(args: {
  baseId: string | null;
  tableId: string | null;
  tableName: string | null;
  recordId: string;
}) {
  return [
    "airtable",
    args.baseId ?? "unknown-base",
    args.tableId ?? args.tableName ?? "unknown-table",
    args.recordId,
  ].join(":");
}

async function loadPortfolioFleetId(db: DemoAdminClient, tenantId: string) {
  const { data, error } = await db
    .from("fleets")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("slug", "portfolio")
    .maybeSingle();

  if (error) {
    console.error("[airtable-founder-ingestion] fleet lookup error:", error);
    return null;
  }

  return typeof data?.id === "string" ? data.id : null;
}

async function loadReviewerUser(db: DemoAdminClient, userId: string): Promise<User | null> {
  const result = await db.auth.admin.getUserById(userId);
  if (result.error) {
    console.error("[airtable-founder-ingestion] reviewer lookup error:", result.error);
    return null;
  }
  return result.data.user ?? null;
}

async function loadPortalSummary(db: DemoAdminClient, tenantId: string, portalId: string) {
  const { data, error } = await db
    .from("engagements")
    .select("id, slug, name, share_token")
    .eq("tenant_id", tenantId)
    .eq("id", portalId)
    .maybeSingle();

  if (error) {
    console.error("[airtable-founder-ingestion] portal summary lookup error:", error);
    return null;
  }
  if (!data || typeof data.id !== "string") return null;

  return {
    id: data.id,
    slug: readString((data as JsonRecord).slug),
    shareToken: readString((data as JsonRecord).share_token),
    name: readString((data as JsonRecord).name) ?? "Startup",
  } satisfies ExistingPortalSummary;
}

async function findPortalByConnectionRef(db: DemoAdminClient, tenantId: string, connectionRef: string) {
  const { data, error } = await db
    .from("engagement_observation_sources")
    .select("id, engagement_id, connection_ref, config_json")
    .eq("tenant_id", tenantId)
    .eq("source_kind", SOURCE_KIND)
    .eq("provider", PROVIDER)
    .eq("connection_ref", connectionRef)
    .maybeSingle();

  if (error) {
    console.error("[airtable-founder-ingestion] source lookup error:", error);
    return null;
  }

  const source = (data ?? null) as ObservationSourceRow | null;
  if (!source?.engagement_id) return null;

  const portal = await loadPortalSummary(db, tenantId, source.engagement_id);
  if (!portal) return null;

  return { portal, source };
}

async function findExistingFounderPortal(db: DemoAdminClient, tenantId: string, payload: AcceleratorIntakePayload) {
  const founderEmail = readString(payload.email) ?? readString(payload.founderEmail);
  if (founderEmail) {
    const { data, error } = await db
      .from("engagements")
      .select("id, slug, name, share_token")
      .eq("tenant_id", tenantId)
      .contains("portal_state", {
        acceleratorDataPack: {
          founder: {
            email: founderEmail,
          },
        },
      })
      .maybeSingle();

    if (error) {
      console.error("[airtable-founder-ingestion] founder email lookup error:", error);
    } else if (data && typeof data.id === "string") {
      return {
        id: data.id,
        slug: readString((data as JsonRecord).slug),
        shareToken: readString((data as JsonRecord).share_token),
        name: readString((data as JsonRecord).name) ?? "Startup",
      } satisfies ExistingPortalSummary;
    }
  }

  const startupName = readString(payload.startupName) ?? readString(payload.companyName);
  if (!startupName) return null;

  const { data, error } = await db
    .from("engagements")
    .select("id, slug, name, share_token")
    .eq("tenant_id", tenantId)
    .ilike("name", startupName)
    .maybeSingle();

  if (error) {
    console.error("[airtable-founder-ingestion] startup name lookup error:", error);
    return null;
  }
  if (!data || typeof data.id !== "string") return null;

  return {
    id: data.id,
    slug: readString((data as JsonRecord).slug),
    shareToken: readString((data as JsonRecord).share_token),
    name: readString((data as JsonRecord).name) ?? startupName,
  } satisfies ExistingPortalSummary;
}

async function ensureObservationSource(args: {
  db: DemoAdminClient;
  tenant: TenantContext;
  engagementId: string;
  connectionRef: string;
  config: JsonRecord;
}) {
  const existing = await args.db
    .from("engagement_observation_sources")
    .select("id, engagement_id, connection_ref, config_json")
    .eq("tenant_id", args.tenant.id)
    .eq("engagement_id", args.engagementId)
    .eq("source_kind", SOURCE_KIND)
    .maybeSingle();

  const existingRow = (existing.data ?? null) as ObservationSourceRow | null;
  if (existing.error) {
    console.error("[airtable-founder-ingestion] source-by-engagement lookup error:", existing.error);
  }

  if (existingRow?.id) {
    const { data, error } = await args.db
      .from("engagement_observation_sources")
      .update({
        provider: PROVIDER,
        status: "active",
        connection_ref: args.connectionRef,
        config_json: args.config,
        last_seen_at: new Date().toISOString(),
      })
      .eq("id", existingRow.id)
      .select("id, engagement_id, connection_ref, config_json")
      .single();

    if (error || !data) {
      throw new Error(error?.message || "Failed to update Airtable observation source");
    }

    return data as ObservationSourceRow;
  }

  const { data, error } = await args.db
    .from("engagement_observation_sources")
    .insert({
      tenant_id: args.tenant.id,
      engagement_id: args.engagementId,
      source_kind: SOURCE_KIND,
      provider: PROVIDER,
      status: "active",
      connection_ref: args.connectionRef,
      config_json: args.config,
      last_seen_at: new Date().toISOString(),
    })
    .select("id, engagement_id, connection_ref, config_json")
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Failed to create Airtable observation source");
  }

  return data as ObservationSourceRow;
}

async function ensureConsentGrant(args: {
  db: DemoAdminClient;
  tenantId: string;
  engagementId: string;
  scopeJson: JsonRecord;
}) {
  const { data: existing, error: existingError } = await args.db
    .from("consent_grants")
    .select("id")
    .eq("tenant_id", args.tenantId)
    .eq("engagement_id", args.engagementId)
    .eq("source_kind", SOURCE_KIND)
    .eq("status", "active")
    .maybeSingle();

  if (existingError) {
    console.error("[airtable-founder-ingestion] consent lookup error:", existingError);
  }

  if (typeof existing?.id === "string") {
    return existing.id;
  }

  const { data, error } = await args.db
    .from("consent_grants")
    .insert({
      tenant_id: args.tenantId,
      engagement_id: args.engagementId,
      source_kind: SOURCE_KIND,
      status: "active",
      scope_json: args.scopeJson,
    })
    .select("id")
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || "Failed to create Airtable consent grant");
  }

  return data.id as string;
}

function isDuplicateError(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const code = readString((error as JsonRecord).code);
  const message = readString((error as JsonRecord).message);
  return code === "23505" || Boolean(message && /duplicate key/i.test(message));
}

async function recordObservation(args: {
  db: DemoAdminClient;
  tenantId: string;
  engagementId: string;
  sourceId: string;
  consentGrantId: string;
  externalId: string | null;
  occurredAt: string;
  rawContentJson: JsonRecord;
}) {
  const rawContentHash = createHash("sha256")
    .update(JSON.stringify(args.rawContentJson))
    .digest("hex");

  const { data, error } = await args.db
    .from("raw_observations")
    .insert({
      tenant_id: args.tenantId,
      engagement_id: args.engagementId,
      source_id: args.sourceId,
      consent_grant_id: args.consentGrantId,
      observation_type: OBSERVATION_TYPE,
      provider: PROVIDER,
      external_id: args.externalId,
      occurred_at: args.occurredAt,
      raw_content_json: args.rawContentJson,
      raw_content_hash: rawContentHash,
      status: "received",
    })
    .select("id")
    .single();

  if (!error && data?.id) {
    return data.id as string;
  }

  if (error && isDuplicateError(error)) {
    const existing = await args.db
      .from("raw_observations")
      .select("id")
      .eq("source_id", args.sourceId)
      .eq("raw_content_hash", rawContentHash)
      .maybeSingle();

    if (existing.data?.id) {
      return existing.data.id as string;
    }
  }

  throw new Error((error as { message?: string } | null)?.message || "Failed to persist Airtable observation");
}

export async function POST(request: NextRequest) {
  const authorization = isAuthorized(request);
  if (!authorization.ok) {
    return NextResponse.json({ error: authorization.message }, { status: authorization.status });
  }

  const db = getDemoAdminClient();
  if (!db) {
    return NextResponse.json({ error: "Supabase service role not configured" }, { status: 500 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const envelope = parseAirtableFounderRecordEnvelope(body);
  if (!envelope.tenantSlug) {
    return NextResponse.json({ error: "tenantSlug is required" }, { status: 400 });
  }
  if (!envelope.recordId) {
    return NextResponse.json({ error: "recordId is required" }, { status: 400 });
  }

  try {
    const tenant = await resolveTenantBySlug(envelope.tenantSlug);
    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found", code: "tenant_not_found" }, { status: 404 });
    }

    const vertical = await loadTenantVertical(db, tenant.id);
    if (vertical !== "accelerator") {
      return NextResponse.json(
        { error: "Tenant vertical does not expose Airtable founder ingestion", code: "tenant_not_accelerator" },
        { status: 404 },
      );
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
    const persistedQuestionnaireTemplates = await loadAcceleratorQuestionnaireTemplates({
      db,
      tenantId: tenant.id,
    });
    const livePublicIntakeTemplate = selectLivePublicIntakeQuestionnaireTemplate({
      templates: mergeAcceleratorQuestionnaireTemplatesWithDefaults({
        defaults: buildDefaultAcceleratorQuestionnaireTemplates({
          tenantSlug: tenant.slug,
        }),
        persisted: persistedQuestionnaireTemplates,
      }),
    });
    const sourceMappingProfile = mergeAcceleratorSourceMappingProfileWithQuestionnaireTemplate({
      fallbackProfile: resolveAcceleratorSourceMappingProfileFromConfig(productConfig),
      template: livePublicIntakeTemplate,
    });
    const payload = mapAirtableFounderRecordToPayload(envelope.fields, sourceMappingProfile);
    const missing = listMissingFounderIntakeFieldsForProfile(payload as Record<string, unknown>, intakeProfile);
    if (missing.length > 0) {
      return NextResponse.json(
        { error: "Missing required fields", code: "missing_required_fields", missing },
        { status: 400 },
      );
    }

    const lowSignal = listLowSignalFounderIntakeFieldsForProfile(payload as Record<string, unknown>, intakeProfile);
    if (lowSignal.length > 0) {
      return NextResponse.json(
        {
          error: "Some required answers are too vague or look like placeholders. Replace them with real founder and startup details before syncing this record.",
          code: "low_signal_fields",
          lowSignal,
        },
        { status: 422 },
      );
    }

    const reviewerUserId = await resolveTenantPrimaryUserId(db, tenant.id);
    if (!reviewerUserId) {
      return NextResponse.json(
        { error: "Tenant reviewer is not configured", code: "tenant_reviewer_unconfigured" },
        { status: 409 },
      );
    }

    const [reviewerUser, templateRow, portfolioFleetId, adminSettings] = await Promise.all([
      loadReviewerUser(db, reviewerUserId),
      loadPublishedAcceleratorTemplateRowForTenant(db, tenant.id),
      loadPortfolioFleetId(db, tenant.id),
      loadAcceleratorAdminSettingsForTenant({
        db,
        tenantId: tenant.id,
        tenantName: tenant.name,
      }),
    ]);

    if (!templateRow) {
      return NextResponse.json(
        { error: "No published startup portfolio template is available for this tenant", code: "template_not_published" },
        { status: 409 },
      );
    }

    const founderName = buildFounderName(payload);
    const founderEmail = readString(payload.email) ?? readString(payload.founderEmail);
    const startupName = readString(payload.startupName) ?? readString(payload.companyName) ?? "Startup";
    const reviewerEmail = typeof reviewerUser?.email === "string" ? reviewerUser.email : null;
    const connectionRef = buildConnectionRef({
      baseId: envelope.baseId,
      tableId: envelope.tableId,
      tableName: envelope.tableName,
      recordId: envelope.recordId,
    });

    const existingBySource = await findPortalByConnectionRef(db, tenant.id, connectionRef);
    const existingPortal = existingBySource?.portal
      ?? await findExistingFounderPortal(db, tenant.id, payload);

    let portal = existingPortal;
    let mode: "created" | "updated" = "updated";

    if (!portal) {
      const createdPortal = await createTenantPortal({
        db,
        context: {
          tenant,
          user: (reviewerUser ?? {
            id: reviewerUserId,
            email: reviewerEmail ?? founderEmail ?? undefined,
          }) as User,
        },
        name: startupName,
        clientName: startupName,
        clientIndustry: readString(payload.industryAffiliation),
        clientWebsite: readString(payload.companyWebsite) ?? readString(payload.website),
        clientTags: Array.isArray(payload.industryAffiliation)
          ? payload.industryAffiliation.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
          : null,
        fleetId: portfolioFleetId,
        initialPhase: "intake",
        source: SOURCE,
        portalTemplateId: templateRow.id,
        portalTemplateVersionId: templateRow.active_published_version_id ?? null,
        ownerName: founderName,
        ownerEmail: founderEmail,
      });

      portal = {
        id: createdPortal.id,
        slug: readString((createdPortal as JsonRecord).slug),
        shareToken: readString((createdPortal as JsonRecord).share_token),
        name: startupName,
      };
      mode = "created";
    }

    const sourceConfig = {
      channel: "airtable_record_sync",
      baseId: envelope.baseId,
      tableId: envelope.tableId,
      tableName: envelope.tableName,
      recordId: envelope.recordId,
      tenantSlug: envelope.tenantSlug,
      ...(livePublicIntakeTemplate ? {
        questionnaireTemplateId: livePublicIntakeTemplate.id,
        questionnaireTemplateSlug: livePublicIntakeTemplate.questionnaireSlug,
        questionnaireTitle: livePublicIntakeTemplate.title,
      } : {}),
    } satisfies JsonRecord;

    const source = await ensureObservationSource({
      db,
      tenant,
      engagementId: portal.id,
      connectionRef,
      config: sourceConfig,
    });

    const context = await loadAcceleratorPortalContext({
      db,
      tenantId: tenant.id,
      portalId: portal.id,
    });

    if (!context) {
      return NextResponse.json({ error: "Portal exists but accelerator context could not be loaded" }, { status: 500 });
    }

    const patch = mapAcceleratorIntakePayloadToPatchForProfile({
      ...payload,
      founderName,
      founderEmail,
      startupName,
      website: readString(payload.companyWebsite) ?? readString(payload.website),
    }, intakeProfile);
    const portalState = buildUpdatedAcceleratorPortalState({
      context,
      patch,
      portalName: startupName,
      updateSource: "airtable_ingestion",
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
      console.error("[airtable-founder-ingestion] portal update error:", updateError);
      return NextResponse.json({ error: "Failed to persist founder intake" }, { status: 500 });
    }

    const consentGrantId = await ensureConsentGrant({
      db,
      tenantId: tenant.id,
      engagementId: portal.id,
      scopeJson: {
        fields: Object.keys(envelope.fields),
        purpose: "accelerator_founder_profile",
        source: "airtable",
      },
    });

    const rawContentJson = {
      airtable: {
        baseId: envelope.baseId,
        tableId: envelope.tableId,
        tableName: envelope.tableName,
        recordId: envelope.recordId,
        eventId: envelope.eventId,
      },
      ...(livePublicIntakeTemplate ? {
        questionnaireTemplate: {
          id: livePublicIntakeTemplate.id,
          slug: livePublicIntakeTemplate.questionnaireSlug,
          title: livePublicIntakeTemplate.title,
        },
      } : {}),
      fields: envelope.fields,
      normalizedPayload: payload,
    } satisfies JsonRecord;

    const observationId = await recordObservation({
      db,
      tenantId: tenant.id,
      engagementId: portal.id,
      sourceId: source.id,
      consentGrantId,
      externalId: envelope.eventId,
      occurredAt: envelope.occurredAt ?? new Date().toISOString(),
      rawContentJson,
    });

    const { data: ingestionEventId } = await db.rpc("insert_engagement_event", {
      p_engagement_id: portal.id,
      p_event_type: "accelerator_founder_airtable_ingested",
      p_payload: {
        mode,
        startupName,
        founderName,
        founderEmail,
        recordId: envelope.recordId,
        baseId: envelope.baseId,
        tableId: envelope.tableId,
        tableName: envelope.tableName,
        observationId,
        templateVersionId: templateRow.active_published_version_id ?? null,
        questionnaireTemplateId: livePublicIntakeTemplate?.id ?? null,
        questionnaireTemplateSlug: livePublicIntakeTemplate?.questionnaireSlug ?? null,
      },
      p_actor_id: reviewerUserId,
      p_actor_type: "user",
      p_automation_account_id: null,
    });

    const intakeReview = await upsertAcceleratorPortalIntakeReview({
      db,
      tenantId: tenant.id,
      portalId: portal.id,
      status: adminSettings.reviewBeforePublish ? "pending" : "approved",
      actorUserId: reviewerUserId,
      sourceKind: SOURCE_KIND,
      sourceRecordId: envelope.recordId,
      lastSyncedAt: envelope.occurredAt ?? new Date().toISOString(),
      metadata: {
        startupName,
        founderName,
        founderEmail,
        baseId: envelope.baseId,
        tableId: envelope.tableId,
        tableName: envelope.tableName,
        observationId,
        mode,
        ...(livePublicIntakeTemplate ? {
          questionnaireTemplateId: livePublicIntakeTemplate.id,
          questionnaireTemplateSlug: livePublicIntakeTemplate.questionnaireSlug,
          questionnaireTitle: livePublicIntakeTemplate.title,
        } : {}),
      },
    });

    const intakeReviewEventType = intakeReview.status === "approved"
      ? "accelerator_founder_intake_review_approved"
      : "accelerator_founder_intake_review_requested";
    await db.rpc("insert_engagement_event", {
      p_engagement_id: portal.id,
      p_event_type: intakeReviewEventType,
      p_payload: {
        status: intakeReview.status,
        sourceKind: intakeReview.sourceKind,
        sourceRecordId: intakeReview.sourceRecordId,
        startupName,
        founderName,
        founderEmail,
      },
      p_actor_id: reviewerUserId,
      p_actor_type: "user",
      p_automation_account_id: null,
    });

    await requestTenantIndexRefresh({
      db,
      tenantId: tenant.id,
      portalId: portal.id,
      reason: "accelerator_founder_airtable_ingested",
      triggerEventType: "accelerator_founder_airtable_ingested",
      idempotencyKey: `accelerator.tenant-index.refresh:${portal.id}:${typeof ingestionEventId === "string" ? ingestionEventId : envelope.eventId ?? mode}`,
    });

    const portalUrl = buildPortalUrl(
      tenant.hostname,
      portal.slug ?? startupName,
      portal.shareToken,
      null,
    );
    const portalReady = mode === "created" && intakeReview.status === "approved"
      ? buildFounderPortalReadyState({
          founderName,
          founderEmail,
          startupName,
          portalUrl,
          portalSlug: portal.slug,
          portalToken: portal.shareToken,
          source: "airtable_founder_ingestion",
          status: founderEmail ? "notification_requested" : "not_requested",
          terminologyProfileKey: productConfig.terminologyProfileKey,
        })
      : null;

    if (portalReady) {
      await recordFounderPortalReadyEvents({
        db,
        portalId: portal.id,
        actorId: reviewerUserId,
        actorType: "user",
        founderName,
        founderEmail,
        startupName,
        observationId,
        templateVersionId: templateRow.active_published_version_id ?? null,
        mode,
        portalReady,
      });
    }

    return NextResponse.json({
      mode,
      engagementId: portal.id,
      portalSlug: portal.slug,
      portalToken: portal.shareToken,
      portalUrl,
      intakeReview,
      observationId,
      recordId: envelope.recordId,
      ...(portalReady ? { portalReady } : {}),
    }, { status: mode === "created" ? 201 : 200 });
  } catch (error) {
    console.error("[airtable-founder-ingestion] unhandled error", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Internal server error" },
      { status: 500 },
    );
  }
}
