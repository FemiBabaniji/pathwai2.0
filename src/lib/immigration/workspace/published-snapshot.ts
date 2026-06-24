import type {
  PortalPublishedTemplateSnapshot,
} from "@/lib/portal-system/published-snapshot";
import type { ResolvedPortalTenantProductConfig } from "@/lib/portal-system/productization";
import {
  normalizePortalTemplateDraft,
  type PortalTemplateDraft,
  type PortalTemplateSlug,
} from "@/lib/portal-system/templates";
import { isNonArrayRecord } from "@/lib/shared/type-guards";
import type {
  ImmigrationWorkspacePublishedDescriptor,
  ImmigrationWorkspacePublicSnapshot,
} from "./types";

type JsonObject = Record<string, unknown>;

function readOptionalString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readOptionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeTemplateSlug(value: unknown): PortalTemplateSlug {
  return value === "startup_portfolio" ? value : "startup_portfolio";
}

function readPublishedTemplateProductConfig(
  value: unknown,
): ResolvedPortalTenantProductConfig | null {
  return isNonArrayRecord(value)
    ? value as ResolvedPortalTenantProductConfig
    : null;
}

function parseTemplate(value: unknown): PortalPublishedTemplateSnapshot | null {
  if (!isNonArrayRecord(value)) return null;
  const templateRecord = value as JsonObject;
  const draft = normalizePortalTemplateDraft({
    vertical: "accelerator",
    sections: Array.isArray(templateRecord.sections) ? templateRecord.sections : undefined,
    theme: isNonArrayRecord(templateRecord.theme) ? templateRecord.theme : undefined,
    widgetFamily: isNonArrayRecord(templateRecord.widgetFamily) ? templateRecord.widgetFamily : undefined,
    labels: isNonArrayRecord(templateRecord.labels) ? templateRecord.labels : undefined,
  }) as PortalTemplateDraft;

  return {
    tenantId: readOptionalString(templateRecord.tenantId),
    id: readOptionalString(templateRecord.id),
    versionId: readOptionalString(templateRecord.versionId),
    slug: normalizeTemplateSlug(templateRecord.slug),
    ref: readOptionalString(templateRecord.ref) ?? normalizeTemplateSlug(templateRecord.slug),
    name: readOptionalString(templateRecord.name) ?? "Immigration Workspace",
    summary: readOptionalString(templateRecord.summary),
    version: readOptionalNumber(templateRecord.version),
    draft,
    productConfig: readPublishedTemplateProductConfig(templateRecord.productConfig),
  };
}

export function buildImmigrationWorkspacePublishedDescriptor(args: {
  template: {
    tenantId?: string | null;
    templateId: string | null;
    versionId: string | null;
    slug: PortalTemplateSlug;
    ref: string;
    name: string;
    summary: string | null;
    version: number | null;
    draft: PortalTemplateDraft;
    productConfig?: ResolvedPortalTenantProductConfig | null;
  };
  publishedAt?: string | null;
  claimEmail?: string | null;
  portalName?: string | null;
  clientName?: string | null;
  ownerName?: string | null;
}): ImmigrationWorkspacePublishedDescriptor {
  return {
    runtimeFamily: "immigration",
    vertical: "immigration_workspace",
    snapshotKind: "immigration_workspace_v2",
    workspaceVersion: 2,
    publishedAt: args.publishedAt ?? new Date().toISOString(),
    claimEmail: readOptionalString(args.claimEmail),
    portalSummary: {
      portalName: readOptionalString(args.portalName),
      clientName: readOptionalString(args.clientName),
      ownerName: readOptionalString(args.ownerName),
    },
    template: {
      tenantId: args.template.tenantId,
      id: args.template.templateId,
      versionId: args.template.versionId,
      slug: args.template.slug,
      ref: args.template.ref,
      name: args.template.name,
      summary: args.template.summary,
      version: args.template.version,
      draft: args.template.draft,
      productConfig: args.template.productConfig ?? null,
    },
  };
}

export function parseImmigrationWorkspacePublishedDescriptor(
  value: unknown,
): ImmigrationWorkspacePublishedDescriptor | null {
  if (!isNonArrayRecord(value)) return null;
  if (value.runtimeFamily !== "immigration") return null;
  if (value.vertical !== "immigration_workspace") return null;
  if (value.snapshotKind !== "immigration_workspace_v2") return null;
  const template = parseTemplate(value.template);
  if (!template) return null;

  const portalSummary = isNonArrayRecord(value.portalSummary)
    ? value.portalSummary
    : {};

  return {
    runtimeFamily: "immigration",
    vertical: "immigration_workspace",
    snapshotKind: "immigration_workspace_v2",
    workspaceVersion: 2,
    publishedAt: readOptionalString(value.publishedAt),
    claimEmail: readOptionalString(value.claimEmail),
    portalSummary: {
      portalName: readOptionalString(portalSummary.portalName),
      clientName: readOptionalString(portalSummary.clientName),
      ownerName: readOptionalString(portalSummary.ownerName),
    },
    template,
  };
}

export function isImmigrationWorkspacePublicSnapshot(
  value: unknown,
): value is ImmigrationWorkspacePublicSnapshot {
  return Boolean(
    parseImmigrationWorkspacePublishedDescriptor(value)
    && isNonArrayRecord((value as Record<string, unknown>).workspace),
  );
}
