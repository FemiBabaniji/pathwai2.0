import "server-only";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { FounderIntakePageContent } from "@/app/intake/founder/page";
import { BfnNetworkDirectory } from "@/components/accelerator/network/BfnNetworkDirectory";
import { AcceleratorSidebarSavedSearchesSection } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSavedSearchesSection";
import { AcceleratorSidebarSessionFooter } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarSessionFooter";
import { AcceleratorSidebarTenantSubtitle } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarTenantSubtitle";
import { ACCELERATOR_CAMPAIGN_WRITE_ROLES } from "@/lib/accelerator/access";
import {
  loadAcceleratorAdminSettingsForTenant,
  readAcceleratorAdminSettings,
} from "@/lib/accelerator/admin-settings";
import { resolveAcceleratorTenantAiHighlightColor } from "@/lib/accelerator/ai-highlight";
import { SimplifiedCampaignAdminPage } from "@/components/dashboard/accelerator/campaigns/SimplifiedCampaignAdminPage";
import { AcceleratorQuestionnairesWorkspace } from "@/components/dashboard/accelerator/questionnaires/AcceleratorQuestionnairesWorkspace";
import { loadDiscordAgentOperatorInspector } from "@/lib/accelerator/discord-agent/inspector";
import { buildAcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import { AcceleratorOperatorWorkspace } from "@/components/dashboard/accelerator/operator-workspace";
import { AcceleratorFleetWorkspace } from "@/components/dashboard/accelerator/fleet-workspace/AcceleratorFleetWorkspace";
import { AcceleratorRolloutControlCenter } from "@/components/dashboard/accelerator/rollout-controls/AcceleratorRolloutControlCenter";
import { AcceleratorAdminSettingsPage } from "@/components/dashboard/accelerator/settings/AcceleratorAdminSettingsPage";
import { loadAcceleratorMentorWorkspaceAccessSummaries } from "@/lib/accelerator/mentors";
import { AcceleratorWorkspaceShell } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceShell";
import {
  requireBfnCampaignsPageRole,
  requireBfnDashboardPageRole,
  requireBfnFleetPageRole,
  requireBfnQuestionnairesPageRole,
  requireBfnRolloutPageRole,
  requireBfnSettingsPageRole,
  resolveBfnDirectoryAccess,
} from "@/lib/accelerator/bfn/access";
import {
  buildBfnDirectoryHref,
  parseBfnDirectoryRequestParams,
} from "@/lib/accelerator/bfn/directory-links";
import {
  BFN_ACCELERATOR_BRAND_NAME,
  BFN_ACCELERATOR_TENANT_SLUG,
} from "@/lib/accelerator/bfn/defaults";
import { readSessionUserName } from "@/lib/accelerator/workspace-frame-props";
import { isAcceleratorWorkspacePageEnabled } from "@/lib/accelerator/workspace-pages";
import { buildAcceleratorWorkspacePaths } from "@/lib/accelerator/workspace-routes";
import { loadAcceleratorFleetWorkspaceData } from "@/lib/accelerator/fleet-workspace/load";
import { buildAcceleratorNetworkDirectoryRuleMatches } from "@/lib/accelerator/network-directory/build-surface-matches";
import { projectAcceleratorNetworkDirectoryDataForClient, projectAcceleratorNetworkDirectoryMatchForClient } from "@/lib/accelerator/network-directory/client-payload";
import { hydrateAcceleratorNetworkDirectoryProfiles, loadAcceleratorNetworkDirectoryContext } from "@/lib/accelerator/network-directory/load";
import { buildDefaultDirectoryBrowsePageFromRecords, buildDirectoryResultPage, DEFAULT_DIRECTORY_PAGE_SIZE } from "@/lib/accelerator/network-directory/results";
import { loadOperatorWorkspaceSnapshot } from "@/lib/accelerator/operator-workspace/load";
import { loadAcceleratorQuestionnaireWorkspace } from "@/lib/accelerator/questionnaire-workspace";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import { loadTenantVertical } from "@/lib/tenant/load-tenant-vertical";
import { getDemoAdminClient } from "@/lib/supabase/admin";
import { getTenantCrudDb } from "@/lib/tenant/crud";
import { resolveTenantBySlug } from "@/lib/tenant/resolve";
import { createClient } from "@/lib/supabase/server";

type DirectorySearchParams = {
  from?: string | string[];
  portal?: string | string[];
  token?: string | string[];
  invite?: string | string[];
  q?: string | string[];
};

function BfnWorkspaceShell({
  campaignsHref,
  children,
  counts,
  directoryHref,
  lockViewport = false,
  mobileTitle = "Workspace",
  questionnairesHref,
  sessionUserEmail = null,
  sessionUserName = null,
  settingsHref,
  sidebarSections,
  showMobileNavTriggerBar = true,
  tenantName,
  tenantSlug,
  workspaceSubtitle,
}: {
  campaignsHref?: string | null;
  children: ReactNode;
  counts?: Partial<Record<"activity" | "campaigns" | "directory" | "matches" | "questionnaires", number | string>>;
  directoryHref: string;
  lockViewport?: boolean;
  mobileTitle?: string;
  questionnairesHref?: string | null;
  sessionUserEmail?: string | null;
  sessionUserName?: string | null;
  settingsHref?: string | null;
  sidebarSections?: ReactNode;
  showMobileNavTriggerBar?: boolean;
  tenantName: string;
  tenantSlug: string;
  workspaceSubtitle?: ReactNode;
}) {
  const resolvedWorkspaceSubtitle = workspaceSubtitle ?? (
    <AcceleratorSidebarTenantSubtitle tenantSlug={tenantSlug} />
  );

  return (
    <AcceleratorWorkspaceShell
      campaignsHref={campaignsHref}
      counts={counts}
      directoryHref={directoryHref}
      lockViewport={lockViewport}
      mobileTitle={mobileTitle}
      questionnairesHref={questionnairesHref}
      sidebarFooter={(
        <AcceleratorSidebarSessionFooter
          sessionUserEmail={sessionUserEmail}
          sessionUserName={sessionUserName}
        />
      )}
      sidebarSections={sidebarSections}
      settingsHref={settingsHref}
      showMobileNavTriggerBar={showMobileNavTriggerBar}
      tenantName={tenantName}
      tenantSlug={tenantSlug}
      workspaceSubtitle={resolvedWorkspaceSubtitle}
    >
      {children}
    </AcceleratorWorkspaceShell>
  );
}

function readCount(value: number | null | undefined) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export async function renderBfnDashboardPage() {
  const context = await requireBfnDashboardPageRole();
  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  if (vertical !== "accelerator") {
    notFound();
  }

  const snapshot = await loadOperatorWorkspaceSnapshot({
    db,
    tenantId: context.tenant.id,
    tenantRole: context.tenantRole,
    includeAllScopes: context.isPlatformAdmin,
  });
  const workspacePaths = buildAcceleratorWorkspacePaths(context.tenant.slug);
  const canManageCampaigns = ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(context.tenantRole);

  return (
    <BfnWorkspaceShell
      campaignsHref={canManageCampaigns ? workspacePaths.campaigns : null}
      counts={{
        activity: readCount(snapshot?.reviewTasks?.length),
        campaigns: readCount(snapshot?.campaignStudio?.presets?.length),
        directory: readCount(snapshot?.records?.length),
        matches: readCount(snapshot?.mentorAssignments?.length),
      }}
      directoryHref={workspacePaths.directory}
      questionnairesHref={canManageCampaigns ? workspacePaths.questionnaires : null}
      sessionUserEmail={context.user.email ?? null}
      sessionUserName={readSessionUserName(context)}
      settingsHref={canManageCampaigns ? workspacePaths.settings : null}
      showMobileNavTriggerBar={false}
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
    >
      <AcceleratorOperatorWorkspace
        snapshot={snapshot}
        headerPlacement="bottom"
        directoryHref={workspacePaths.directory}
        fleetHref={workspacePaths.fleet}
        campaignsHref={workspacePaths.campaigns}
      />
    </BfnWorkspaceShell>
  );
}

export async function renderBfnFleetPage() {
  const context = await requireBfnFleetPageRole();

  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  if (vertical !== "accelerator") {
    notFound();
  }

  const data = await loadAcceleratorFleetWorkspaceData({
    db,
    tenantId: context.tenant.id,
    tenantName: context.tenant.name ?? null,
  });
  const workspacePaths = buildAcceleratorWorkspacePaths(context.tenant.slug);
  const canManageCampaigns = ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(context.tenantRole);

  return (
    <BfnWorkspaceShell
      campaignsHref={canManageCampaigns ? workspacePaths.campaigns : null}
      counts={{
        directory: readCount(data?.counts?.portals),
        matches: readCount(data?.counts?.fleets),
      }}
      directoryHref={workspacePaths.directory}
      questionnairesHref={canManageCampaigns ? workspacePaths.questionnaires : null}
      sessionUserEmail={context.user.email ?? null}
      sessionUserName={readSessionUserName(context)}
      settingsHref={canManageCampaigns ? workspacePaths.settings : null}
      showMobileNavTriggerBar={false}
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
    >
      <AcceleratorFleetWorkspace
        canManagePortals={canManageCampaigns}
        data={data}
        directoryHref={workspacePaths.directory}
        tenantSlug={context.tenant.slug}
      />
    </BfnWorkspaceShell>
  );
}

export async function renderBfnCampaignsPage() {
  const context = await requireBfnCampaignsPageRole();

  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  if (vertical !== "accelerator") {
    notFound();
  }

  const snapshot = await loadOperatorWorkspaceSnapshot({
    db,
    tenantId: context.tenant.id,
    tenantRole: context.tenantRole,
    includeAllScopes: context.isPlatformAdmin,
  });

  return (
    <BfnWorkspaceShell
      campaignsHref={`/${context.tenant.slug}/dashboard/campaigns`}
      directoryHref={`/${context.tenant.slug}/directory`}
      questionnairesHref={`/${context.tenant.slug}/dashboard/questionnaires`}
      sessionUserEmail={context.user.email ?? null}
      sessionUserName={readSessionUserName(context)}
      settingsHref={`/${context.tenant.slug}/dashboard/settings`}
      lockViewport
      mobileTitle="Campaigns"
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
    >
      <SimplifiedCampaignAdminPage
        seed={snapshot.campaignStudio}
        directoryHref={`/${context.tenant.slug}/directory`}
      />
    </BfnWorkspaceShell>
  );
}

export async function renderBfnQuestionnairesPage() {
  const context = await requireBfnQuestionnairesPageRole();

  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  if (vertical !== "accelerator") {
    notFound();
  }

  const [snapshot, workspace, settings, productConfig] = await Promise.all([
    loadOperatorWorkspaceSnapshot({
      db,
      tenantId: context.tenant.id,
      tenantRole: context.tenantRole,
      includeAllScopes: context.isPlatformAdmin,
    }),
    loadAcceleratorQuestionnaireWorkspace({
      db,
      tenantId: context.tenant.id,
      tenantSlug: context.tenant.slug,
    }),
    loadAcceleratorAdminSettingsForTenant({
      db,
      tenantId: context.tenant.id,
      tenantName: context.tenant.name,
    }),
    loadAcceleratorTenantProductConfig({
      db,
      tenantId: context.tenant.id,
    }),
  ]);
  const workspacePaths = buildAcceleratorWorkspacePaths(context.tenant.slug);
  const aiHighlightColor = resolveAcceleratorTenantAiHighlightColor({
    configuredColor: settings.branding.aiHighlightColor,
    defaultColor: productConfig?.defaultAiHighlightColor ?? null,
  });

  return (
    <BfnWorkspaceShell
      campaignsHref={workspacePaths.campaigns}
      counts={{
        campaigns: readCount(snapshot.campaignStudio.presets.length),
        directory: readCount(snapshot.records.length),
        questionnaires: readCount(workspace.templates.length),
      }}
      directoryHref={workspacePaths.directory}
      mobileTitle="Questionnaires"
      questionnairesHref={workspacePaths.questionnaires}
      sessionUserEmail={context.user.email ?? null}
      sessionUserName={readSessionUserName(context)}
      settingsHref={workspacePaths.settings}
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
    >
      <AcceleratorQuestionnairesWorkspace
        aiHighlightColor={aiHighlightColor}
        campaignsHref={workspacePaths.campaigns}
        mode="deployedLibrary"
        tenantSlug={context.tenant.slug}
        templates={workspace.templates}
      />
    </BfnWorkspaceShell>
  );
}

export async function renderBfnSettingsPage() {
  const context = await requireBfnSettingsPageRole();

  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  if (vertical !== "accelerator") {
    notFound();
  }

  const [snapshot, tenantRowResult, productConfig, mentorAccess] = await Promise.all([
    loadOperatorWorkspaceSnapshot({
      db,
      tenantId: context.tenant.id,
      tenantRole: context.tenantRole,
      includeAllScopes: context.isPlatformAdmin,
    }),
    db
      .from("tenants")
      .select("settings")
      .eq("id", context.tenant.id)
      .maybeSingle(),
    loadAcceleratorTenantProductConfig({
      db,
      tenantId: context.tenant.id,
    }),
    loadAcceleratorMentorWorkspaceAccessSummaries({
      db,
      tenantId: context.tenant.id,
    }),
  ]);
  const discordInspector = await loadDiscordAgentOperatorInspector({
    db,
    tenantId: context.tenant.id,
    founderDetails: snapshot.founderDetails,
  });

  const founderDetailByPortalId = new Map(snapshot.founderDetails.map((detail) => [detail.portalId, detail] as const));
  const airtableSummary = buildAcceleratorAirtableSettingsSummary({
    connection: snapshot.rolloutSummary?.airtableFounderIntake ?? null,
    founderCount: snapshot.records.length,
    productConfig,
    recordsNeedingAttention: snapshot.records.filter((record) => (
      record.status === "needs_attention"
      || record.status === "blocked"
      || record.status === "in_review"
    )).length,
    reviewTaskCount: snapshot.reviewTasks.length,
  });

  return (
    <BfnWorkspaceShell
      campaignsHref={`/${context.tenant.slug}/dashboard/campaigns`}
      directoryHref={`/${context.tenant.slug}/directory`}
      mobileTitle="Settings"
      questionnairesHref={`/${context.tenant.slug}/dashboard/questionnaires`}
      sessionUserEmail={context.user.email ?? null}
      sessionUserName={readSessionUserName(context)}
      settingsHref={`/${context.tenant.slug}/dashboard/settings`}
      showMobileNavTriggerBar={false}
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
    >
      <AcceleratorAdminSettingsPage
        airtableSummary={airtableSummary}
      discordInspector={discordInspector}
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
      directoryHref={`/${context.tenant.slug}/directory`}
      teamHref={context.tenantRole === "owner" || context.tenantRole === "admin"
        ? `/${context.tenant.slug}/dashboard/team`
        : null}
      rolloutHref={isAcceleratorWorkspacePageEnabled(productConfig?.enabledPages, "rollout")
        ? `/${context.tenant.slug}/dashboard/rollout`
        : null}
      initialSettings={readAcceleratorAdminSettings(tenantRowResult.data?.settings, context.tenant.name)}
        initialMentors={snapshot.mentors}
        initialAssignments={snapshot.mentorAssignments}
        initialMentorAccess={mentorAccess}
        initialIntakeReviews={snapshot.intakeReviews}
        initialMentorRecommendations={snapshot.mentorAssignmentRecommendations}
        operatorCanControlReviewDecisions={context.tenantRole === "owner" || context.tenantRole === "admin"}
        founders={snapshot.records.map((record) => ({
          portalId: record.portalId,
          founderEmail: record.founderEmail,
          founderName: record.founderName,
          stage: founderDetailByPortalId.get(record.portalId)?.stage ?? null,
          startupName: record.startupName,
        }))}
      />
    </BfnWorkspaceShell>
  );
}

export async function renderBfnRolloutPage() {
  const context = await requireBfnRolloutPageRole();

  const db = getTenantCrudDb() ?? await createClient();
  const vertical = await loadTenantVertical(db, context.tenant.id);
  if (vertical !== "accelerator") {
    notFound();
  }

  const [snapshot, productConfig] = await Promise.all([
    loadOperatorWorkspaceSnapshot({
      db,
      tenantId: context.tenant.id,
      tenantRole: context.tenantRole,
      includeAllScopes: context.isPlatformAdmin,
    }),
    loadAcceleratorTenantProductConfig({
      db,
      tenantId: context.tenant.id,
    }),
  ]);
  if (!isAcceleratorWorkspacePageEnabled(productConfig?.enabledPages, "rollout")) {
    notFound();
  }
  const workspacePaths = buildAcceleratorWorkspacePaths(context.tenant.slug);
  const canManageCampaigns = ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(context.tenantRole);

  return (
    <BfnWorkspaceShell
      campaignsHref={canManageCampaigns ? workspacePaths.campaigns : null}
      counts={{
        activity: readCount(snapshot?.reviewTasks?.length),
        campaigns: readCount(snapshot?.campaignStudio?.presets?.length),
        directory: readCount(snapshot?.records?.length),
        matches: readCount(snapshot?.mentorAssignments?.length),
      }}
      directoryHref={workspacePaths.directory}
      mobileTitle="Rollout"
      questionnairesHref={canManageCampaigns ? workspacePaths.questionnaires : null}
      sessionUserEmail={context.user.email ?? null}
      sessionUserName={readSessionUserName(context)}
      settingsHref={canManageCampaigns ? workspacePaths.settings : null}
      tenantName={context.tenant.name}
      tenantSlug={context.tenant.slug}
    >
      <AcceleratorRolloutControlCenter
        tenantName={snapshot.tenantName}
        rolloutSummary={snapshot.rolloutSummary!}
        dashboardHref={workspacePaths.dashboard}
        fleetHref={workspacePaths.fleet}
        campaignsHref={workspacePaths.campaigns}
      />
    </BfnWorkspaceShell>
  );
}

export async function renderBfnDirectoryPage(
  searchParams: Promise<DirectorySearchParams> | DirectorySearchParams,
  options?: { basePath?: string },
) {
  const resolvedSearchParams = await searchParams;
  const tenant = await resolveTenantBySlug(BFN_ACCELERATOR_TENANT_SLUG);
  if (!tenant) notFound();

  const params = parseBfnDirectoryRequestParams(resolvedSearchParams);
  const basePath = options?.basePath ?? `/${tenant.slug}/directory`;
  const nextPath = buildBfnDirectoryHref({
    basePath,
    accessPortalSlug: params.accessPortalSlug,
    fromSlug: params.fromSlug,
    token: params.token,
    invite: params.invite,
    query: params.query,
    scope: params.scope,
    searchMode: params.searchMode,
  });

  const db = getDemoAdminClient();
  if (!db) {
    throw new Error("Database not configured");
  }

  const headerStore = await headers();
  const host = headerStore.get("x-forwarded-host") ?? headerStore.get("host");
  const supabase = await createClient(host);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const access = await resolveBfnDirectoryAccess({
    db,
    tenant,
    user: user ?? null,
    accessPortalSlug: params.accessPortalSlug,
    token: params.token,
    invite: params.invite,
    host,
  });

  if (!access.ok) {
    if (access.status === 401) {
      redirect(`/auth/login?next=${encodeURIComponent(nextPath)}`);
    }
    notFound();
  }

  const context = await loadAcceleratorNetworkDirectoryContext({
    db,
    tenantSlug: tenant.slug,
    fromSlug: params.fromSlug,
    profileHydration: "lazy",
  });

  if (!context) {
    notFound();
  }

  const hasInitialDirectoryContext = (params.query?.trim().length ?? 0) > 0 || Boolean(context.data.sourceProfile);
  const initialSearchMode = params.searchMode ?? "ai";
  const initialScope = params.scope ?? (hasInitialDirectoryContext ? "smart" : "all");
  const hydratedProfiles = hasInitialDirectoryContext
    ? hydrateAcceleratorNetworkDirectoryProfiles(context.visibleRecords)
    : [];
  const initialResultPage = hasInitialDirectoryContext
    ? buildDirectoryResultPage({
        matches: buildAcceleratorNetworkDirectoryRuleMatches({
          index: context.index,
          profiles: hydratedProfiles,
          query: params.query ?? "",
          sourceProfile: context.data.sourceProfile,
          settings: context.settings,
        }),
        scope: initialScope,
        page: 1,
        pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
      })
    : buildDefaultDirectoryBrowsePageFromRecords({
        records: context.visibleRecords,
        scope: initialScope,
        page: 1,
        pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
      });

  const accessPortalSlug = access.accessMode === "portal_holder" ? params.accessPortalSlug : null;
  const accessToken = access.accessMode === "portal_holder" ? params.token : null;
  const inviteToken = access.accessMode === "portal_holder" ? params.invite : null;
  const canManageCampaigns = access.accessMode === "member"
    && access.tenantRole !== null
    && ACCELERATOR_CAMPAIGN_WRITE_ROLES.includes(access.tenantRole);
  const useDashboardShell = canManageCampaigns;
  const workspacePaths = buildAcceleratorWorkspacePaths(tenant.slug);
  const campaignsHref = canManageCampaigns ? workspacePaths.campaigns : null;
  const questionnairesHref = canManageCampaigns ? workspacePaths.questionnaires : null;
  const settingsHref = canManageCampaigns ? workspacePaths.settings : null;
  const sidebarSnapshot = useDashboardShell
    ? await loadOperatorWorkspaceSnapshot({
        db,
        tenantId: tenant.id,
        tenantRole: access.tenantRole,
      })
    : null;
  const sidebarCounts = sidebarSnapshot
    ? {
        activity: sidebarSnapshot.reviewTasks.length,
        campaigns: sidebarSnapshot.campaignStudio.presets.length,
        directory: context.data.stats.totalProfiles,
        matches: sidebarSnapshot.mentorAssignments.length,
      } satisfies Partial<Record<"activity" | "campaigns" | "directory" | "matches", number>>
    : undefined;
  const clientData = projectAcceleratorNetworkDirectoryDataForClient(context.data, {
    includeProfiles: false,
  });
  const clientInitialMatches = initialResultPage.matches.map((match) => projectAcceleratorNetworkDirectoryMatchForClient(match));

  const directoryContent = (
    <BfnNetworkDirectory
      data={clientData}
      initialQuery={params.query ?? ""}
      initialMatches={clientInitialMatches}
      initialScope={initialScope}
      initialScopeCounts={initialResultPage.scopeCounts}
      initialSearchMode={initialSearchMode}
      initialTotalMatches={initialResultPage.totalMatches}
      initialTotalPages={initialResultPage.totalPages}
      baseHref={buildBfnDirectoryHref({
        basePath,
        accessPortalSlug,
        token: accessToken,
        invite: inviteToken,
      })}
      campaignsHref={campaignsHref}
      settingsHref={settingsHref}
      accessPortalSlug={accessPortalSlug}
      accessToken={accessToken}
      inviteToken={inviteToken}
      lockViewport={useDashboardShell}
      showSurfaceNav={!useDashboardShell}
    />
  );

  if (useDashboardShell) {
    return (
      <BfnWorkspaceShell
        campaignsHref={campaignsHref ?? workspacePaths.campaigns}
        counts={sidebarCounts}
        directoryHref={workspacePaths.directory}
        mobileTitle="Directory"
        questionnairesHref={questionnairesHref}
        sessionUserEmail={user?.email ?? null}
        sessionUserName={readSessionUserName({ user })}
        sidebarSections={<AcceleratorSidebarSavedSearchesSection tenantSlug={tenant.slug} />}
        settingsHref={settingsHref}
        showMobileNavTriggerBar={false}
        tenantName={tenant.name}
        tenantSlug={tenant.slug}
      >
        {directoryContent}
      </BfnWorkspaceShell>
    );
  }

  return directoryContent;
}

export function renderBfnFounderIntakePage() {
  return (
    <FounderIntakePageContent
      tenantSlug={BFN_ACCELERATOR_TENANT_SLUG}
      brandName={BFN_ACCELERATOR_BRAND_NAME}
    />
  );
}
