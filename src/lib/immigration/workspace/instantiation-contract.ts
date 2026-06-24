import type { SupabaseClient } from "@supabase/supabase-js";
import {
  findImmigrationStageDefinition,
  IMMIGRATION_STAGE_DEFINITIONS,
} from "./config";
import type {
  ImmigrationCaseBlueprint,
  ImmigrationCaseBlueprintAiProfile,
  ImmigrationCaseBlueprintRequestPack,
  ImmigrationCaseBlueprintStageOverlay,
  ImmigrationCaseBlueprintSummary,
  ImmigrationCaseBlueprintWidgetProfile,
  ImmigrationCaseInstantiationSummary,
  ImmigrationCaseResolvedContract,
  ImmigrationWorkspaceDocumentRequirementSummary,
  ImmigrationWorkspaceInfoRequestSummary,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestKind,
  ImmigrationWorkspaceRequestSurfaceType,
  ImmigrationWorkspaceStageKey,
} from "./types";

type QueryableDb = SupabaseClient;

type JsonRecord = Record<string, unknown>;

type BlueprintRow = {
  id: string;
  tenant_id?: string | null;
  slug: string;
  title: string;
  summary?: string | null;
  version?: number | null;
  default_matter_type?: string | null;
  default_pathway?: string | null;
  default_stream?: string | null;
  default_jurisdiction?: string | null;
  default_current_stage_key?: ImmigrationWorkspaceStageKey | null;
  default_risk_status?: "watching" | "needs_attention" | "blocked" | "healthy" | null;
  default_verification_status?: "pending" | "in_review" | "verified" | null;
  is_active?: boolean | null;
};

type StageOverlayRow = {
  blueprint_id: string;
  stage_key: ImmigrationWorkspaceStageKey;
  is_enabled?: boolean | null;
  stage_label_override?: string | null;
  owner_summary_override?: string | null;
};

type RequestPackRow = {
  id: string;
  blueprint_id: string;
  slug: string;
  group_key: string;
  group_title: string;
  group_description?: string | null;
  stage_key: ImmigrationWorkspaceStageKey;
  title: string;
  description?: string | null;
  surface_type: ImmigrationWorkspaceRequestSurfaceType;
  request_kind: ImmigrationWorkspaceRequestKind;
  priority: string;
  blocking: boolean;
  due_offset_days?: number | null;
  person_scope: ImmigrationCaseBlueprintRequestPack["personScope"];
  enabled_by_default?: boolean | null;
  materialize_on_instantiation?: boolean | null;
  rationale?: string | null;
  document_class?: string | null;
  canonical_paths?: unknown;
  questionnaire_template_json?: unknown;
  document_requirement_json?: unknown;
  info_request_json?: unknown;
};

type WidgetProfileRow = {
  blueprint_id: string;
  widget_type: ImmigrationCaseBlueprintWidgetProfile["widgetType"];
  widget_key: string;
  stage_key?: ImmigrationWorkspaceStageKey | null;
  placement?: string | null;
  visibility_scope?: string | null;
  status?: string | null;
  priority?: number | null;
  drill_surface?: ImmigrationCaseBlueprintWidgetProfile["drillSurface"] | null;
  summary?: string | null;
  metadata?: JsonRecord | null;
};

type AiProfileRow = {
  blueprint_id: string;
  profile_key: string;
  assistant_scope?: string | null;
  escalation_message?: string | null;
  booking_escalation_preferred?: boolean | null;
  metadata?: JsonRecord | null;
  is_active?: boolean | null;
};

export type ImmigrationCaseContractOverrideInput = {
  matterType?: string | null;
  pathway?: string | null;
  stream?: string | null;
  jurisdiction?: string | null;
  currentStageKey?: ImmigrationWorkspaceStageKey | null;
  riskStatus?: "watching" | "needs_attention" | "blocked" | "healthy" | null;
  verificationStatus?: "pending" | "in_review" | "verified" | null;
  deadlineAt?: string | null;
  summary?: string | null;
};

