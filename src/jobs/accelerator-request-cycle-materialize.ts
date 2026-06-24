import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildAcceleratorRequestCycleKey,
  computeAcceleratorRequestNextRunAt,
  isRecurringAcceleratorRequest,
} from "@/lib/accelerator/request-config";
import { loadAcceleratorAdminSettingsForTenant } from "@/lib/accelerator/admin-settings";
import {
  resolveAcceleratorNotificationPresetFromConfig,
} from "@/lib/accelerator/productization";
import { loadAcceleratorTenantProductConfig } from "@/lib/accelerator/productization/tenant-product-config-load";
import {
  loadFounderNotificationCampaignRecords,
  type FounderNotificationCampaignRecord,
} from "@/lib/accelerator/notifications/founder-campaign-records";
import {
  loadAcceleratorQuestionnaireTemplates,
  loadAcceleratorQuestionnaireTemplatesAcrossTenants,
  type AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates";
import {
  isAcceleratorRequestTemplate,
  publishAcceleratorRequestCampaignRun,
  readAcceleratorRequestConfigForTemplate,
} from "@/lib/accelerator/requests";
import { loadTenantPortfolioIndex } from "@/lib/accelerator/tenant-controller/load-tenant-portfolio-index";
import type { QueueJobDefinition } from "@/lib/queue/types";

type TenantRow = {
  id: string;
  slug: string | null;
  name: string | null;
  status: string | null;
};

type TenantDomainRow = {
  tenant_id: string;
  hostname: string | null;
  is_primary: boolean | null;
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function compareIso(left: string | null | undefined, right: string | null | undefined) {
  return new Date(right ?? 0).getTime() - new Date(left ?? 0).getTime();
}

function isTenantActive(row: TenantRow | null | undefined) {
  return row?.status !== "suspended" && row?.status !== "archived";
}

function resolvePrimaryHostname(args: {
  tenantSlug: string;
  domains: readonly TenantDomainRow[];
}) {
  return readString(
    args.domains.find((domain) => domain.is_primary)?.hostname
    ?? args.domains[0]?.hostname,
  ) ?? `${args.tenantSlug}.coarray.com`;
}

function resolveMaterializationAnchor(args: {
  template: AcceleratorQuestionnaireTemplateRecord;
  campaignRecords: readonly FounderNotificationCampaignRecord[];
}) {
  const latestRun = [...args.campaignRecords]
    .filter((record) => readString(record.metadata.questionnaireTemplateSlug) === args.template.questionnaireSlug)
    .sort((left, right) => compareIso(
      left.sentAt ?? left.scheduledAt ?? left.createdAt,
      right.sentAt ?? right.scheduledAt ?? right.createdAt,
    ))[0] ?? null;

  const anchorIso = latestRun
    ? latestRun.sentAt ?? latestRun.scheduledAt ?? latestRun.createdAt
    : readString(args.template.metadata.requestActivatedAt)
      ?? args.template.updatedAt
      ?? args.template.createdAt;

  if (!anchorIso) return null;
  const anchor = new Date(anchorIso);
  return Number.isNaN(anchor.getTime()) ? null : anchor;
}

function hasCycleBeenMaterialized(args: {
  campaignRecords: readonly FounderNotificationCampaignRecord[];
  template: AcceleratorQuestionnaireTemplateRecord;
  cycleKey: string;
}) {
  return args.campaignRecords.some((record) => (
    readString(record.metadata.questionnaireTemplateSlug) === args.template.questionnaireSlug
    && readString(record.metadata.cycleKey) === args.cycleKey
  ));
}

async function materializeTenantRecurringRequests(args: {
  db: SupabaseClient;
  tenant: TenantRow;
  templates: readonly AcceleratorQuestionnaireTemplateRecord[];
  now: Date;
}) {
  const tenantSlug = readString(args.tenant.slug) ?? args.tenant.id;
  const tenantName = readString(args.tenant.name) ?? tenantSlug;
  const [domainsResult, index, adminSettings, productConfig, campaignRecords] = await Promise.all([
    args.db
      .from("tenant_domains")
      .select("tenant_id, hostname, is_primary")
      .eq("tenant_id", args.tenant.id),
    loadTenantPortfolioIndex({
      db: args.db,
      tenantId: args.tenant.id,
    }),
    loadAcceleratorAdminSettingsForTenant({
      db: args.db,
      tenantId: args.tenant.id,
      tenantName,
    }),
    loadAcceleratorTenantProductConfig({
      db: args.db,
      tenantId: args.tenant.id,
    }).catch(() => null),
    loadFounderNotificationCampaignRecords({
      db: args.db,
      tenantId: args.tenant.id,
      limit: 1000,
    }),
  ]);

  if (!index) {
    return {
      tenantId: args.tenant.id,
      processedTemplates: args.templates.length,
      createdCycles: 0,
      skippedTemplates: args.templates.length,
      reason: "tenant_index_unavailable",
    };
  }

  if (domainsResult.error) {
    throw new Error(domainsResult.error.message || "Failed to load tenant domains for recurring requests");
  }

  const tenantHostname = resolvePrimaryHostname({
    tenantSlug,
    domains: Array.isArray(domainsResult.data) ? domainsResult.data as TenantDomainRow[] : [],
  });
  const notificationPreset = productConfig
    ? resolveAcceleratorNotificationPresetFromConfig(productConfig)
    : null;
  const materializedCycleKeys = new Set(
    campaignRecords
      .map((record) => readString(record.metadata.cycleKey))
      .filter((value): value is string => Boolean(value)),
  );

  let createdCycles = 0;
  let skippedTemplates = 0;
  const created: Array<{
    requestSlug: string;
    cycleKey: string;
    cycleLabel: string;
    campaignId: string;
  }> = [];

  for (const template of args.templates) {
    const config = readAcceleratorRequestConfigForTemplate(template);
    if (!isRecurringAcceleratorRequest(config) || template.status !== "live") {
      skippedTemplates += 1;
      continue;
    }

    const anchor = resolveMaterializationAnchor({
      template,
      campaignRecords,
    });
    if (!anchor) {
      skippedTemplates += 1;
      continue;
    }

    const nextRunAt = computeAcceleratorRequestNextRunAt({
      config,
      now: anchor,
    });
    if (!nextRunAt || nextRunAt.getTime() > args.now.getTime()) {
      skippedTemplates += 1;
      continue;
    }

    const cycleKey = buildAcceleratorRequestCycleKey({
      questionnaireSlug: template.questionnaireSlug,
      config,
      runAt: nextRunAt,
    });
    if (materializedCycleKeys.has(cycleKey) || hasCycleBeenMaterialized({
      campaignRecords,
      template,
      cycleKey,
    })) {
      skippedTemplates += 1;
      continue;
    }

    const result = await publishAcceleratorRequestCampaignRun({
      db: args.db,
      template,
      actorUserId: "system",
      actorType: "system",
      tenant: {
        id: args.tenant.id,
        name: tenantName,
        slug: tenantSlug,
        hostname: tenantHostname,
      },
      index,
      adminSettings,
      notificationPreset,
      mode: "send",
      runAt: nextRunAt,
      config,
    });

    materializedCycleKeys.add(cycleKey);
    created.push({
      requestSlug: template.questionnaireSlug,
      cycleKey: result.cycleKey,
      cycleLabel: result.cycleLabel,
      campaignId: result.campaign.id,
    });
    createdCycles += 1;
  }

  return {
    tenantId: args.tenant.id,
    processedTemplates: args.templates.length,
    createdCycles,
    skippedTemplates,
    created,
  };
}

export const acceleratorRequestCycleMaterializeJob: QueueJobDefinition<"accelerator.request-cycle.materialize"> = {
  jobName: "accelerator.request-cycle.materialize",
  async handler({ db, job, now }) {
    const payload = job.payload;
    const scopedTenantId = payload.tenantId ?? job.tenantId ?? null;
    const rawTemplates = scopedTenantId
      ? await loadAcceleratorQuestionnaireTemplates({
        db,
        tenantId: scopedTenantId,
      })
      : await loadAcceleratorQuestionnaireTemplatesAcrossTenants({
        db,
        status: "live",
        deliveryMode: "portal_request",
      });

    const templates = rawTemplates
      .filter((template) => template.status === "live")
      .filter((template) => isAcceleratorRequestTemplate(template))
      .filter((template) => isRecurringAcceleratorRequest(readAcceleratorRequestConfigForTemplate(template)));

    if (templates.length === 0) {
      return {
        processedTenants: 0,
        processedTemplates: 0,
        createdCycles: 0,
      };
    }

    const tenantIds = [...new Set(templates.map((template) => template.tenantId))];
    const { data, error } = await db
      .from("tenants")
      .select("id, slug, name, status")
      .in("id", tenantIds);

    if (error) {
      throw new Error(error.message || "Failed to load tenants for recurring request materialization");
    }

    const tenantsById = new Map(
      ((data ?? []) as TenantRow[]).map((tenant) => [tenant.id, tenant] as const),
    );
    const groupedTemplates = new Map<string, AcceleratorQuestionnaireTemplateRecord[]>();
    for (const template of templates) {
      groupedTemplates.set(template.tenantId, [...(groupedTemplates.get(template.tenantId) ?? []), template]);
    }

    const results = [];
    const sortedTenantIds = [...groupedTemplates.keys()].sort((left, right) => left.localeCompare(right));
    for (const tenantId of sortedTenantIds) {
      const tenant = tenantsById.get(tenantId) ?? null;
      if (!tenant || !isTenantActive(tenant)) {
        continue;
      }

      results.push(await materializeTenantRecurringRequests({
        db,
        tenant,
        templates: groupedTemplates.get(tenantId) ?? [],
        now,
      }));
    }

    return {
      tenantIds: results.map((result) => result.tenantId),
      processedTenants: results.length,
      processedTemplates: results.reduce((sum, result) => sum + result.processedTemplates, 0),
      createdCycles: results.reduce((sum, result) => sum + result.createdCycles, 0),
      skippedTemplates: results.reduce((sum, result) => sum + result.skippedTemplates, 0),
    };
  },
};
