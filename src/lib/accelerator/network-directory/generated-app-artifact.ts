import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { projectAcceleratorNetworkDirectoryDataForClient, projectAcceleratorNetworkDirectoryMatchForClient } from "@/lib/accelerator/network-directory/client-payload";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import type { ResolvedAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/schema";
import type { TenantHostContext } from "@/lib/tenant/resolve";
import { normalizeAcceleratorDirectoryLinks } from "./link-kinds";
import { buildDefaultDirectoryBrowsePage, buildDirectoryResultPage, DEFAULT_DIRECTORY_PAGE_SIZE } from "./results";
import { buildDirectoryProfileScopeCounts } from "./results-scopes";
import type { ParsedAcceleratorDirectoryParams } from "./request-params";
import type {
  AcceleratorNetworkDirectoryData,
  AcceleratorNetworkDirectoryProfile,
  AcceleratorNetworkDirectoryStats,
} from "./types";

type GeneratedDirectoryArtifactRow = {
  artifact_id?: string | null;
  artifact_json?: unknown;
  generated_at?: string | null;
  profile_count?: number | null;
  route_path?: string | null;
  scope_managed_object_id?: string | null;
  scope_member_id?: string | null;
  scope_primitive_run_id?: string | null;
  status?: string | null;
};

export async function hasGeneratedDirectoryAppArtifact(args: {
  db: Pick<SupabaseClient, "from">;
  appSlug?: string;
  tenantId: string;
  tenantSlug: string;
}) {
  const { data, error } = await args.db
    .from("accelerator_directory_app_artifacts")
    .select("artifact_id")
    .eq("tenant_id", args.tenantId)
    .eq("tenant_slug", args.tenantSlug)
    .eq("app_slug", args.appSlug ?? "directory")
    .is("scope_managed_object_id", null)
    .is("scope_member_id", null)
    .is("scope_primitive_run_id", null)
    .in("status", ["generated", "published"])
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(error.message || "Failed to check generated directory app artifact.");
  }

  return Array.isArray(data) ? data.length > 0 : Boolean(data);
}

type GeneratedDirectoryArtifact = {
  generatedAt: string | null;
  operatorRoutePath: string | null;
  primitiveScope: {
    managedObjectId: string | null;
    memberId: string | null;
    primitiveRunId: string | null;
  } | null;
  profiles: readonly GeneratedDirectoryArtifactProfile[];
  routePath: string | null;
};

type GeneratedDirectoryArtifactProfile = {
  company?: string | null;
  headline?: string | null;
  links?: readonly unknown[] | null;
  location?: string | null;
  managedObjectId?: string | null;
  memberId?: string | null;
  name?: string | null;
  openTo?: readonly unknown[] | null;
  portalHref?: string | null;
  portalId?: string | null;
  portalReleaseId?: string | null;
  portalSlug?: string | null;
  role?: string | null;
  stage?: string | null;
  tags?: readonly unknown[] | null;
  updatedAt?: string | null;
};