export type ImmigrationCaseStarterPackAdjustmentInput = {
  packSlug: string;
  enabled?: boolean | null;
  dueOffsetDays?: number | null;
  blocking?: boolean | null;
};

export type ImmigrationCaseInstantiationInput = {
  blueprintId: string;
  clientName: string;
  portalName: string;
  claimEmail?: string | null;
  principalApplicant: {
    displayName: string;
    email?: string | null;
    citizenship?: string | null;
    residenceCountry?: string | null;
    dateOfBirth?: string | null;
  };
  familyMembers?: Array<{
    roleKey: "spouse" | "child" | "dependent" | "sponsor";
    displayName: string;
    email?: string | null;
    relationshipLabel?: string | null;
    citizenship?: string | null;
    residenceCountry?: string | null;
    dateOfBirth?: string | null;
    accompanying?: boolean;
  }> | null;
  contractOverrides?: ImmigrationCaseContractOverrideInput | null;
  starterPackAdjustments?: ImmigrationCaseStarterPackAdjustmentInput[] | null;
  initialConsultantNote?: string | null;
};

export type ImmigrationCaseInstantiationPreview = {
  contract: ImmigrationCaseResolvedContract;
  summary: {
    declaredFacts: Array<{ label: string; value: string }>;
    obligationGroups: Array<{
      title: string;
      stageLabel: string;
      items: string[];
    }>;
    widgets: Array<{
      label: string;
      detail: string;
    }>;
  };
};

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readStringArray(value: unknown) {
  if (!Array.isArray(value)) return [] as string[];
  return value
    .map((entry) => readString(entry))
    .filter((entry): entry is string => Boolean(entry));
}

function readRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as JsonRecord
    : null;
}

function normalizeQuestionnaireTemplate(value: unknown): ImmigrationWorkspaceQuestionnaireTemplate | null {
  const record = readRecord(value);
  const id = readString(record?.id);
  const title = readString(record?.title);
  if (!id || !title || !Array.isArray(record?.questions)) {
    return null;
  }

  const questions = record.questions
    .map((question) => {
      const item = readRecord(question);
      const questionId = readString(item?.id);
      const label = readString(item?.label);
      const type: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number]["type"] | null =
        item?.type === "text" || item?.type === "textarea" || item?.type === "date" || item?.type === "single_select"
          ? item.type
          : null;
      if (!questionId || !label || !type) {
        return null;
      }

      return {
        id: questionId,
        label,
        type,
        required: item?.required !== false,
        helpText: readString(item?.helpText),
        canonicalPath: readString(item?.canonicalPath),
        metadata: readRecord(item?.metadata),
        options: Array.isArray(item?.options)
          ? item.options
              .map((option) => {
                const optionRecord = readRecord(option);
                const optionId = readString(optionRecord?.id);
                const optionLabel = readString(optionRecord?.label);
                return optionId && optionLabel ? { id: optionId, label: optionLabel } : null;
              })
              .filter((option): option is { id: string; label: string } => Boolean(option))
          : [],
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry));

  return {
    id,
    title,
    description: readString(record.description),
    questions,
  };
}

function normalizeDocumentRequirement(value: unknown): ImmigrationWorkspaceDocumentRequirementSummary | null {
  const record = readRecord(value);
  if (!record) return null;
  return {
    label: readString(record.label),
    acceptedTypes: readStringArray(record.acceptedTypes),
    maxFiles: readNumber(record.maxFiles),
  };
}

function normalizeInfoRequest(value: unknown): ImmigrationWorkspaceInfoRequestSummary | null {
  const record = readRecord(value);
  if (!record) return null;
  return {
    body: readString(record.body),
    acknowledgementLabel: readString(record.acknowledgementLabel) ?? "Acknowledge",
    acknowledgeRequired: record.acknowledgeRequired !== false,
    attachments: Array.isArray(record.attachments)
      ? record.attachments
          .map((attachment, index) => {
            const attachmentRecord = readRecord(attachment);
            const label = readString(attachmentRecord?.label);
            if (!label) return null;
            return {
              id: readString(attachmentRecord?.id) ?? `attachment-${index + 1}`,
              label,
              href: readString(attachmentRecord?.href),
              meta: readString(attachmentRecord?.meta),
            };
          })
          .filter((attachment): attachment is NonNullable<typeof attachment> => Boolean(attachment))
      : [],
  };
}

