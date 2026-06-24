import type { SupabaseClient } from "@supabase/supabase-js";
import {
  ACCELERATOR_ONBOARDING_STEP_KEYS,
  buildAcceleratorOnboardingState,
  type AcceleratorOnboardingStepKey,
} from "@/lib/accelerator/onboarding/state";
import { hasCompletedAcceleratorAdminIntake } from "@/lib/accelerator/admin-settings";
import { resolveAcceleratorTenantProductConfig } from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  isMissingSupabaseRelationError,
  warnSupabaseMissingRelation,
} from "@/lib/accelerator/schema-fallback";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { type TenantVerticalPreset } from "@/lib/portal-vertical/types";
import {
  resolveTenantIdentityVerticalPreset,
  resolveTenantProvisioningTypeFromTenant,
  type TenantProvisioningType,
  usesAcceleratorProductizationForProvisioningType,
} from "./provisioning-types";

type OnboardingDb = SupabaseClient;

export type GenericOnboardingStepKey =
  | "workspace_named"
  | "branding_set"
  | "team_invited"
  | "first_engagement";

export type OnboardingStepKey = GenericOnboardingStepKey | AcceleratorOnboardingStepKey;

export type OnboardingStep = {
  key: OnboardingStepKey;
  title: string;
  description: string;
  done: boolean;
  cta: { label: string; href: string };
  derivation: "explicit" | "system_state";
};

export type OnboardingState = {
  tenantId: string;
  surface: "tenant" | "accelerator";
  startedAt: string;
  completedAt: string | null;
  dismissedBannerAt: string | null;
  completedStepKeys: string[];
  currentStepKey: OnboardingStepKey | null;
  currentStepTitle: string | null;
  steps: OnboardingStep[];
  totalSteps: number;
  completedCount: number;
  isComplete: boolean;
  shouldShowBanner: boolean;
  headline: string;
  description: string;
  continueHref: string;
  continueLabel: string;
  bannerTitle: string;
  bannerHref: string;
};

const GENERIC_STEP_KEYS: GenericOnboardingStepKey[] = [
  "workspace_named",
  "branding_set",
  "team_invited",
  "first_engagement",
];

const STEP_KEYS = [...GENERIC_STEP_KEYS, ...ACCELERATOR_ONBOARDING_STEP_KEYS] as OnboardingStepKey[];

function asStepKey(value: unknown): OnboardingStepKey | null {
  return typeof value === "string" && (STEP_KEYS as string[]).includes(value)
    ? (value as OnboardingStepKey)
    : null;
}

export function getOnboardingAdminDb(): OnboardingDb | null {
  return getDemoAdminClient() ?? null;
}

function readRpcRow(value: unknown, fallbackMessage: string) {
  const row = Array.isArray(value) ? value[0] : value;
  if (!isNonArrayRecord(row)) {
    throw new Error(fallbackMessage);
  }
  return row;
}

async function callOnboardingRpc(
  db: OnboardingDb,
  fn: string,
  args: Record<string, unknown>,
  fallbackMessage: string,
) {
  const { data, error } = await db.rpc(fn, args);
  if (error) {
    throw new Error(error.message || fallbackMessage);
  }

  return readRpcRow(data, fallbackMessage);
}

async function loadOrCreateProgress(db: OnboardingDb, tenantId: string) {
  return callOnboardingRpc(
    db,
    "tenant_onboarding_ensure_progress",
    { p_tenant_id: tenantId },
    "Failed to initialize onboarding progress",
  );
}

type TenantOnboardingContext = {
  metadata: Record<string, unknown>;
  name: string;
  provisioningType: TenantProvisioningType;
  settings: Record<string, unknown>;
  slug: string;
  vertical: TenantVerticalPreset;
  usesAcceleratorProductization: boolean;
};

async function loadTenantOnboardingContext(db: OnboardingDb, tenantId: string): Promise<TenantOnboardingContext> {
  const { data, error } = await db
    .from("tenants")
    .select("name, slug, settings, metadata")
    .eq("id", tenantId)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to load tenant onboarding context");
  }

  const row = data as {
    metadata?: Record<string, unknown> | null;
    name?: string | null;
    settings?: Record<string, unknown> | null;
    slug?: string | null;
  } | null;

  const metadata = isNonArrayRecord(row?.metadata) ? row!.metadata as Record<string, unknown> : {};
  const settings = isNonArrayRecord(row?.settings) ? row!.settings as Record<string, unknown> : {};
  const provisioningType = resolveTenantProvisioningTypeFromTenant({
    metadata,
    settings,
  });

  return {
    name: typeof row?.name === "string" ? row.name : "",
    slug: typeof row?.slug === "string" ? row.slug : "",
    settings,
    metadata,
    provisioningType,
    vertical: resolveTenantIdentityVerticalPreset({
      metadata,
      settings,
    }),
    usesAcceleratorProductization: usesAcceleratorProductizationForProvisioningType(provisioningType),
  };
}

