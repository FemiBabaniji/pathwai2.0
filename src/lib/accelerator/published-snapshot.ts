import type { AcceleratorDataPack, AcceleratorPresentation } from "@/lib/accelerator/packet/types";
import {
  normalizeResolvedAcceleratorTenantProductConfig,
  type ResolvedAcceleratorTenantProductConfig,
} from "@/lib/accelerator/productization";
import { normalizeAcceleratorDataPack } from "@/lib/accelerator/packet/normalize-data-pack";
import {
  normalizePortfolioStoredState,
  type PortfolioStoredState,
} from "@/lib/accelerator/portfolio/provenance";
import { buildPortfolioConflictMarkers } from "@/lib/accelerator/portfolio/conflicts";
import type { LoadedAcceleratorTemplate } from "@/lib/accelerator/repositories/template-repository.types";
import {
  normalizeAcceleratorTemplateDraft,
  type AcceleratorTemplateDraft,
  type AcceleratorTemplateSlug,
} from "@/lib/accelerator/templates";
import { isNonArrayRecord } from "@/lib/shared/type-guards";

type JsonObject = Record<string, unknown>;

export type AcceleratorPublishedTemplateSnapshot = {
  tenantId?: string | null;
  id: string | null;
  versionId: string | null;
  slug: AcceleratorTemplateSlug;
  ref: string;
  name: string;
  summary: string | null;
  version: number | null;
  draft: AcceleratorTemplateDraft;
  productConfig?: ResolvedAcceleratorTenantProductConfig | null;
};

export type AcceleratorPublishedSnapshot = {
  runtimeFamily: "accelerator" | "immigration";
  publishedAt: string | null;
  vertical: "accelerator";
  template: AcceleratorPublishedTemplateSnapshot;
  acceleratorDataPack: AcceleratorDataPack;
  portalDataPack: AcceleratorDataPack;
  acceleratorPresentation: AcceleratorPresentation;
  portfolioState?: PortfolioStoredState | null;
  portalLedger: PortfolioStoredState | null;
};

function readOptionalString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readOptionalNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function normalizeTemplateSlug(value: unknown): AcceleratorTemplateSlug {
  return value === "startup_portfolio" ? value : "startup_portfolio";
}

function readPublishedTemplateProductConfig(
  value: unknown,
): ResolvedAcceleratorTenantProductConfig | null {
  return isNonArrayRecord(value)
    ? normalizeResolvedAcceleratorTenantProductConfig(value as ResolvedAcceleratorTenantProductConfig)
    : null;
}

export function parseAcceleratorPublishedSnapshot(value: unknown): AcceleratorPublishedSnapshot | null {
  if (!isNonArrayRecord(value)) return null;
  const explicitRuntimeFamily = value.runtimeFamily;
  if (explicitRuntimeFamily !== "accelerator" && explicitRuntimeFamily !== "immigration") {
    return null;
  }
  if (value.vertical !== "accelerator") return null;
  if (!isNonArrayRecord(value.template)) return null;
  const rawPortalDataPack = isNonArrayRecord(value.portalDataPack)
    ? value.portalDataPack
    : value.acceleratorDataPack;
  if (!isNonArrayRecord(rawPortalDataPack)) return null;
  if (!isNonArrayRecord(value.acceleratorPresentation)) return null;

  const templateRecord = value.template as JsonObject;
  const draft = normalizeAcceleratorTemplateDraft({
    vertical: "accelerator",
    sections: Array.isArray(templateRecord.sections) ? templateRecord.sections : undefined,
    theme: isNonArrayRecord(templateRecord.theme) ? templateRecord.theme : undefined,
    widgetFamily: isNonArrayRecord(templateRecord.widgetFamily) ? templateRecord.widgetFamily : undefined,
    labels: isNonArrayRecord(templateRecord.labels) ? templateRecord.labels : undefined,
  });
  const acceleratorDataPack = normalizeAcceleratorDataPack(rawPortalDataPack) as AcceleratorDataPack;
  const productConfig = readPublishedTemplateProductConfig(templateRecord.productConfig);
  const portalLedger = normalizePortfolioStoredState(value.portalLedger ?? value.portfolioState) ?? null;
  const existingConflictMarkers = acceleratorDataPack.conflictMarkers ?? [];
  const conflictMarkers = existingConflictMarkers.length > 0
    ? existingConflictMarkers
    : buildPortfolioConflictMarkers({
        storedState: portalLedger,
      });

  return {
    runtimeFamily: explicitRuntimeFamily,
    publishedAt: readOptionalString(value.publishedAt),
    vertical: "accelerator",
    template: {
      tenantId: readOptionalString(templateRecord.tenantId),
      id: readOptionalString(templateRecord.id),
      versionId: readOptionalString(templateRecord.versionId),
      slug: normalizeTemplateSlug(templateRecord.slug),
      ref: readOptionalString(templateRecord.ref) ?? normalizeTemplateSlug(templateRecord.slug),
      name: readOptionalString(templateRecord.name) ?? "Startup Portfolio",
      summary: readOptionalString(templateRecord.summary),
      version: readOptionalNumber(templateRecord.version),
      draft,
      productConfig,
    },
    acceleratorDataPack: {
      ...acceleratorDataPack,
      ...(conflictMarkers.length > 0 ? { conflictMarkers } : {}),
    },
    portalDataPack: {
      ...acceleratorDataPack,
      ...(conflictMarkers.length > 0 ? { conflictMarkers } : {}),
    },
    acceleratorPresentation: value.acceleratorPresentation as AcceleratorPresentation,
    portfolioState: portalLedger,
    portalLedger,
  };
}

export function isAcceleratorPublishedSnapshot(value: unknown): value is AcceleratorPublishedSnapshot {
  return parseAcceleratorPublishedSnapshot(value) !== null;
}

export function buildLoadedAcceleratorTemplateFromPublishedSnapshot(
  snapshot: AcceleratorPublishedSnapshot,
): LoadedAcceleratorTemplate {
  return {
    tenantId: snapshot.template.tenantId,
    templateId: snapshot.template.id,
    versionId: snapshot.template.versionId,
    slug: snapshot.template.slug,
    ref: snapshot.template.ref,
    name: snapshot.template.name,
    summary: snapshot.template.summary,
    fleetId: null,
    version: snapshot.template.version,
    draft: snapshot.template.draft,
    productConfig: snapshot.template.productConfig ?? null,
  };
}