function normalizeBlueprintSummary(args: {
  row: BlueprintRow;
  requestPacks: ImmigrationCaseBlueprintRequestPack[];
  widgetProfiles: ImmigrationCaseBlueprintWidgetProfile[];
}): ImmigrationCaseBlueprintSummary {
  const { row, requestPacks, widgetProfiles } = args;
  return {
    id: String(row.id),
    slug: row.slug,
    title: row.title,
    summary: readString(row.summary),
    version: row.version ?? 1,
    tenantId: readString(row.tenant_id),
    defaults: {
      matterType: readString(row.default_matter_type),
      pathway: readString(row.default_pathway),
      stream: readString(row.default_stream),
      jurisdiction: readString(row.default_jurisdiction),
      currentStageKey: row.default_current_stage_key ?? "eligibility_assessment",
      riskStatus: row.default_risk_status ?? "watching",
      verificationStatus: row.default_verification_status ?? "in_review",
    },
    requestPackCount: requestPacks.length,
    widgetCount: widgetProfiles.length,
    starterPacks: requestPacks.map((pack) => ({
      slug: pack.slug,
      title: pack.title,
      stageKey: pack.stageKey,
      surfaceType: pack.surfaceType,
      blocking: pack.blocking,
    })),
    widgetPreview: widgetProfiles.map((widget) => ({
      widgetType: widget.widgetType,
      widgetKey: widget.widgetKey,
      drillSurface: widget.drillSurface,
    })),
  };
}

function selectPreferredBlueprintRows(rows: BlueprintRow[], tenantId: string) {
  const selectedBySlug = new Map<string, BlueprintRow>();
  for (const row of rows) {
    const current = selectedBySlug.get(row.slug);
    const rowIsTenant = readString(row.tenant_id) === tenantId;
    const currentIsTenant = readString(current?.tenant_id) === tenantId;
    if (!current || (rowIsTenant && !currentIsTenant)) {
      selectedBySlug.set(row.slug, row);
    }
  }
  return [...selectedBySlug.values()].filter((row) => row.is_active !== false);
}