async function deriveGenericSystemState(db: OnboardingDb, tenantId: string, tenant: TenantOnboardingContext) {
  const [invitationsCount, engagementsCount] = await Promise.all([
    db.from("tenant_invitations").select("id", { count: "exact", head: true }).eq("tenant_id", tenantId),
    db.from("engagements").select("id", { count: "exact", head: true }).eq("tenant_id", tenantId),
  ]);

  const branding = (tenant.settings.branding as Record<string, unknown> | undefined) ?? {};
  const hasBranding = Boolean(
    branding.logoUrl
    || branding.logo_url
    || branding.primaryColor
    || branding.primary_color
    || branding.brandColor
    || branding.brand_color,
  );

  return {
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    workspaceNamed: Boolean(tenant.name && tenant.name.trim().length > 0 && tenant.name.toLowerCase() !== "workspace"),
    brandingSet: hasBranding,
    teamInvited: typeof invitationsCount.count === "number" && invitationsCount.count > 0,
    firstEngagement: typeof engagementsCount.count === "number" && engagementsCount.count > 0,
  };
}

async function countAcceleratorRows(args: {
  db: OnboardingDb;
  provider?: string;
  sourceKind?: string;
  status?: string;
  table: string;
  tenantId: string;
}) {
  let query = args.db
    .from(args.table)
    .select("id", { count: "exact", head: true })
    .eq("tenant_id", args.tenantId);

  if (args.sourceKind) {
    query = query.eq("source_kind", args.sourceKind);
  }

  if (args.provider) {
    query = query.eq("provider", args.provider);
  }

  if (args.status) {
    query = query.eq("status", args.status);
  }

  const { count, error } = await query;
  if (error) {
    if (isMissingSupabaseRelationError(error, args.table)) {
      warnSupabaseMissingRelation({
        error,
        table: args.table,
        fallback: "zero onboarding counts",
      });
      return 0;
    }

    throw new Error(error.message || `Failed to load onboarding counts from ${args.table}`);
  }

  return typeof count === "number" ? count : 0;
}

async function deriveAcceleratorReadModel(db: OnboardingDb, tenantId: string, tenant: TenantOnboardingContext) {
  const [founderPortalCount, mentorCount, assignmentCount, activeAirtableSourceCount] = await Promise.all([
    countAcceleratorRows({
      db,
      tenantId,
      table: "engagements",
    }),
    countAcceleratorRows({
      db,
      tenantId,
      table: "accelerator_tenant_mentors",
    }),
    countAcceleratorRows({
      db,
      tenantId,
      table: "accelerator_tenant_mentor_assignments",
    }),
    countAcceleratorRows({
      db,
      tenantId,
      table: "engagement_observation_sources",
      sourceKind: "airtable_ingestion",
      provider: "airtable_founder_intake",
      status: "active",
    }),
  ]);

  return {
    tenantName: tenant.name || "Incubator workspace",
    founderPortalCount,
    mentorCount,
    assignmentCount,
    activeAirtableSourceCount,
    hasAcceleratorSettings: hasCompletedAcceleratorAdminIntake(tenant.settings, tenant.name || "Incubator workspace"),
  };
}

