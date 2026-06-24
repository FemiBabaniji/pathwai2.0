import { getAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import {
  getPortalAttentionDefinition,
  isPortalAttentionType,
  listPortalAttentionDefinitions,
  type PortalAttentionCompactDefinition,
  type PortalAttentionDefinition,
  type PortalAttentionExpandedDefinition,
  type PortalAttentionSectionTarget,
  type PortalAttentionStage,
  type PortalAttentionType,
} from "@/lib/portal/attention-registry";

type DbPortalAttentionRegistryRow = {
  key: string;
  label: string;
  description: string;
  source_label: string;
  compact_definition: unknown;
  expanded_definition: unknown;
  supported_stages: string[] | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

function readOptionalString(value: unknown) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function isPortalAttentionStage(value: unknown): value is PortalAttentionStage {
  return value === "discovery"
    || value === "recommendation"
    || value === "decision"
    || value === "delivery";
}

function isPortalAttentionSectionTarget(value: unknown): value is PortalAttentionSectionTarget {
  return value === "Messages"
    || value === "Files"
    || value === "Forms"
    || value === "Contracts"
    || value === "Billing";
}

function isPortalAttentionExpandedRenderer(
  value: unknown,
): value is PortalAttentionExpandedDefinition["renderer"] {
  return value === "forms_panel"
    || value === "messages_panel"
    || value === "files_panel"
    || value === "contracts_panel"
    || value === "billing_panel"
    || value === "approvals_panel"
    || value === "meetings_panel"
    || value === "tasks_panel"
    || value === "missing_info_panel"
    || value === "deliverables_panel"
    || value === "compliance_panel"
    || value === "onboarding_panel";
}

function normalizeCompactDefinition(
  value: unknown,
  fallback: PortalAttentionCompactDefinition,
  type: PortalAttentionType,
): PortalAttentionCompactDefinition {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return fallback;
  }

  const candidate = value as Record<string, unknown>;
  return {
    renderer: "list_row",
    iconKey: isPortalAttentionType(candidate.iconKey) ? candidate.iconKey : type,
    defaultLabel: readOptionalString(candidate.defaultLabel) ?? fallback.defaultLabel,
    defaultCta: readOptionalString(candidate.defaultCta) ?? fallback.defaultCta,
    defaultPrimary:
      typeof candidate.defaultPrimary === "boolean"
        ? candidate.defaultPrimary
        : fallback.defaultPrimary,
    targetSection: isPortalAttentionSectionTarget(candidate.targetSection)
      ? candidate.targetSection
      : fallback.targetSection,
  };
}

function normalizeExpandedDefinition(
  value: unknown,
  fallback: PortalAttentionExpandedDefinition,
): PortalAttentionExpandedDefinition {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return fallback;
  }

  const candidate = value as Record<string, unknown>;
  return {
    renderer: isPortalAttentionExpandedRenderer(candidate.renderer)
      ? candidate.renderer
      : fallback.renderer,
    defaultTitle: readOptionalString(candidate.defaultTitle) ?? fallback.defaultTitle,
    defaultBody: readOptionalString(candidate.defaultBody) ?? fallback.defaultBody,
    defaultLayout:
      candidate.defaultLayout === "half" || candidate.defaultLayout === "full"
        ? candidate.defaultLayout
        : fallback.defaultLayout,
    consumesPortalSpace:
      typeof candidate.consumesPortalSpace === "boolean"
        ? (candidate.consumesPortalSpace || fallback.consumesPortalSpace)
        : fallback.consumesPortalSpace,
  };
}

function normalizeStages(value: unknown, fallback: PortalAttentionStage[]) {
  if (!Array.isArray(value)) {
    return fallback;
  }

  const stages = value.filter(isPortalAttentionStage);
  return stages.length > 0 ? stages : fallback;
}

function normalizePortalAttentionRegistryRow(row: DbPortalAttentionRegistryRow): PortalAttentionDefinition | null {
  if (!isPortalAttentionType(row.key)) {
    return null;
  }

  const fallback = getPortalAttentionDefinition(row.key);

  return {
    type: row.key,
    label: readOptionalString(row.label) ?? fallback.label,
    description: readOptionalString(row.description) ?? fallback.description,
    sourceLabel: readOptionalString(row.source_label) ?? fallback.sourceLabel,
    supportedStages: normalizeStages(row.supported_stages, fallback.supportedStages),
    sortOrder: Number.isFinite(row.sort_order) ? row.sort_order : fallback.sortOrder,
    compact: normalizeCompactDefinition(row.compact_definition, fallback.compact, row.key),
    expanded: normalizeExpandedDefinition(row.expanded_definition, fallback.expanded),
  };
}

async function getReadClient() {
  const admin = getAdminClient();
  if (admin) return admin;
  return createClient();
}

type UntypedPortalAttentionQueryResult = Promise<{
  data: unknown;
  error: unknown;
}>;

type UntypedPortalAttentionTableClient = {
  select: (columns: string) => {
    eq: (column: string, value: unknown) => {
      order: (column: string, options: { ascending: boolean }) => UntypedPortalAttentionQueryResult;
    };
  };
};

export async function listPortalAttentionTypesFromDb(): Promise<PortalAttentionDefinition[]> {
  const supabase = await getReadClient();

  const tableClient = (supabase.from as unknown as (table: string) => UntypedPortalAttentionTableClient)(
    "portal_attention_type_registry",
  );

  const { data, error } = await tableClient
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !Array.isArray(data) || data.length === 0) {
    if (error) {
      console.error("Failed to load portal attention registry:", error);
    }
    return listPortalAttentionDefinitions();
  }

  const definitions = (data as DbPortalAttentionRegistryRow[])
    .map(normalizePortalAttentionRegistryRow)
    .filter((value): value is PortalAttentionDefinition => Boolean(value))
    .sort((left, right) => left.sortOrder - right.sortOrder);

  return definitions.length > 0 ? definitions : listPortalAttentionDefinitions();
}

export async function getPortalAttentionRegistryMapFromDb() {
  const definitions = await listPortalAttentionTypesFromDb();
  return Object.fromEntries(
    definitions.map((definition) => [definition.type, definition]),
  ) as Record<PortalAttentionType, PortalAttentionDefinition>;
}