async function loadBlueprintCatalog(args: {
  db: QueryableDb;
  tenantId: string;
}) {
  const blueprintResult = await args.db
    .from("immigration_case_blueprints")
    .select("id, tenant_id, slug, title, summary, version, default_matter_type, default_pathway, default_stream, default_jurisdiction, default_current_stage_key, default_risk_status, default_verification_status, is_active")
    .or(`tenant_id.eq.${args.tenantId},tenant_id.is.null`)
    .eq("is_active", true)
    .order("tenant_id", { ascending: false })
    .order("title", { ascending: true });

  if (blueprintResult.error) {
    throw new Error(blueprintResult.error.message || "Failed to load immigration case blueprints");
  }

  const selectedRows = selectPreferredBlueprintRows((blueprintResult.data ?? []) as BlueprintRow[], args.tenantId);
  const blueprintIds = selectedRows.map((row) => String(row.id));
  if (blueprintIds.length === 0) {
    return [] as ImmigrationCaseBlueprint[];
  }

  const [overlayResult, requestPackResult, widgetResult, aiResult] = await Promise.all([
    args.db
      .from("immigration_case_blueprint_stage_overlays")
      .select("blueprint_id, stage_key, is_enabled, stage_label_override, owner_summary_override")
      .in("blueprint_id", blueprintIds),
    args.db
      .from("immigration_case_blueprint_request_packs")
      .select("id, blueprint_id, slug, group_key, group_title, group_description, stage_key, title, description, surface_type, request_kind, priority, blocking, due_offset_days, person_scope, enabled_by_default, materialize_on_instantiation, rationale, document_class, canonical_paths, questionnaire_template_json, document_requirement_json, info_request_json")
      .in("blueprint_id", blueprintIds)
      .order("group_key", { ascending: true })
      .order("slug", { ascending: true }),
    args.db
      .from("immigration_case_blueprint_widget_profiles")
      .select("blueprint_id, widget_type, widget_key, stage_key, placement, visibility_scope, status, priority, drill_surface, summary, metadata")
      .in("blueprint_id", blueprintIds)
      .order("priority", { ascending: true }),
    args.db
      .from("immigration_case_blueprint_ai_profiles")
      .select("blueprint_id, profile_key, assistant_scope, escalation_message, booking_escalation_preferred, metadata, is_active")
      .in("blueprint_id", blueprintIds)
      .eq("is_active", true),
  ]);

  if (overlayResult.error || requestPackResult.error || widgetResult.error || aiResult.error) {
    throw new Error(
      overlayResult.error?.message
      || requestPackResult.error?.message
      || widgetResult.error?.message
      || aiResult.error?.message
      || "Failed to load immigration blueprint configuration",
    );
  }

  const overlaysByBlueprint = new Map<string, ImmigrationCaseBlueprintStageOverlay[]>();
  ((overlayResult.data ?? []) as StageOverlayRow[]).forEach((row) => {
    const current = overlaysByBlueprint.get(row.blueprint_id) ?? [];
    current.push({
      stageKey: row.stage_key,
      enabled: row.is_enabled !== false,
      labelOverride: readString(row.stage_label_override),
      ownerSummaryOverride: readString(row.owner_summary_override),
    });
    overlaysByBlueprint.set(row.blueprint_id, current);
  });

  const requestPacksByBlueprint = new Map<string, ImmigrationCaseBlueprintRequestPack[]>();
  ((requestPackResult.data ?? []) as RequestPackRow[]).forEach((row) => {
    const current = requestPacksByBlueprint.get(row.blueprint_id) ?? [];
    current.push({
      id: String(row.id),
      slug: row.slug,
      groupKey: row.group_key,
      groupTitle: row.group_title,
      groupDescription: readString(row.group_description),
      stageKey: row.stage_key,
      title: row.title,
      description: readString(row.description),
      surfaceType: row.surface_type,
      kind: row.request_kind,
      priority: row.priority,
      blocking: Boolean(row.blocking),
      dueOffsetDays: row.due_offset_days ?? null,
      personScope: row.person_scope,
      enabledByDefault: row.enabled_by_default !== false,
      materializeOnInstantiation: row.materialize_on_instantiation !== false,
      rationale: readString(row.rationale),
      documentClass: readString(row.document_class),
      questionnaireTemplate: normalizeQuestionnaireTemplate(row.questionnaire_template_json),
      documentRequirement: normalizeDocumentRequirement(row.document_requirement_json),
      infoRequest: normalizeInfoRequest(row.info_request_json),
      canonicalPaths: readStringArray(row.canonical_paths),
    });
    requestPacksByBlueprint.set(row.blueprint_id, current);
  });

  const widgetsByBlueprint = new Map<string, ImmigrationCaseBlueprintWidgetProfile[]>();
  ((widgetResult.data ?? []) as WidgetProfileRow[]).forEach((row) => {
    const current = widgetsByBlueprint.get(row.blueprint_id) ?? [];
    current.push({
      widgetType: row.widget_type,
      widgetKey: row.widget_key,
      stageKey: row.stage_key ?? null,
      placement: readString(row.placement) ?? "canvas",
      visibilityScope: readString(row.visibility_scope) ?? "portal",
      status: readString(row.status) ?? "active",
      priority: row.priority ?? current.length + 1,
      drillSurface: row.drill_surface ?? "sidebar",
      summary: readString(row.summary),
      metadata: row.metadata ?? null,
    });
    widgetsByBlueprint.set(row.blueprint_id, current);
  });

  const aiProfileByBlueprint = new Map<string, ImmigrationCaseBlueprintAiProfile>();
  ((aiResult.data ?? []) as AiProfileRow[]).forEach((row) => {
    if (aiProfileByBlueprint.has(row.blueprint_id)) {
      return;
    }
    aiProfileByBlueprint.set(row.blueprint_id, {
      profileKey: row.profile_key,
      assistantScope: readString(row.assistant_scope),
      escalationMessage: readString(row.escalation_message),
      bookingEscalationPreferred: row.booking_escalation_preferred !== false,
      metadata: row.metadata ?? null,
    });
  });

  return selectedRows.map((row) => {
    const requestPacks = requestPacksByBlueprint.get(String(row.id)) ?? [];
    const widgetProfiles = widgetsByBlueprint.get(String(row.id)) ?? [];
    return {
      ...normalizeBlueprintSummary({
        row,
        requestPacks,
        widgetProfiles,
      }),
      stageOverlays: overlaysByBlueprint.get(String(row.id)) ?? [],
      requestPacks,
      widgetProfiles,
      aiProfile: aiProfileByBlueprint.get(String(row.id)) ?? null,
    } satisfies ImmigrationCaseBlueprint;
  });
}

