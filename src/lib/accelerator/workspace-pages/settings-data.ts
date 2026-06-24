import { readAcceleratorAdminSettings } from "@/lib/accelerator/admin-settings";
import { loadDiscordAgentOperatorInspector } from "@/lib/accelerator/discord-agent/inspector";
import { buildAcceleratorAirtableSettingsSummary } from "@/lib/accelerator/settings/airtable";
import { loadAcceleratorSettingsPageSeed } from "@/lib/accelerator/settings-page-seed";
import type { EnabledAcceleratorWorkspaceContext } from "@/lib/accelerator/workspace-page";

export function loadAcceleratorSettingsWorkspacePageData(args: {
  workspace: EnabledAcceleratorWorkspaceContext;
}) {
  const { workspace } = args;
  const settingsSeedPromise = loadAcceleratorSettingsPageSeed({
    db: workspace.db,
    tenantId: workspace.tenant.id,
    tenantName: workspace.tenant.name,
    tenantSlug: workspace.tenant.slug,
    tenantHostname: workspace.tenant.hostname,
  });
  const tenantRowResultPromise = workspace.db
    .from("tenants")
    .select("settings")
    .eq("id", workspace.tenant.id)
    .maybeSingle();

  return {
    discordInspectorPromise: settingsSeedPromise.then((settingsSeed) => loadDiscordAgentOperatorInspector({
      db: workspace.db,
      tenantId: workspace.tenant.id,
      founderDetails: settingsSeed.founderDetails,
    })),
    pageDataPromise: Promise.all([
      settingsSeedPromise,
      tenantRowResultPromise,
    ]).then(([settingsSeed, tenantRowResult]) => ({
      airtableSummary: buildAcceleratorAirtableSettingsSummary({
        connection: settingsSeed.airtableFounderIntake ?? null,
        founderCount: settingsSeed.founderCount,
        productConfig: workspace.productConfig,
        recordsNeedingAttention: settingsSeed.recordsNeedingAttention,
        reviewTaskCount: settingsSeed.reviewTaskCount,
      }),
      founders: settingsSeed.founders,
      initialAssignments: settingsSeed.initialAssignments,
      initialIntakeReviews: settingsSeed.initialIntakeReviews,
      initialMentorAccess: settingsSeed.initialMentorAccess,
      initialMentorRecommendations: settingsSeed.initialMentorRecommendations,
      initialMentors: settingsSeed.initialMentors,
      initialSettings: readAcceleratorAdminSettings(tenantRowResult.data?.settings, workspace.tenant.name),
    })),
  };
}

export type AcceleratorSettingsWorkspacePageData = ReturnType<typeof loadAcceleratorSettingsWorkspacePageData>;