export async function loadGeneratedDirectoryAppPageData(args: {
  db: Pick<SupabaseClient, "from">;
  params: ParsedAcceleratorDirectoryParams;
  productConfig: ResolvedAcceleratorTenantProductConfig;
  tenant: TenantHostContext;
}) {
  const artifact = await readLatestDirectoryAppArtifact({
    db: args.db,
    tenantId: args.tenant.id,
    tenantSlug: args.tenant.slug,
  });
  if (!artifact) return null;

  const profiles = artifact.profiles.map((profile) => mapArtifactProfileToDirectoryProfile({
    generatedAt: artifact.generatedAt,
    profile,
  }));
  const clientData = buildGeneratedDirectoryData({
    productConfig: args.productConfig,
    profiles,
    tenant: args.tenant,
  });
  const hasInitialDirectoryContext = (args.params.query?.trim().length ?? 0) > 0;
  const initialSearchMode = args.params.searchMode ?? "ai";
  const initialScope = args.params.scope ?? (hasInitialDirectoryContext ? "smart" : "all");
  const initialResultPage = hasInitialDirectoryContext
    ? buildDirectoryResultPage({
        matches: buildAcceleratorNetworkDirectoryRuleMatches({
          profiles,
          query: args.params.query ?? "",
        }),
        scope: initialScope,
        page: 1,
        pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
      })
    : buildDefaultDirectoryBrowsePage({
        profiles,
        scope: initialScope,
        page: 1,
        pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
      });

  return {
    clientData: projectAcceleratorNetworkDirectoryDataForClient(clientData, {
      includeProfiles: false,
    }),
    deferInitialSmartResults: false,
    generatedArtifact: {
      generatedAt: artifact.generatedAt,
      operatorRoutePath: artifact.operatorRoutePath,
      routePath: artifact.routePath,
    },
    initialMatches: initialResultPage.matches.map((match) => projectAcceleratorNetworkDirectoryMatchForClient(match)),
    initialResultPage,
    initialScope,
    initialSearchMode,
    profiles,
  };
}

async function readLatestDirectoryAppArtifact(args: {
  db: Pick<SupabaseClient, "from">;
  tenantId: string;
  tenantSlug: string;
}): Promise<GeneratedDirectoryArtifact | null> {
  const { data, error } = await args.db
    .from("accelerator_directory_app_artifacts")
    .select("artifact_id, artifact_json, generated_at, profile_count, route_path, scope_managed_object_id, scope_member_id, scope_primitive_run_id, status")
    .eq("tenant_id", args.tenantId)
    .eq("tenant_slug", args.tenantSlug)
    .eq("app_slug", "directory")
    .is("scope_managed_object_id", null)
    .is("scope_member_id", null)
    .is("scope_primitive_run_id", null)
    .in("status", ["generated", "published"])
    .order("generated_at", { ascending: false })
    .limit(1);
  if (error) {
    throw new Error(error.message || "Failed to load generated directory app artifact.");
  }
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  const [row] = rows;
  return row ? parseGeneratedDirectoryArtifact(row) : null;
}

function parseGeneratedDirectoryArtifact(value: unknown): GeneratedDirectoryArtifact | null {
  const row = readRecord(value) as GeneratedDirectoryArtifactRow;
  const artifactJson = readRecord(row.artifact_json);
  const profiles = readArray(artifactJson.profiles)
    .map(parseGeneratedDirectoryProfile)
    .filter((profile): profile is GeneratedDirectoryArtifactProfile => Boolean(profile));
  return {
    generatedAt: readString(artifactJson.generatedAt) ?? readString(row.generated_at),
    operatorRoutePath: readString(artifactJson.operatorRoutePath) ?? readOperatorRoutePathFromPages(artifactJson.pages),
    primitiveScope: readPrimitiveScope({
      managedObjectId: readString(row.scope_managed_object_id),
      memberId: readString(row.scope_member_id),
      primitiveRunId: readString(row.scope_primitive_run_id),
    }) ?? readPrimitiveScope(artifactJson.primitiveScope),
    profiles,
    routePath: readString(artifactJson.routePath) ?? readString(row.route_path),
  };
}

function readPrimitiveScope(value: unknown) {
  const record = readRecord(value);
  const managedObjectId = readString(record.managedObjectId);
  const memberId = readString(record.memberId);
  const primitiveRunId = readString(record.primitiveRunId);
  return managedObjectId || memberId || primitiveRunId ? { managedObjectId, memberId, primitiveRunId } : null;
}

function readOperatorRoutePathFromPages(value: unknown) {
  const operatorPage = readArray(value)
    .map(readRecord)
    .find((page) => readString(page.kind) === "operator");
  return readString(operatorPage?.path);
}