export async function listImmigrationCaseBlueprints(args: {
  db: QueryableDb;
  tenantId: string;
}) : Promise<ImmigrationCaseBlueprintSummary[]> {
  const blueprints = await loadBlueprintCatalog(args);
  return blueprints.map((blueprint) => ({
    id: blueprint.id,
    slug: blueprint.slug,
    title: blueprint.title,
    summary: blueprint.summary,
    version: blueprint.version,
    tenantId: blueprint.tenantId,
    defaults: blueprint.defaults,
    requestPackCount: blueprint.requestPackCount,
    widgetCount: blueprint.widgetCount,
    starterPacks: blueprint.starterPacks,
    widgetPreview: blueprint.widgetPreview,
  }));
}

export async function loadImmigrationCaseBlueprintById(args: {
  db: QueryableDb;
  tenantId: string;
  blueprintId: string;
}) : Promise<ImmigrationCaseBlueprint | null> {
  const blueprints = await loadBlueprintCatalog(args);
  return blueprints.find((blueprint) => blueprint.id === args.blueprintId) ?? null;
}

function buildResolvedPack(
  pack: ImmigrationCaseBlueprintRequestPack,
  adjustment: ImmigrationCaseStarterPackAdjustmentInput | undefined,
) {
  return {
    ...pack,
    enabledByDefault: adjustment?.enabled ?? pack.enabledByDefault,
    dueOffsetDays: adjustment?.dueOffsetDays ?? pack.dueOffsetDays,
    blocking: adjustment?.blocking ?? pack.blocking,
  } satisfies ImmigrationCaseBlueprintRequestPack;
}

function resolveParticipantScope(args: {
  input: ImmigrationCaseInstantiationInput;
}) {
  const principal = args.input.principalApplicant;
  const people: Array<ImmigrationCaseResolvedContract["participantScope"]["people"][number]> = [
    {
      roleKey: "principal_applicant",
      displayName: principal.displayName,
      relationshipLabel: "Principal applicant",
      email: readString(principal.email) ?? readString(args.input.claimEmail),
      citizenship: readString(principal.citizenship),
      residenceCountry: readString(principal.residenceCountry),
      dateOfBirth: readString(principal.dateOfBirth),
      accompanying: true,
      isPrimaryContact: true,
      caseRoleKey: "principal_applicant",
    },
  ];

  (args.input.familyMembers ?? []).forEach((member) => {
    const displayName = readString(member.displayName);
    if (!displayName) {
      return;
    }

    people.push({
      roleKey: member.roleKey,
      displayName,
      relationshipLabel: readString(member.relationshipLabel)
        ?? (member.roleKey === "spouse"
          ? "Spouse or partner"
          : member.roleKey === "child"
            ? "Child"
            : member.roleKey === "dependent"
              ? "Dependent"
              : "Sponsor"),
      email: readString(member.email),
      citizenship: readString(member.citizenship),
      residenceCountry: readString(member.residenceCountry),
      dateOfBirth: readString(member.dateOfBirth),
      accompanying: member.accompanying !== false,
      isPrimaryContact: false,
      caseRoleKey: member.roleKey,
    });
  });

  return {
    primaryPersonRoleKey: "principal_applicant" as const,
    people,
  };
}