export async function getTenantOnboardingState(
  db: OnboardingDb,
  args: { tenantId: string },
): Promise<OnboardingState> {
  const [initialProgressRow, tenant] = await Promise.all([
    loadOrCreateProgress(db, args.tenantId),
    loadTenantOnboardingContext(db, args.tenantId),
  ]);
  let progressRow = initialProgressRow;

  const completedStepKeys = Array.isArray(progressRow.completed_step_keys)
    ? (progressRow.completed_step_keys as unknown[])
        .map(asStepKey)
        .filter((key): key is OnboardingStepKey => key !== null)
    : [];

  const explicit = new Set(completedStepKeys);

  if (tenant.usesAcceleratorProductization) {
    const [readModel, loadedProductConfig] = await Promise.all([
      deriveAcceleratorReadModel(db, args.tenantId, tenant),
      loadAcceleratorTenantProductConfig({
        db,
        tenantId: args.tenantId,
      }),
    ]);
    const productConfig = loadedProductConfig ?? resolveAcceleratorTenantProductConfig({
      id: args.tenantId,
      slug: tenant.slug,
      name: tenant.name,
      metadata: tenant.metadata,
      settings: tenant.settings,
    });
    const acceleratorState = buildAcceleratorOnboardingState({
      tenantId: args.tenantId,
      startedAt: String(progressRow.started_at ?? new Date().toISOString()),
      completedAt: progressRow.completed_at ? String(progressRow.completed_at) : null,
      dismissedBannerAt: progressRow.dismissed_banner_at ? String(progressRow.dismissed_banner_at) : null,
      completedStepKeys,
      metadata: isNonArrayRecord(progressRow.metadata) ? progressRow.metadata as Record<string, unknown> : {},
      readModel,
      terminologyProfileKey: productConfig.terminologyProfileKey,
    });

    if (acceleratorState.isComplete && !progressRow.completed_at) {
      progressRow = await callOnboardingRpc(
        db,
        "tenant_onboarding_set_completed_at_if_missing",
        {
          p_tenant_id: args.tenantId,
          p_completed_at: new Date().toISOString(),
        },
        "Failed to stamp onboarding completion",
      );

      acceleratorState.completedAt = progressRow.completed_at ? String(progressRow.completed_at) : acceleratorState.completedAt;
    }

    return acceleratorState;
  }

  const system = await deriveGenericSystemState(db, args.tenantId, tenant);

  const steps: OnboardingStep[] = [
    {
      key: "workspace_named",
      title: "Name your workspace",
      description: "Give your team a workspace name they'll recognize.",
      done: explicit.has("workspace_named") || system.workspaceNamed,
      cta: { label: "Update name", href: "/dashboard/settings" },
      derivation: "explicit",
    },
    {
      key: "branding_set",
      title: "Add your brand",
      description: "Upload a logo and pick a primary color so portals match your business.",
      done: explicit.has("branding_set") || system.brandingSet,
      cta: { label: "Set branding", href: "/dashboard/settings#branding" },
      derivation: "system_state",
    },
    {
      key: "team_invited",
      title: "Invite your team",
      description: "Bring in 1–3 staff so they can manage portals with you.",
      done: explicit.has("team_invited") || system.teamInvited,
      cta: { label: "Invite teammates", href: `/${tenant.slug}/dashboard/team` },
      derivation: "system_state",
    },
    {
      key: "first_engagement",
      title: "Create your first portal",
      description: "Spin up the engagement your owners will see.",
      done: explicit.has("first_engagement") || system.firstEngagement,
      cta: { label: "Create portal", href: "/dashboard?createPortal=1" },
      derivation: "system_state",
    },
  ];

  const completedCount = steps.filter((step) => step.done).length;
  const isComplete = completedCount === steps.length;

  if (isComplete && !progressRow.completed_at) {
    progressRow = await callOnboardingRpc(
      db,
      "tenant_onboarding_set_completed_at_if_missing",
      {
        p_tenant_id: args.tenantId,
        p_completed_at: new Date().toISOString(),
      },
      "Failed to stamp onboarding completion",
    );
  }

  const currentStep = steps.find((step) => !step.done) ?? null;

  return {
    tenantId: args.tenantId,
    surface: "tenant",
    startedAt: String(progressRow.started_at ?? new Date().toISOString()),
    completedAt: progressRow.completed_at ? String(progressRow.completed_at) : null,
    dismissedBannerAt: progressRow.dismissed_banner_at ? String(progressRow.dismissed_banner_at) : null,
    completedStepKeys,
    currentStepKey: currentStep?.key ?? null,
    currentStepTitle: currentStep?.title ?? null,
    steps,
    totalSteps: steps.length,
    completedCount,
    isComplete,
    shouldShowBanner: !isComplete && !progressRow.dismissed_banner_at,
    headline: isComplete ? "You're all set" : "Welcome — let's set up your workspace",
    description: isComplete
      ? "Your workspace is ready. Hop into the dashboard to get going."
      : "Four quick steps to get to your first portal. You can come back to this anytime.",
    continueHref: "/dashboard",
    continueLabel: "Go to dashboard ->",
    bannerTitle: "Finish setting up your workspace.",
    bannerHref: "/dashboard/onboarding",
  };
}

export async function markOnboardingStepComplete(
  db: OnboardingDb,
  args: { tenantId: string; stepKey: OnboardingStepKey },
): Promise<OnboardingState> {
  const stepKey = asStepKey(args.stepKey);
  if (!stepKey) {
    throw new Error(`Unknown onboarding step: ${args.stepKey}`);
  }

  await callOnboardingRpc(
    db,
    "tenant_onboarding_mark_step_complete",
    {
      p_tenant_id: args.tenantId,
      p_step_key: stepKey,
    },
    "Failed to mark step complete",
  );

  return getTenantOnboardingState(db, { tenantId: args.tenantId });
}

export async function dismissOnboardingBanner(
  db: OnboardingDb,
  args: { tenantId: string; userId: string },
): Promise<OnboardingState> {
  const progressRow = await loadOrCreateProgress(db, args.tenantId);
  const metadata = isNonArrayRecord(progressRow.metadata) ? { ...progressRow.metadata as Record<string, unknown> } : {};
  metadata.dismissed_by = args.userId;

  await callOnboardingRpc(
    db,
    "tenant_onboarding_set_banner_dismissal",
    {
      p_tenant_id: args.tenantId,
      p_dismissed_banner_at: new Date().toISOString(),
      p_metadata: metadata,
    },
    "Failed to dismiss onboarding banner",
  );
  return getTenantOnboardingState(db, { tenantId: args.tenantId });
}

export async function resetOnboardingDismissal(
  db: OnboardingDb,
  args: { tenantId: string },
): Promise<OnboardingState> {
  await callOnboardingRpc(
    db,
    "tenant_onboarding_set_banner_dismissal",
    {
      p_tenant_id: args.tenantId,
      p_dismissed_banner_at: null,
    },
    "Failed to reset onboarding banner",
  );
  return getTenantOnboardingState(db, { tenantId: args.tenantId });
}