function parseGeneratedDirectoryProfile(value: unknown): GeneratedDirectoryArtifactProfile | null {
  const record = readRecord(value);
  const managedObjectId = readString(record.managedObjectId);
  if (!managedObjectId) return null;
  return {
    company: readString(record.company),
    headline: readString(record.headline),
    links: readArray(record.links),
    location: readString(record.location),
    managedObjectId,
    memberId: readString(record.memberId),
    name: readString(record.name),
    openTo: readArray(record.openTo),
    portalHref: readString(record.portalHref),
    portalId: readString(record.portalId),
    portalReleaseId: readString(record.portalReleaseId),
    portalSlug: readString(record.portalSlug),
    role: readString(record.role),
    stage: readString(record.stage),
    tags: readArray(record.tags),
    updatedAt: readString(record.updatedAt),
  };
}

function buildGeneratedDirectoryData(args: {
  productConfig: ResolvedAcceleratorTenantProductConfig;
  profiles: readonly AcceleratorNetworkDirectoryProfile[];
  tenant: TenantHostContext;
}): AcceleratorNetworkDirectoryData {
  return {
    profiles: [...args.profiles],
    sourceProfile: null,
    stats: buildGeneratedDirectoryStats(args.profiles),
    tenant: {
      aiHighlightColor: args.productConfig.defaultAiHighlightColor ?? null,
      brandLogoAlt: args.productConfig.brandLogoAlt ?? null,
      brandLogoSrc: args.productConfig.brandLogoSrc ?? null,
      hostname: args.tenant.hostname,
      id: args.tenant.id,
      name: args.productConfig.brandName ?? args.tenant.name,
      productPresetKey: args.productConfig.presetKey ?? null,
      publicRouteStyle: args.productConfig.publicRouteStyle ?? null,
      slug: args.tenant.slug,
      terminologyProfileKey: args.productConfig.terminologyProfileKey ?? null,
      themePresetKey: args.productConfig.themePresetKey ?? null,
    },
  };
}

function buildGeneratedDirectoryStats(
  profiles: readonly AcceleratorNetworkDirectoryProfile[],
): AcceleratorNetworkDirectoryStats {
  return {
    expertiseProfiles: profiles.filter((profile) => profile.expertiseOffered.length > 0 || profile.mentorExpertise.length > 0).length,
    openToIntroProfiles: profiles.filter((profile) => profile.openTo.length > 0).length,
    scopeCounts: buildDirectoryProfileScopeCounts(profiles),
    supportProfiles: profiles.filter((profile) => profile.supportAreas.length > 0).length,
    totalProfiles: profiles.length,
  };
}

function mapArtifactProfileToDirectoryProfile(args: {
  generatedAt: string | null;
  profile: GeneratedDirectoryArtifactProfile;
}): AcceleratorNetworkDirectoryProfile {
  const name = args.profile.name ?? args.profile.company ?? args.profile.managedObjectId ?? "Unnamed member";
  const company = args.profile.company ?? name;
  const slug = args.profile.portalSlug ?? slugify([company, name, args.profile.managedObjectId].filter(Boolean).join(" "));
  const tags = readStringArray(args.profile.tags);
  const links = normalizeAcceleratorDirectoryLinks(args.profile.links ?? []);
  return {
    cohort: null,
    currentTools: [],
    expertiseOffered: tags,
    founderBio: args.profile.headline ?? null,
    founderLocation: args.profile.location ?? null,
    founderName: name,
    founderRole: args.profile.role ?? null,
    goals: [],
    growthAreas: [],
    headline: args.profile.headline ?? null,
    id: args.profile.managedObjectId ?? args.profile.memberId ?? slug,
    imageUrl: null,
    industries: tags,
    links,
    mentorExpertise: tags,
    openTo: readStringArray(args.profile.openTo),
    peerTopics: [],
    portalHref: null,
    publishedAt: args.generatedAt,
    qualitiesSought: [],
    slug,
    stage: args.profile.stage ?? null,
    startupName: company,
    strengths: tags,
    supportAreas: tags,
    updatedAt: args.profile.updatedAt ?? args.generatedAt,
  };
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "member";
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function readArray(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0))];
}