function resolveStageKey(args: {
  blueprint: ImmigrationCaseBlueprint;
  contractOverrides?: ImmigrationCaseContractOverrideInput | null;
}) {
  const requestedStageKey = args.contractOverrides?.currentStageKey ?? args.blueprint.defaults.currentStageKey;
  const overlay = args.blueprint.stageOverlays.find((entry) => entry.stageKey === requestedStageKey);
  if (overlay?.enabled === false) {
    const firstEnabled = IMMIGRATION_STAGE_DEFINITIONS.find((stage) => {
      const stageOverlay = args.blueprint.stageOverlays.find((entry) => entry.stageKey === stage.key);
      return stageOverlay?.enabled !== false;
    });
    return firstEnabled?.key ?? "eligibility_assessment";
  }
  return requestedStageKey;
}

export function resolveImmigrationCaseInstantiationContract(args: {
  blueprint: ImmigrationCaseBlueprint;
  input: ImmigrationCaseInstantiationInput;
}) : ImmigrationCaseResolvedContract {
  const participantScope = resolveParticipantScope(args);
  const currentStageKey = resolveStageKey({
    blueprint: args.blueprint,
    contractOverrides: args.input.contractOverrides ?? null,
  });
  const currentStage = findImmigrationStageDefinition(currentStageKey);
  const currentStageIndex = IMMIGRATION_STAGE_DEFINITIONS.findIndex((stage) => stage.key === currentStage.key);
  const overlayByStage = new Map(args.blueprint.stageOverlays.map((overlay) => [overlay.stageKey, overlay]));
  const stagePolicy = {
    activeStageKey: currentStage.key,
    enabledStages: IMMIGRATION_STAGE_DEFINITIONS
      .filter((stage) => overlayByStage.get(stage.key)?.enabled !== false)
      .map((stage) => {
        const overlay = overlayByStage.get(stage.key);
        const stageIndex = IMMIGRATION_STAGE_DEFINITIONS.findIndex((entry) => entry.key === stage.key);
        const status = stageIndex < currentStageIndex
          ? "complete"
          : stage.key === currentStage.key
            ? "active"
            : "pending";
        return {
          key: stage.key,
          macroStageKey: stage.macroStageKey,
          label: overlay?.labelOverride ?? stage.label,
          ownerSummary: overlay?.ownerSummaryOverride ?? stage.ownerSummary,
          status,
          scaffold: status === "pending",
        } as const;
      }),
    suppressedStageKeys: IMMIGRATION_STAGE_DEFINITIONS
      .filter((stage) => overlayByStage.get(stage.key)?.enabled === false)
      .map((stage) => stage.key),
  };

  const packAdjustments = new Map(
    (args.input.starterPackAdjustments ?? [])
      .filter((adjustment) => readString(adjustment.packSlug))
      .map((adjustment) => [adjustment.packSlug, adjustment]),
  );

  const enabledRequestPacks = args.blueprint.requestPacks
    .map((pack) => buildResolvedPack(pack, packAdjustments.get(pack.slug)))
    .filter((pack) => pack.enabledByDefault);

  const groupMap = new Map<string, ImmigrationCaseResolvedContract["obligationPolicy"]["requestGroups"][number]>();
  enabledRequestPacks.forEach((pack) => {
    const current = groupMap.get(pack.groupKey) ?? {
      groupKey: pack.groupKey,
      title: pack.groupTitle,
      description: pack.groupDescription,
      stageKey: pack.stageKey,
      packs: [],
    };
    current.packs = [...current.packs, pack];
    groupMap.set(pack.groupKey, current);
  });

  return {
    blueprintId: args.blueprint.id,
    blueprintSlug: args.blueprint.slug,
    blueprintTitle: args.blueprint.title,
    blueprintVersion: args.blueprint.version,
    caseKernel: {
      matterType: readString(args.input.contractOverrides?.matterType) ?? args.blueprint.defaults.matterType,
      pathway: readString(args.input.contractOverrides?.pathway) ?? args.blueprint.defaults.pathway,
      stream: readString(args.input.contractOverrides?.stream) ?? args.blueprint.defaults.stream,
      jurisdiction: readString(args.input.contractOverrides?.jurisdiction) ?? args.blueprint.defaults.jurisdiction,
      currentStageKey: currentStage.key,
      currentMacroStageKey: currentStage.macroStageKey,
      riskStatus: args.input.contractOverrides?.riskStatus ?? args.blueprint.defaults.riskStatus,
      verificationStatus: args.input.contractOverrides?.verificationStatus ?? args.blueprint.defaults.verificationStatus,
      deadlineAt: readString(args.input.contractOverrides?.deadlineAt),
      summary: readString(args.input.contractOverrides?.summary),
    },
    participantScope,
    stagePolicy,
    obligationPolicy: {
      requestGroups: [...groupMap.values()],
      requestCount: enabledRequestPacks.length,
      blockingCount: enabledRequestPacks.filter((pack) => pack.blocking).length,
    },
    experiencePolicy: {
      widgets: args.blueprint.widgetProfiles.filter((widget) => widget.status === "active"),
      bookingEnabled: enabledRequestPacks.some((pack) => pack.kind === "booking"),
      consultantNoteEnabled: args.blueprint.widgetProfiles.some((widget) => widget.widgetType === "consultant_note" && widget.status === "active"),
      aiProfileKey: args.blueprint.aiProfile?.profileKey ?? null,
    },
  };
}

export function toImmigrationCaseInstantiationSummary(args: {
  instantiationId: string;
  instantiatedAt: string;
  contract: ImmigrationCaseResolvedContract;
}) : ImmigrationCaseInstantiationSummary {
  return {
    instantiationId: args.instantiationId,
    blueprintId: args.contract.blueprintId,
    blueprintSlug: args.contract.blueprintSlug,
    blueprintTitle: args.contract.blueprintTitle,
    blueprintVersion: args.contract.blueprintVersion,
    instantiatedAt: args.instantiatedAt,
    caseKernel: args.contract.caseKernel,
    stagePolicy: args.contract.stagePolicy,
    obligationPolicy: args.contract.obligationPolicy,
    experiencePolicy: args.contract.experiencePolicy,
  };
}

export function buildImmigrationCaseInstantiationPreview(
  contract: ImmigrationCaseResolvedContract,
): ImmigrationCaseInstantiationPreview {
  return {
    contract,
    summary: {
      declaredFacts: [
        { label: "Blueprint", value: contract.blueprintTitle },
        { label: "Matter type", value: contract.caseKernel.matterType ?? "Not set" },
        { label: "Pathway", value: contract.caseKernel.pathway ?? "Not set" },
        { label: "Stream", value: contract.caseKernel.stream ?? "Not set" },
        { label: "Jurisdiction", value: contract.caseKernel.jurisdiction ?? "Not set" },
        {
          label: "Participants",
          value: contract.participantScope.people.map((person) => person.displayName).join(", ") || "None",
        },
        {
          label: "Active stage",
          value: contract.stagePolicy.enabledStages.find((stage) => stage.key === contract.stagePolicy.activeStageKey)?.label
            ?? contract.stagePolicy.activeStageKey,
        },
      ],
      obligationGroups: contract.obligationPolicy.requestGroups.map((group) => ({
        title: group.title,
        stageLabel: contract.stagePolicy.enabledStages.find((stage) => stage.key === group.stageKey)?.label ?? group.stageKey,
        items: group.packs.map((pack) => `${pack.title} · ${pack.surfaceType}${pack.blocking ? " · blocking" : ""}`),
      })),
      widgets: contract.experiencePolicy.widgets.map((widget) => ({
        label: widget.widgetKey.replace(/_/g, " "),
        detail: `${widget.widgetType} · ${widget.drillSurface}`,
      })),
    },
  };
}
