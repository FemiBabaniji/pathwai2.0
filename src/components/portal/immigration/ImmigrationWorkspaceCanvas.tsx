"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  Info,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  MatterFormGenerationDrawer,
  type MatterFormBrowserExtensionPairingState,
  type MatterFormGenerationSetupError,
  type MatterFormGenerationSubmitOptions,
} from "@/components/immigration/smart-intakes/MatterFormGenerationDrawer";
import { MatterFormGenerationTrigger } from "@/components/immigration/smart-intakes/MatterFormGenerationTrigger";
import {
  PortalDropdown,
  PortalDropdownActionRow,
  PortalDropdownContent,
  PortalDropdownMetaText,
  PortalDropdownMonoText,
  PortalDropdownSection,
  PortalDropdownSubtext,
  PortalDropdownTitle,
  PortalDropdownTrigger,
  PortalSelect,
  PortalSelectContent,
  PortalSelectItem,
  PortalSelectTrigger,
  PortalSelectValue,
  PortalStatusDot,
} from "@/components/portal-system/PortalDropdownPrimitives";
import {
  getPortalWorkspaceBehaviorContract,
  type ImmigrationWorkspaceCardRenderContext,
  type ImmigrationWorkspacePageRenderContext,
} from "@/components/portal-system/PortalWorkspaceBehaviorContracts";
import {
  type DocumentsWorkspaceBranding,
} from "@/components/portal-system/PortalDocumentsWorkspace";
import { PortalLiveAssistantDrawer } from "@/components/portal-system/PortalLiveAssistantDrawer";
import { PortalWorkspaceHeader } from "@/components/portal-system/PortalWorkspaceHeader";
import { PORTAL_WORKSPACE_TOKENS } from "@/components/portal-system/WorkspaceSurfacePrimitives";
import type { PortalControllerContext } from "@/lib/controller/types";
import {
  buildImmigrationAssistantActionCatalog,
  findImmigrationAssistantActionById,
} from "@/lib/immigration/assistant/copilot-actions";
import type {
  BrowserExtensionPairStartResponse,
  BrowserExtensionPortalStatus,
} from "@/lib/immigration/browser-extension/types";
import type {
  SmartIntakeMatterFormGenerationDetail,
  SmartIntakeMatterGeneratedArtifactSummary,
  SmartIntakeMatterFormReadinessSummary,
} from "@/lib/immigration/smart-intakes/types";
import { buildImmigrationDocumentsWidget } from "@/lib/immigration/workspace/documents-widget";
import { getPortalWidgetDefinition } from "@/lib/portal-system/widget-definitions";
import { getPortalWidgetSet } from "@/lib/portal-system/widget-sets";
import { getPortalWorkspaceStructure } from "@/lib/portal-system/workspace-structures";
import { resolvePortalSurfaceContract } from "@/lib/portal-system/surface-contract";
import type { PortalAssistantNextAction } from "@/lib/portal-ai/core/response";
import { buildPublicPortalApiPath } from "@/lib/public-runtime/shared/routes";
import type {
  ImmigrationWorkspaceCard,
  ImmigrationWorkspaceDrillTarget,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceQuestionnaireTemplate,
  ImmigrationWorkspaceRequestSummary,
} from "@/lib/immigration/workspace/types";

type PortalActionContext = {
  slug: string;
  token?: string | null;
  invite?: string | null;
};

const DOCUMENTS_MEMBER_SCOPE_ALL = "__all_members__";

type ImmigrationWorkspaceCanvasProps = {
  snapshot: ImmigrationWorkspacePublicSnapshot;
  latestChanges?: readonly string[];
  operatorPortalId?: string | null;
  portalContext?: PortalActionContext | null;
  controllerContext?: PortalControllerContext | null;
  onRefreshPortal?: () => Promise<boolean | void> | boolean | void;
  readOnly?: boolean;
};

type DraftAnswerState = Record<string, Record<string, unknown>>;
type UploadState = Record<string, File | null>;
type QuestionUiState = Record<string, Record<string, boolean>>;

type QuestionRenderState = {
  question: ImmigrationWorkspaceQuestionnaireTemplate["questions"][number];
  value: string;
  hasLocalValue: boolean;
  isExpanded: boolean;
  isLocallyConfirmed: boolean;
  prefill: NonNullable<ImmigrationWorkspaceQuestionnaireTemplate["questions"][number]["smartIntakePrefill"]> | null;
  showConflictCard: boolean;
  showConfirmedCard: boolean;
  showSuggestedCard: boolean;
  suggestionValue: string;
  batchGroupKey: string | null;
};

type DocumentSuggestionGroup = {
  key: string;
  label: string;
  sourceLabel: string | null;
  documentId: string | null;
  classification: string | null;
  averageConfidence: number | null;
  questionStates: readonly QuestionRenderState[];
  isReviewing: boolean;
  hasConflict: boolean;
};

function formatPairingCodeDisplay(value: string) {
  const normalized = value.replace(/\s+/g, "");
  if (normalized.length !== 8) {
    return value;
  }

  return `${normalized.slice(0, 4)} ${normalized.slice(4)}`;
}

function formatPairingExpiryCountdown(value: string | null | undefined, now = Date.now()) {
  if (!value) {
    return null;
  }
  const expiresAt = new Date(value).getTime();
  if (Number.isNaN(expiresAt)) {
    return null;
  }

  const diffSeconds = Math.max(0, Math.floor((expiresAt - now) / 1000));
  if (diffSeconds <= 0) {
    return "Expired";
  }

  const minutes = Math.floor(diffSeconds / 60);
  const seconds = diffSeconds % 60;
  if (minutes < 60) {
    return `Expires in ${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `Expires in ${hours}h ${String(remainingMinutes).padStart(2, "0")}m`;
}

function formatDate(value: string | null | undefined, mode: "date" | "dateTime" = "date") {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat("en-CA", mode === "date"
    ? {
        month: "short",
        day: "numeric",
        year: "numeric",
      }
    : {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }).format(date);
}

function formatDateTimeInputValue(value: string | null | undefined) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const localValue = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localValue.toISOString().slice(0, 16);
}

function toIsoStringFromLocalInput(value: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

function formatLabel(value: string | null | undefined) {
  if (!value) return null;
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function initialsFromName(value: string | null | undefined) {
  return (value ?? "")
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "IW";
}

function isGenericFamilyMemberName(value: string | null | undefined) {
  if (!value) {
    return true;
  }
  const normalized = value.trim().toLowerCase();
  return normalized === "family member" || normalized === "spouse or partner";
}

function resolveWorkspacePersonLabel(args: {
  person: ImmigrationWorkspacePerson | null | undefined;
  matterClientName?: string | null;
  portalClientName?: string | null;
  portalOwnerName?: string | null;
}) {
  const person = args.person;
  if (!person) {
    return args.matterClientName ?? args.portalClientName ?? "Client";
  }

  const displayName = person.displayName?.trim() ?? "";
  const matterClientName = args.matterClientName?.trim() ?? "";
  const portalClientName = args.portalClientName?.trim() ?? "";
  const portalOwnerName = args.portalOwnerName?.trim() ?? "";

  if (person.roleKey === "principal_applicant") {
    if (
      displayName.length === 0
      || (portalOwnerName.length > 0 && displayName === portalOwnerName)
      || /^immigration workspace demo team$/i.test(displayName)
    ) {
      return matterClientName || portalClientName || displayName || "Principal applicant";
    }
  }

  if (isGenericFamilyMemberName(displayName)) {
    return person.relationshipLabel ?? displayName ?? "Family member";
  }

  return displayName;
}

function buildPortalApiPath(args: {
  portalContext: PortalActionContext;
  suffix: string;
}) {
  return buildPublicPortalApiPath({
    slug: args.portalContext.slug,
    runtimeFamily: "immigration",
    token: args.portalContext.token ?? null,
    invite: args.portalContext.invite ?? null,
    suffix: args.suffix,
  });
}

function normalizeMatterFormApiError(args: {
  payload: Record<string, unknown>;
  status: number;
  fallbackMessage: string;
}) : MatterFormGenerationSetupError {
  const code = typeof args.payload.code === "string" && args.payload.code.trim().length > 0
    ? args.payload.code.trim()
    : null;
  const message = typeof args.payload.error === "string" && args.payload.error.trim().length > 0
    ? args.payload.error.trim()
    : args.fallbackMessage;
  const missingTables = Array.isArray(args.payload.missingTables)
    ? args.payload.missingTables.filter((entry): entry is string => typeof entry === "string" && entry.trim().length > 0)
    : [];

  return {
    code,
    message,
    missingTables,
    status: args.status,
  };
}

function buildQuestionInitialValue(
  template: ImmigrationWorkspaceQuestionnaireTemplate | null,
) {
  if (!template) {
    return {};
  }

  return template.questions.reduce<Record<string, unknown>>((accumulator, question) => {
    accumulator[question.id] = question.smartIntakePrefill?.renderState === "confirmed"
      ? question.smartIntakePrefill.inputValue ?? ""
      : "";
    return accumulator;
  }, {});
}

type ImmigrationWorkspacePerson = ImmigrationWorkspacePublicSnapshot["workspace"]["people"][number];
type ImmigrationWorkspaceRequestGroup = NonNullable<ImmigrationWorkspacePublicSnapshot["workspace"]["requestGroups"]>[number];
export function ImmigrationWorkspaceCanvas(props: ImmigrationWorkspaceCanvasProps) {
  const { snapshot } = props;
  const workspace = snapshot.workspace;
  const surfaceContract = resolvePortalSurfaceContract({
    ...(snapshot.template.productConfig ?? {}),
    runtimeFamily: "immigration",
    workspaceStructureKey: snapshot.template.productConfig?.workspaceStructureKey ?? "immigration_reference_stack_v1",
    widgetSetKey: snapshot.template.productConfig?.widgetSetKey ?? "immigration_workspace_matter_v2",
  });
  const workspaceBehaviorContract = getPortalWorkspaceBehaviorContract(surfaceContract.shellRendererKey);
  const structure = getPortalWorkspaceStructure(
    snapshot.template.productConfig?.workspaceStructureKey ?? "immigration_reference_stack_v1",
  );
  const widgetSet = getPortalWidgetSet(
    snapshot.template.productConfig?.widgetSetKey ?? "immigration_workspace_matter_v2",
  );
  const [currentFamilyMemberId, setCurrentFamilyMemberId] = useState<string | null>(
    workspace.currentFamilyMemberId ?? workspace.people[0]?.id ?? null,
  );
  const [documentsMemberScope, setDocumentsMemberScope] = useState<string>(
    workspace.currentFamilyMemberId ?? workspace.people[0]?.id ?? DOCUMENTS_MEMBER_SCOPE_ALL,
  );
  const [activeTargetId, setActiveTargetId] = useState<string | null>(null);
  const [activePageCardId, setActivePageCardId] = useState<string | null>(null);
  const [draftAnswers, setDraftAnswers] = useState<DraftAnswerState>({});
  const [uploadState, setUploadState] = useState<UploadState>({});
  const [expandedQuestions, setExpandedQuestions] = useState<QuestionUiState>({});
  const [reviewingDocumentGroups, setReviewingDocumentGroups] = useState<QuestionUiState>({});
  const [locallyConfirmedQuestions, setLocallyConfirmedQuestions] = useState<QuestionUiState>({});
  const [pendingActionId, setPendingActionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [bookingStartsAt, setBookingStartsAt] = useState("");
  const [bookingLocationLabel, setBookingLocationLabel] = useState("");
  const [bookingHostName, setBookingHostName] = useState("");
  const [matterFormToolsChecked, setMatterFormToolsChecked] = useState(false);
  const [matterFormDrawerOpen, setMatterFormDrawerOpen] = useState(false);
  const [matterFormSummaries, setMatterFormSummaries] = useState<readonly SmartIntakeMatterFormReadinessSummary[]>([]);
  const [selectedMatterFormId, setSelectedMatterFormId] = useState<string | null>(null);
  const [selectedMatterFormDetail, setSelectedMatterFormDetail] = useState<SmartIntakeMatterFormGenerationDetail | null>(null);
  const [matterFormFeedback, setMatterFormFeedback] = useState<string | null>(null);
  const [matterFormSetupError, setMatterFormSetupError] = useState<MatterFormGenerationSetupError | null>(null);
  const [matterFormBusyKey, setMatterFormBusyKey] = useState<string | null>(null);
  const [matterFormDrafts, setMatterFormDrafts] = useState<Record<string, string>>({});
  const [formGenerationConnectBusyOutputId, setFormGenerationConnectBusyOutputId] = useState<string | null>(null);
  const [browserExtensionPairing, setBrowserExtensionPairing] = useState<MatterFormBrowserExtensionPairingState | null>(null);
  const [browserExtensionPairingBusy, setBrowserExtensionPairingBusy] = useState(false);
  const [browserExtensionPairingPanelOpen, setBrowserExtensionPairingPanelOpen] = useState(false);
  const [browserExtensionPairingFeedback, setBrowserExtensionPairingFeedback] = useState<string | null>(null);
  const [browserExtensionPairingCopied, setBrowserExtensionPairingCopied] = useState(false);
  const [browserExtensionPairingNow, setBrowserExtensionPairingNow] = useState(() => Date.now());
  const [browserExtensionPortalStatus, setBrowserExtensionPortalStatus] = useState<BrowserExtensionPortalStatus>({ state: "idle" });
  const [browserExtensionPortalStatusBusy, setBrowserExtensionPortalStatusBusy] = useState(false);
  const browserExtensionPairingStartRef = useRef(false);

  useEffect(() => {
    setCurrentFamilyMemberId(workspace.currentFamilyMemberId ?? workspace.people[0]?.id ?? null);
  }, [workspace.currentFamilyMemberId, workspace.people]);

  useEffect(() => {
    setDocumentsMemberScope((current) => (
      current === DOCUMENTS_MEMBER_SCOPE_ALL
        ? current
        : workspace.currentFamilyMemberId ?? workspace.people[0]?.id ?? DOCUMENTS_MEMBER_SCOPE_ALL
    ));
  }, [workspace.currentFamilyMemberId, workspace.people]);

  useEffect(() => {
    setDraftAnswers({});
    setExpandedQuestions({});
    setReviewingDocumentGroups({});
    setLocallyConfirmedQuestions({});
  }, [workspace.requests]);

  useEffect(() => {
    if (!browserExtensionPairingPanelOpen || !browserExtensionPairing) {
      return;
    }

    setBrowserExtensionPairingNow(Date.now());
    const intervalId = window.setInterval(() => {
      setBrowserExtensionPairingNow(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [browserExtensionPairing, browserExtensionPairingPanelOpen]);

  const peopleById = useMemo(() => new Map(workspace.people.map((person) => [person.id, person])), [workspace.people]);
  const documentsMemberPersonId = documentsMemberScope === DOCUMENTS_MEMBER_SCOPE_ALL
    ? null
    : documentsMemberScope;
  const matchesCurrentFamilyMember = (personId: string | null | undefined) => (
    !currentFamilyMemberId || !personId || personId === currentFamilyMemberId
  );
  const scopedRequests = useMemo(
    () => workspace.requests.filter((request) => matchesCurrentFamilyMember(request.personId)),
    [currentFamilyMemberId, workspace.requests],
  );
  const scopedRequestIds = useMemo(
    () => new Set(scopedRequests.map((request) => request.id)),
    [scopedRequests],
  );
  const scopedDocuments = useMemo(
    () => workspace.documents.filter((document) => matchesCurrentFamilyMember(document.personId)),
    [currentFamilyMemberId, workspace.documents],
  );
  const scopedDocumentIds = useMemo(
    () => new Set(scopedDocuments.map((document) => document.id)),
    [scopedDocuments],
  );
  const scopedRequestGroups = useMemo(() => {
    return (workspace.requestGroups ?? [])
      .map((group) => {
        const groupRequests = scopedRequests.filter((request) => (
          (request.requestGroupId ?? `stage:${request.stageKey}`) === group.id
        ));

        return {
          ...group,
          requestIds: groupRequests.map((request) => request.id),
          personIds: [...new Set(groupRequests.map((request) => request.personId).filter((personId): personId is string => Boolean(personId)))],
          completion: {
            totalCount: groupRequests.length,
            doneCount: groupRequests.filter((request) => request.status === "done").length,
            openCount: groupRequests.filter((request) => request.status !== "done").length,
            blockingCount: groupRequests.filter((request) => request.blocking && request.status !== "done").length,
          },
        };
      })
      .filter((group) => group.requestIds.length > 0);
  }, [scopedRequests, workspace.requestGroups]);
  const scopedRequestGroupIds = useMemo(
    () => new Set(scopedRequestGroups.map((group) => group.id)),
    [scopedRequestGroups],
  );
  const workspaceRequestById = useMemo(
    () => new Map(workspace.requests.map((request) => [request.id, request])),
    [workspace.requests],
  );
  const scopedAppointments = useMemo(
    () => workspace.appointments.filter((appointment) => {
      if (!appointment.requestId) {
        return true;
      }

      const relatedRequest = workspaceRequestById.get(appointment.requestId);
      if (!relatedRequest) {
        return true;
      }

      return matchesCurrentFamilyMember(relatedRequest.personId);
    }),
    [currentFamilyMemberId, workspace.appointments, workspaceRequestById],
  );
  const scopedDrillTargets = useMemo(() => {
    const nextTargets: Record<string, ImmigrationWorkspaceDrillTarget> = {};
    const isIncludedTargetId = (targetId: string) => {
      if (targetId.startsWith("request:")) {
        return scopedRequestIds.has(targetId.slice("request:".length));
      }
      if (targetId.startsWith("document:")) {
        return scopedDocumentIds.has(targetId.slice("document:".length));
      }
      if (targetId.startsWith("request-group:")) {
        return scopedRequestGroupIds.has(targetId.slice("request-group:".length));
      }
      return true;
    };

    for (const [targetId, target] of Object.entries(workspace.drillTargets)) {
      if (!isIncludedTargetId(targetId)) {
        continue;
      }

      const filteredChildren = target.children.filter((child) => isIncludedTargetId(child.nextTargetId));
      const nextTarget: ImmigrationWorkspaceDrillTarget = {
        ...target,
        children: filteredChildren,
      };

      if (targetId === "matter:requests") {
        nextTarget.stats = [
          { label: "Blocking", value: String(scopedRequests.filter((request) => request.blocking && request.status !== "done").length) },
          { label: "Open", value: String(scopedRequests.filter((request) => request.status !== "done").length) },
        ];
        nextTarget.summary = scopedRequests.filter((request) => request.status !== "done").length > 0
          ? `${scopedRequests.filter((request) => request.status !== "done").length} request${scopedRequests.filter((request) => request.status !== "done").length === 1 ? "" : "s"} still need a response.`
          : "No open requests are blocking this family member right now.";
      } else if (targetId === "matter:documents") {
        nextTarget.stats = [
          { label: "Files", value: String(scopedDocuments.length) },
          { label: "Verified", value: String(scopedDocuments.filter((document) => document.verificationStatus === "verified").length) },
        ];
        nextTarget.summary = scopedDocuments.length > 0
          ? `${scopedDocuments.length} document${scopedDocuments.length === 1 ? "" : "s"} currently visible for this family member.`
          : "No live documents are currently visible for this family member.";
      } else if (targetId === "matter:family") {
        nextTarget.summary = currentFamilyMemberId
          ? `Switch between family members. ${peopleById.get(currentFamilyMemberId)?.displayName ?? "This person"} is currently in focus.`
          : target.summary;
      } else if (target.kind === "requirement_group") {
        const relatedRequests = scopedRequests.filter((request) => (
          (request.requestGroupId ?? `stage:${request.stageKey}`) === target.id.replace("request-group:", "")
        ));
        nextTarget.stats = [
          { label: "Open", value: String(relatedRequests.filter((request) => request.status !== "done").length) },
          { label: "Done", value: `${relatedRequests.filter((request) => request.status === "done").length}/${relatedRequests.length}` },
        ];
      }

      nextTargets[targetId] = nextTarget;
    }

    return nextTargets;
  }, [
    currentFamilyMemberId,
    peopleById,
    scopedDocumentIds,
    scopedDocuments,
    scopedRequestGroupIds,
    scopedRequestGroups,
    scopedRequests,
    workspace.drillTargets,
  ]);
  const scopedWorkspace = useMemo(() => ({
    ...workspace,
    requests: scopedRequests,
    documents: scopedDocuments,
    requestGroups: scopedRequestGroups,
    appointments: scopedAppointments,
    drillTargets: scopedDrillTargets,
  }), [scopedAppointments, scopedDocuments, scopedDrillTargets, scopedRequestGroups, scopedRequests, workspace]);
  const drillTargets = scopedWorkspace.drillTargets;
  const requestById = useMemo(() => new Map(scopedWorkspace.requests.map((request) => [request.id, request])), [scopedWorkspace.requests]);
  const documentById = useMemo(() => new Map(scopedWorkspace.documents.map((document) => [document.id, document])), [scopedWorkspace.documents]);
  const cardByType = useMemo(
    () => new Map(workspace.cards.map((card) => [card.widgetType, card])),
    [workspace.cards],
  );
  const cardById = useMemo(
    () => new Map(workspace.cards.map((card) => [card.id, card])),
    [workspace.cards],
  );
  const requestGroups = scopedWorkspace.requestGroups ?? [];
  const assistantActionCatalog = useMemo(
    () => buildImmigrationAssistantActionCatalog(snapshot),
    [snapshot],
  );
  const documentsWidget = useMemo(() => buildImmigrationDocumentsWidget({
    snapshot,
    slug: props.portalContext?.slug ?? null,
    token: props.portalContext?.token ?? null,
    invite: props.portalContext?.invite ?? null,
    personId: documentsMemberPersonId,
  }), [documentsMemberPersonId, props.portalContext?.invite, props.portalContext?.slug, props.portalContext?.token, snapshot]);
  const documentsWorkspaceBranding = useMemo<DocumentsWorkspaceBranding>(() => ({
    badgePrimaryLabel: snapshot.template.productConfig?.brandName
      ?? snapshot.portalSummary.portalName
      ?? "Immigration Workspace",
    badgeSecondaryLabel: "Immigration workspace",
    libraryLabel: "Live matter library",
    showHeroSection: false,
    showWorkspaceHeader: false,
    subtitle: workspace.matter.displayName
      ? `Secure uploads, live matter evidence, and processed case documents for ${workspace.matter.displayName}.`
      : "Secure uploads, live matter evidence, and processed case documents for this immigration workspace.",
    title: "Documents",
  }), [
    snapshot.portalSummary.portalName,
    snapshot.template.productConfig?.brandName,
    workspace.matter.displayName,
  ]);
  const matterPortalId = props.controllerContext?.portalId ?? props.controllerContext?.packetId ?? null;
  const operatorPortalId = props.operatorPortalId ?? null;
  const showMatterDocumentTools = Boolean(matterPortalId && !props.readOnly);
  const canAttemptMatterDocumentTools = Boolean(
    matterPortalId
    && showMatterDocumentTools,
  );
  const matterDocumentOperatorBasePath = useMemo(() => (
    operatorPortalId
      ? `/api/immigration/operator-workspace/${encodeURIComponent(operatorPortalId)}`
      : null
  ), [operatorPortalId]);
  const matterDocumentGenerationBasePath = useMemo(() => {
    if (props.portalContext?.slug) {
      return buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: "operator-document-generation",
      });
    }

    return matterPortalId
      ? `/api/immigration/operator-workspace/${matterPortalId}/form-generation`
      : null;
  }, [matterPortalId, props.portalContext]);
  const buildMatterDocumentGenerationUrl = useCallback((formTemplateVersionId?: string | null) => {
    if (!matterDocumentGenerationBasePath) {
      return null;
    }

    const path = formTemplateVersionId
      ? `${matterDocumentGenerationBasePath}/${encodeURIComponent(formTemplateVersionId)}`
      : matterDocumentGenerationBasePath;
    if (!documentsMemberPersonId) {
      return path;
    }

    const separator = path.includes("?") ? "&" : "?";
    return `${path}${separator}personId=${encodeURIComponent(documentsMemberPersonId)}`;
  }, [documentsMemberPersonId, matterDocumentGenerationBasePath]);
  const browserExtensionStatusApiPath = useMemo(() => (
    props.portalContext?.slug
      ? buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: "browser-extension-status",
      })
      : null
  ), [props.portalContext]);

  const visibleCards = useMemo(() => {
    const configured = widgetSet?.widgets
      .filter((widget) => widget.slot === "canvas" && widget.defaultVisibility === "visible")
      .sort((left, right) => left.order - right.order)
      .map((entry) => {
        const card = cardByType.get(entry.widgetId as ImmigrationWorkspaceCard["widgetType"]);
        if (!card) {
          return null;
        }
        return {
          ...card,
          span: entry.columnSpan ?? card.span,
        } satisfies ImmigrationWorkspaceCard;
      })
      .filter(Boolean) as ImmigrationWorkspaceCard[] | undefined;

    return configured && configured.length > 0 ? configured : workspace.cards;
  }, [cardByType, widgetSet?.widgets, workspace.cards]);

  const activePageCard = useMemo(() => {
    if (!activePageCardId) {
      return null;
    }

    return visibleCards.find((card) => card.id === activePageCardId)
      ?? workspace.cards.find((card) => card.id === activePageCardId)
      ?? null;
  }, [activePageCardId, visibleCards, workspace.cards]);

  const activePageDefinition = activePageCard
    ? getPortalWidgetDefinition(activePageCard.widgetType)
    : null;
  const activePageRendererKey = activePageDefinition?.pageRendererKey ?? null;

  const parentMap = useMemo(() => {
    const map = new Map<string, string>();
    Object.values(drillTargets).forEach((target) => {
      target.children.forEach((child) => {
        map.set(child.nextTargetId, target.id);
      });
    });
    return map;
  }, [drillTargets]);

  const drillTrail = useMemo(() => {
    if (!activeTargetId) {
      return [] as ImmigrationWorkspaceDrillTarget[];
    }

    const trail: ImmigrationWorkspaceDrillTarget[] = [];
    let cursor: string | undefined = activeTargetId;
    while (cursor && drillTargets[cursor]) {
      trail.unshift(drillTargets[cursor]);
      cursor = parentMap.get(cursor);
    }
    return trail;
  }, [activeTargetId, drillTargets, parentMap]);

  const activeRequest = useMemo(() => {
    const requestTarget = [...drillTrail].reverse().find((target) => target.kind === "request");
    if (!requestTarget || !requestTarget.id.startsWith("request:")) {
      return null;
    }
    return requestById.get(requestTarget.id.slice("request:".length)) ?? null;
  }, [drillTrail, requestById]);

  const familyPerson = currentFamilyMemberId ? peopleById.get(currentFamilyMemberId) ?? null : null;
  const subjectPerson = familyPerson ?? workspace.people[0] ?? null;
  const workspaceSubjectLabel = resolveWorkspacePersonLabel({
    person: subjectPerson,
    matterClientName: workspace.matter.clientName,
    portalClientName: snapshot.portalSummary.clientName,
    portalOwnerName: snapshot.portalSummary.ownerName,
  });
  const documentsMemberScopeLabel = documentsMemberScope === DOCUMENTS_MEMBER_SCOPE_ALL
    ? "All members"
    : resolveWorkspacePersonLabel({
      person: documentsMemberPersonId ? peopleById.get(documentsMemberPersonId) ?? null : null,
      matterClientName: workspace.matter.clientName,
      portalClientName: snapshot.portalSummary.clientName,
      portalOwnerName: snapshot.portalSummary.ownerName,
    });
  const headerFamilySwitcher = workspace.people.length > 1 ? (
    <PortalSelect
      value={currentFamilyMemberId ?? ""}
      onValueChange={(nextValue) => {
        const normalizedValue = nextValue || null;
        setCurrentFamilyMemberId(normalizedValue);
        setDocumentsMemberScope((current) => (
          current === DOCUMENTS_MEMBER_SCOPE_ALL
            ? current
            : normalizedValue ?? DOCUMENTS_MEMBER_SCOPE_ALL
        ));
      }}
    >
      <PortalSelectTrigger aria-label="Family member scope" className="min-w-[220px]" label="Viewing">
        <PortalSelectValue placeholder="Select a family member" />
      </PortalSelectTrigger>
      <PortalSelectContent align="start">
        {workspace.people.map((person) => (
          <PortalSelectItem key={person.id} value={person.id}>
            {resolveWorkspacePersonLabel({
              person,
              matterClientName: workspace.matter.clientName,
              portalClientName: snapshot.portalSummary.clientName,
              portalOwnerName: snapshot.portalSummary.ownerName,
            })}
          </PortalSelectItem>
        ))}
      </PortalSelectContent>
    </PortalSelect>
  ) : null;
  const openRequests = scopedWorkspace.requests.filter((request) => request.status !== "done");
  const latestActivity = scopedWorkspace.activity[0] ?? null;
  const dashboardCards = visibleCards;
  const actionCard = cardByType.get("action_items");
  const activityCard = cardByType.get("activity_feed");
  const bookingCard = cardByType.get("appointment_scheduler") ?? null;
  const bookingAppointment = scopedWorkspace.appointments.find((appointment) => appointment.status === "scheduled")
    ?? scopedWorkspace.appointments[0]
    ?? null;

  useEffect(() => {
    if (activePageRendererKey !== "appointment_scheduler_workspace") {
      return;
    }

    setBookingStartsAt(formatDateTimeInputValue(bookingAppointment?.scheduledAt));
    setBookingLocationLabel(bookingAppointment?.locationLabel ?? "Virtual");
    setBookingHostName(bookingAppointment?.bookingConfig?.hostName ?? "");
  }, [activePageRendererKey, bookingAppointment?.bookingConfig?.hostName, bookingAppointment?.locationLabel, bookingAppointment?.scheduledAt]);

  useEffect(() => {
    setMatterFormToolsChecked(false);
    setMatterFormDrawerOpen(false);
    setMatterFormSummaries([]);
    setSelectedMatterFormId(null);
    setSelectedMatterFormDetail(null);
    setMatterFormFeedback(null);
    setMatterFormSetupError(null);
    setMatterFormBusyKey(null);
    setMatterFormDrafts({});
    setFormGenerationConnectBusyOutputId(null);
  }, [documentsMemberPersonId, matterPortalId, operatorPortalId]);

  useEffect(() => {
    setBrowserExtensionPairing(null);
    setBrowserExtensionPairingBusy(false);
    setBrowserExtensionPairingPanelOpen(false);
    setBrowserExtensionPairingFeedback(null);
    setBrowserExtensionPairingCopied(false);
    setBrowserExtensionPortalStatus({ state: "idle" });
    setBrowserExtensionPortalStatusBusy(false);
  }, [browserExtensionStatusApiPath, matterPortalId, operatorPortalId]);

  const loadMatterFormSummaries = async () => {
    const endpoint = buildMatterDocumentGenerationUrl();
    if (!endpoint) {
      throw new Error("This portal is missing a document-generation route.");
    }

    setMatterFormBusyKey("load:forms");
    try {
      const response = await fetch(endpoint, {
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => ({})) as {
        code?: string;
        error?: string;
        missingTables?: string[];
        forms?: SmartIntakeMatterFormReadinessSummary[];
      };
      if (!response.ok) {
        const nextError = normalizeMatterFormApiError({
          payload,
          status: response.status,
          fallbackMessage: response.status === 401 || response.status === 403
            ? "You do not have access to these document generation tools."
            : "Failed to load document generation tools.",
        });
        setMatterFormSummaries([]);
        setSelectedMatterFormId(null);
        setSelectedMatterFormDetail(null);
        setMatterFormToolsChecked(true);
        setMatterFormSetupError(nextError);
        return [] as SmartIntakeMatterFormReadinessSummary[];
      }

      const forms = payload.forms ?? [];
      setMatterFormSummaries(forms);
      setMatterFormToolsChecked(true);
      setMatterFormSetupError(null);
      return forms;
    } catch (error) {
      setMatterFormSummaries([]);
      setSelectedMatterFormId(null);
      setSelectedMatterFormDetail(null);
      setMatterFormToolsChecked(true);
      setMatterFormSetupError({
        code: null,
        message: error instanceof Error ? error.message : "Failed to load document generation tools.",
        missingTables: [],
        status: null,
      });
      return [] as SmartIntakeMatterFormReadinessSummary[];
    } finally {
      setMatterFormBusyKey((current) => current === "load:forms" ? null : current);
    }
  };

  const loadMatterFormDetail = async (formTemplateVersionId: string) => {
    const endpoint = buildMatterDocumentGenerationUrl(formTemplateVersionId);
    if (!endpoint) {
      throw new Error("This portal is missing a document-generation route.");
    }

    setMatterFormBusyKey(`load:${formTemplateVersionId}`);
    try {
      const response = await fetch(endpoint, {
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => ({})) as {
        code?: string;
        error?: string;
        missingTables?: string[];
        detail?: SmartIntakeMatterFormGenerationDetail | null;
      };
      if (!response.ok) {
        const nextError = normalizeMatterFormApiError({
          payload,
          status: response.status,
          fallbackMessage: "Failed to load form readiness.",
        });
        setMatterFormSetupError(nextError);
        throw new Error(nextError.message);
      }

      setMatterFormSetupError(null);
      setSelectedMatterFormId(formTemplateVersionId);
      setSelectedMatterFormDetail(payload.detail ?? null);
      setMatterFormDrafts({});
      return payload.detail ?? null;
    } finally {
      setMatterFormBusyKey((current) => current === `load:${formTemplateVersionId}` ? null : current);
    }
  };

  const refreshMatterFormState = async (formTemplateVersionId: string | null) => {
    const forms = await loadMatterFormSummaries();
    if (!formTemplateVersionId) {
      return;
    }

    if (!forms.some((form) => form.formTemplateVersionId === formTemplateVersionId)) {
      setSelectedMatterFormId(null);
      setSelectedMatterFormDetail(null);
      return;
    }

    await loadMatterFormDetail(formTemplateVersionId);
  };

  useEffect(() => {
    if (activePageRendererKey !== "documents_workspace" || !canAttemptMatterDocumentTools || matterFormToolsChecked) {
      return;
    }

    void loadMatterFormSummaries();
  }, [activePageRendererKey, canAttemptMatterDocumentTools, matterFormToolsChecked]);

  const openMatterFormDrawer = async () => {
    if (!canAttemptMatterDocumentTools) {
      return;
    }

    setMatterFormDrawerOpen(true);
    setMatterFormFeedback(null);
    setMatterFormBusyKey("load:forms");
    try {
      const forms = await loadMatterFormSummaries();
      if (forms.length === 1) {
        await loadMatterFormDetail(forms[0].formTemplateVersionId);
      } else {
        setSelectedMatterFormId(null);
        setSelectedMatterFormDetail(null);
      }
    } catch (error) {
      setMatterFormFeedback(error instanceof Error ? error.message : "Failed to open form generation.");
    } finally {
      setMatterFormBusyKey(null);
    }
  };

  const openMatterFormSetup = async () => {
    if (!canAttemptMatterDocumentTools) {
      return;
    }

    setMatterFormDrawerOpen(true);
    setMatterFormFeedback(null);
    if (!matterFormToolsChecked) {
      await loadMatterFormSummaries();
    }
  };

  const selectMatterForm = async (formTemplateVersionId: string) => {
    setMatterFormDrawerOpen(true);
    setMatterFormFeedback(null);
    setSelectedMatterFormId(formTemplateVersionId);
    try {
      await loadMatterFormDetail(formTemplateVersionId);
    } catch (error) {
      setMatterFormFeedback(error instanceof Error ? error.message : "Failed to load form detail.");
    }
  };

  const setMatterFormDraftValue = (canonicalPath: string, value: string) => {
    setMatterFormDrafts((current) => ({
      ...current,
      [canonicalPath]: value,
    }));
  };

  const resetMatterFormDraftValue = (canonicalPath: string) => {
    setMatterFormDrafts((current) => {
      const next = { ...current };
      delete next[canonicalPath];
      return next;
    });
  };

  const submitMatterFormAction = async (
    action: "generate" | "request_missing" | "save_operator_answers" | "process_documents",
    options?: MatterFormGenerationSubmitOptions,
  ) => {
    const endpoint = buildMatterDocumentGenerationUrl(selectedMatterFormId);
    if (!endpoint || !selectedMatterFormId || !selectedMatterFormDetail) {
      setMatterFormFeedback("Pick a form before using document generation.");
      return;
    }

    const answers = action === "save_operator_answers"
      ? selectedMatterFormDetail.allFields.flatMap((field) => {
          if (!Object.prototype.hasOwnProperty.call(matterFormDrafts, field.canonicalPath)) {
            return [];
          }

          const nextValue = matterFormDrafts[field.canonicalPath] ?? "";
          if (nextValue === (field.currentValue ?? "")) {
            return [];
          }

          return [{
            canonicalPath: field.canonicalPath,
            questionId: field.questionId,
            value: nextValue,
          }];
        })
      : [];

    setMatterFormBusyKey(action);
    setMatterFormFeedback(null);

    try {
      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action,
          answers,
          canonicalPaths: options?.canonicalPaths ?? undefined,
        }),
      });

      const payload = await response.json().catch(() => ({})) as {
        code?: string;
        error?: string;
        missingTables?: string[];
        requestId?: string;
        renderRunId?: string;
        documentCount?: number;
        contextDocumentCount?: number;
        contextChunkCount?: number;
      };
      if (!response.ok) {
        const nextError = normalizeMatterFormApiError({
          payload,
          status: response.status,
          fallbackMessage: "Failed to update document generation.",
        });
        setMatterFormSetupError(nextError);
        throw new Error(nextError.message);
      }

      setMatterFormSetupError(null);
      if (action === "save_operator_answers") {
        setMatterFormDrafts({});
        setMatterFormFeedback("Saved operator answers into the client bank.");
      } else if (action === "request_missing") {
        setMatterFormFeedback(payload.requestId
          ? `Sent missing fields request ${payload.requestId}.`
          : "Sent a missing fields Smart Intake follow-up.");
      } else if (action === "process_documents") {
        const documentCount = typeof payload.documentCount === "number" ? payload.documentCount : null;
        const contextDocumentCount = typeof payload.contextDocumentCount === "number" ? payload.contextDocumentCount : null;
        const contextChunkCount = typeof payload.contextChunkCount === "number" ? payload.contextChunkCount : null;
        setMatterFormFeedback(
          documentCount !== null
            ? `Reprocessed ${documentCount} document${documentCount === 1 ? "" : "s"}${contextDocumentCount && contextDocumentCount > 0 ? `, refreshed AI context for ${contextDocumentCount} file${contextDocumentCount === 1 ? "" : "s"}` : ""}${contextChunkCount && contextChunkCount > 0 ? `, and indexed ${contextChunkCount} chunk${contextChunkCount === 1 ? "" : "s"}` : ""}.`
            : "Reprocessed matter documents for this form.",
        );
      } else {
        setMatterFormFeedback(payload.renderRunId
          ? `Queued generation run ${payload.renderRunId}.`
          : "Queued PDF generation.");
      }

      await refreshMatterFormState(selectedMatterFormId);
      await props.onRefreshPortal?.();
    } catch (error) {
      setMatterFormFeedback(error instanceof Error ? error.message : "Failed to update document generation.");
    } finally {
      setMatterFormBusyKey((current) => current === action ? null : current);
    }
  };

  const connectGeneratedDocumentToServer = async (entry: SmartIntakeMatterGeneratedArtifactSummary) => {
    if (!matterDocumentOperatorBasePath || !entry.pdfOutputId) {
      setMatterFormFeedback("Open this workspace from the tenant directory as an operator to connect generated PDFs.");
      return;
    }

    setFormGenerationConnectBusyOutputId(entry.pdfOutputId);
    setMatterFormFeedback(null);
    setBrowserExtensionPairing(null);

    try {
      const response = await fetch(
        `${matterDocumentOperatorBasePath}/form-generation/${encodeURIComponent(entry.formTemplateVersionId)}/artifacts/${encodeURIComponent(entry.pdfOutputId)}/connect`,
        {
          method: "POST",
          credentials: "same-origin",
        },
      );
      const payload = await response.json().catch(() => ({})) as {
        error?: string;
        fileName?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to connect generated PDF to the server.");
      }

      setMatterFormFeedback(`Connected ${payload.fileName ?? entry.pdfFileName ?? "generated PDF"} to the server for the browser extension.`);
      await refreshMatterFormState(entry.formTemplateVersionId);
      await props.onRefreshPortal?.();
    } catch (error) {
      setMatterFormFeedback(error instanceof Error ? error.message : "Failed to connect generated PDF to the server.");
    } finally {
      setFormGenerationConnectBusyOutputId(null);
    }
  };

  const refreshBrowserExtensionPortalStatus = useCallback(async () => {
    if (!operatorPortalId || !browserExtensionStatusApiPath) {
      const nextStatus = { state: "idle" } satisfies BrowserExtensionPortalStatus;
      setBrowserExtensionPortalStatus(nextStatus);
      return nextStatus;
    }

    setBrowserExtensionPortalStatusBusy(true);
    try {
      const response = await fetch(browserExtensionStatusApiPath, {
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => ({})) as Partial<BrowserExtensionPortalStatus> & {
        error?: string;
      };
      if (!response.ok || (payload.state !== "idle" && payload.state !== "active")) {
        throw new Error(payload.error || "Failed to load Chrome extension status.");
      }

      const nextStatus = payload.state === "active"
        ? {
          state: "active" as const,
          sessionExpiresAt: payload.sessionExpiresAt ?? null,
          pairedAt: payload.pairedAt ?? null,
          pairingCodeDisplay: payload.pairingCodeDisplay ?? null,
          caseDisplayName: payload.caseDisplayName ?? null,
          streamLabel: payload.streamLabel ?? null,
          browserLabel: payload.browserLabel ?? null,
          clientLabel: payload.clientLabel ?? null,
        }
        : { state: "idle" as const };
      setBrowserExtensionPortalStatus(nextStatus);
      if (nextStatus.state === "active") {
        setBrowserExtensionPairing(null);
        setBrowserExtensionPairingCopied(false);
        setBrowserExtensionPairingFeedback(null);
      }
      return nextStatus;
    } catch {
      const nextStatus = { state: "idle" } satisfies BrowserExtensionPortalStatus;
      setBrowserExtensionPortalStatus(nextStatus);
      return nextStatus;
    } finally {
      setBrowserExtensionPortalStatusBusy(false);
    }
  }, [browserExtensionStatusApiPath, operatorPortalId]);

  useEffect(() => {
    if (
      activePageRendererKey !== "documents_workspace"
      || !showMatterDocumentTools
      || !operatorPortalId
      || !browserExtensionStatusApiPath
    ) {
      return;
    }

    void refreshBrowserExtensionPortalStatus();
  }, [
    activePageRendererKey,
    browserExtensionStatusApiPath,
    operatorPortalId,
    refreshBrowserExtensionPortalStatus,
    showMatterDocumentTools,
  ]);

  const copyBrowserExtensionPairingPayload = useCallback(async () => {
    if (!browserExtensionPairing || typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      return;
    }

    try {
      await navigator.clipboard.writeText(browserExtensionPairing.pairingPayload);
      setBrowserExtensionPairingCopied(true);
      setBrowserExtensionPairingFeedback("Copied pairing payload.");
    } catch {
      setBrowserExtensionPairingFeedback("Copy failed. Select the payload and copy it manually.");
    }
  }, [browserExtensionPairing]);

  const startBrowserExtensionPairing = async () => {
    if (!matterDocumentOperatorBasePath) {
      setMatterFormFeedback("Open this workspace from the tenant directory as an operator to start browser-extension pairing.");
      setBrowserExtensionPairingFeedback("Open this workspace from the tenant directory as an operator to start browser-extension pairing.");
      setBrowserExtensionPairingPanelOpen(true);
      return;
    }

    setBrowserExtensionPairingBusy(true);
    setMatterFormFeedback(null);
    setBrowserExtensionPairingPanelOpen(true);
    setBrowserExtensionPairingFeedback(null);
    setBrowserExtensionPairingCopied(false);

    try {
      const response = await fetch(`${matterDocumentOperatorBasePath}/browser-extension/pair`, {
        method: "POST",
        credentials: "same-origin",
      });
      const payload = await response.json().catch(() => ({})) as Partial<BrowserExtensionPairStartResponse> & {
        error?: string;
      };
      if (!response.ok || !payload.pairingCode || !payload.pairingExpiresAt) {
        throw new Error(payload.error || "Failed to start browser extension pairing.");
      }

      const appOrigin = typeof window !== "undefined" ? window.location.origin : "";
      setBrowserExtensionPairing({
        pairingCode: payload.pairingCode,
        pairingPayload: appOrigin ? `${appOrigin}::${payload.pairingCode}` : payload.pairingCode,
        pairingExpiresAt: payload.pairingExpiresAt,
      });
      setBrowserExtensionPortalStatus({ state: "idle" });
      setMatterFormFeedback(`Pairing ready. Paste ${payload.pairingCode} into the extension.`);
      setBrowserExtensionPairingFeedback("Pairing ready. Paste the payload into the extension.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to start browser extension pairing.";
      setMatterFormFeedback(message);
      setBrowserExtensionPairing(null);
      setBrowserExtensionPairingFeedback(message);
    } finally {
      setBrowserExtensionPairingBusy(false);
    }
  };

  const requestBrowserExtensionPairing = useCallback(async (status?: BrowserExtensionPortalStatus) => {
    if (
      (status ?? browserExtensionPortalStatus).state === "active"
      || browserExtensionPairing
      || browserExtensionPairingBusy
      || browserExtensionPairingStartRef.current
    ) {
      return;
    }

    browserExtensionPairingStartRef.current = true;
    try {
      await startBrowserExtensionPairing();
    } finally {
      browserExtensionPairingStartRef.current = false;
    }
  }, [browserExtensionPairing, browserExtensionPairingBusy, browserExtensionPortalStatus, startBrowserExtensionPairing]);

  const primeBrowserExtensionPairingPanel = useCallback(() => {
    void (async () => {
      const nextStatus = await refreshBrowserExtensionPortalStatus();
      await requestBrowserExtensionPairing(nextStatus);
    })();
  }, [refreshBrowserExtensionPortalStatus, requestBrowserExtensionPairing]);

  const handleBrowserExtensionPairingOpenChange = useCallback((nextOpen: boolean) => {
    setBrowserExtensionPairingPanelOpen(nextOpen);
  }, []);

  const openTarget = (targetId: string | null | undefined) => {
    if (!targetId || !drillTargets[targetId]) {
      return;
    }
    setActivePageCardId(null);
    setActiveTargetId(targetId);
  };

  const openPageCardById = (cardId: string | null | undefined) => {
    if (!cardId) {
      return;
    }

    const card = cardById.get(cardId) ?? visibleCards.find((entry) => entry.id === cardId) ?? null;
    if (!card) {
      return;
    }

    setActiveTargetId(null);
    setActivePageCardId(card.id);
  };

  const openCardSurface = (card: ImmigrationWorkspaceCard) => {
    const activation = workspaceBehaviorContract?.resolveCardActivation({
      card,
      definition: getPortalWidgetDefinition(card.widgetType),
    }) ?? { kind: "none" as const };

    if (activation.kind === "page") {
      setActiveTargetId(null);
      setActivePageCardId(activation.cardId);
      return;
    }

    if (activation.kind === "drill") {
      openTarget(activation.targetId);
    }
  };

  const handleAssistantAction = async (action: PortalAssistantNextAction) => {
    const catalogEntry = findImmigrationAssistantActionById(assistantActionCatalog, action.actionId);
    if (!catalogEntry || catalogEntry.kind !== action.kind) {
      throw new Error("That assistant action is no longer available.");
    }

    switch (catalogEntry.kind) {
      case "open_request":
      case "open_request_group":
      case "start_upload":
        setAssistantOpen(false);
        openTarget(catalogEntry.targetId ?? null);
        return;
      case "open_documents_page":
      case "open_booking_page":
        setAssistantOpen(false);
        openPageCardById(catalogEntry.pageCardId ?? null);
        return;
      case "acknowledge_info": {
        const request = catalogEntry.requestId ? requestById.get(catalogEntry.requestId) ?? null : null;
        if (!request) {
          throw new Error("That request is no longer available.");
        }
        const acknowledged = await acknowledgeInfoRequest(request);
        if (!acknowledged) {
          throw new Error("Unable to acknowledge that request right now.");
        }
        setAssistantOpen(false);
        return;
      }
      case "escalate_consultant":
        setAssistantOpen(false);
        if (catalogEntry.pageCardId) {
          openPageCardById(catalogEntry.pageCardId);
          return;
        }
        openTarget(catalogEntry.targetId ?? null);
        return;
      default:
        return;
    }
  };

  const closePage = () => {
    setActivePageCardId(null);
  };

  const closeStack = () => {
    setActiveTargetId(null);
  };

  const stepBack = (layer: 1 | 2 | 3) => {
    if (layer === 1) {
      closeStack();
      return;
    }

    const nextTarget = drillTrail[layer - 2];
    setActiveTargetId(nextTarget?.id ?? null);
  };

  const submitQuestionnaire = async (request: ImmigrationWorkspaceRequestSummary, mode: "draft" | "submit") => {
    if (!props.portalContext) {
      return;
    }

    const answers = draftAnswers[request.id] ?? buildQuestionInitialValue(request.questionnaireTemplate);
    setPendingActionId(request.id);
    setFeedback(null);

    try {
      const response = await fetch(buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: "profile/questionnaire",
      }), {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          requestId: request.id,
          mode,
          answers,
          token: props.portalContext.token ?? null,
          invite: props.portalContext.invite ?? null,
        }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to save questionnaire.");
      }

      setFeedback(mode === "draft" ? "Draft saved." : "Questionnaire submitted.");
      await props.onRefreshPortal?.();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to save questionnaire.");
    } finally {
      setPendingActionId(null);
    }
  };

  const uploadDocument = async (request: ImmigrationWorkspaceRequestSummary) => {
    if (!props.portalContext) {
      return;
    }

    const file = uploadState[request.id];
    if (!file) {
      setFeedback("Choose a file before uploading.");
      return;
    }

    setPendingActionId(request.id);
    setFeedback(null);

    try {
      const form = new FormData();
      form.set("file", file);
      form.set("requestId", request.id);
      if (props.portalContext.token) {
        form.set("token", props.portalContext.token);
      }
      if (props.portalContext.invite) {
        form.set("invite", props.portalContext.invite);
      }

      const response = await fetch(buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: "profile/document-upload",
      }), {
        method: "POST",
        body: form,
      });
      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to upload document.");
      }

      setUploadState((current) => ({ ...current, [request.id]: null }));
      setFeedback("Document uploaded.");
      await props.onRefreshPortal?.();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to upload document.");
    } finally {
      setPendingActionId(null);
    }
  };

  const acknowledgeInfoRequest = async (request: ImmigrationWorkspaceRequestSummary) => {
    if (!props.portalContext) {
      return false;
    }

    setPendingActionId(request.id);
    setFeedback(null);

    try {
      const response = await fetch(buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: "requests/acknowledge",
      }), {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          requestId: request.id,
          token: props.portalContext.token ?? null,
          invite: props.portalContext.invite ?? null,
        }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to acknowledge request.");
      }

      setFeedback("Request acknowledged.");
      await props.onRefreshPortal?.();
      return true;
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to acknowledge request.");
      return false;
    } finally {
      setPendingActionId(null);
    }
  };

  const submitBookingAction = async (status: "confirmed" | "reschedule_requested") => {
    if (!props.portalContext || !bookingCard) {
      return;
    }

    setPendingActionId(bookingCard.id);
    setFeedback(null);

    try {
      const response = await fetch(buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: "booking",
      }), {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          appointmentId: bookingAppointment?.id ?? null,
          requestId: bookingAppointment?.requestId ?? null,
          status,
          startsAt: toIsoStringFromLocalInput(bookingStartsAt),
          locationLabel: bookingLocationLabel || null,
          hostName: bookingHostName || null,
          bookingUrl: bookingAppointment?.bookingUrl ?? null,
          token: props.portalContext.token ?? null,
          invite: props.portalContext.invite ?? null,
        }),
      });
      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to update booking.");
      }

      setFeedback(status === "confirmed" ? "Booking confirmed." : "Reschedule request sent.");
      await props.onRefreshPortal?.();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to update booking.");
    } finally {
      setPendingActionId(null);
    }
  };

  const handleHeaderAction = async (action: "assistant" | "share" | "messages" | "requests") => {
    if (action === "share") {
      try {
        await navigator.clipboard.writeText(window.location.href);
        setFeedback("Portal link copied.");
      } catch {
        setFeedback("Could not copy the portal link.");
      }
      return;
    }

    if (action === "messages") {
      openTarget(activityCard?.drillTargetId ?? workspace.cards[0]?.drillTargetId ?? null);
      return;
    }

    if (action === "requests") {
      openTarget(actionCard?.drillTargetId ?? workspace.cards[0]?.drillTargetId ?? null);
      return;
    }

    setAssistantOpen(true);
  };

  const setQuestionDraftValue = (
    requestId: string,
    template: ImmigrationWorkspaceQuestionnaireTemplate,
    questionId: string,
    value: string,
  ) => {
    setDraftAnswers((current) => ({
      ...current,
      [requestId]: {
        ...(current[requestId] ?? buildQuestionInitialValue(template)),
        [questionId]: value,
      },
    }));
  };

  const setExpandedQuestionState = (requestId: string, questionId: string, expanded: boolean) => {
    setExpandedQuestions((current) => ({
      ...current,
      [requestId]: {
        ...(current[requestId] ?? {}),
        [questionId]: expanded,
      },
    }));
  };

  const setDocumentGroupReviewState = (requestId: string, groupKey: string, reviewing: boolean) => {
    setReviewingDocumentGroups((current) => ({
      ...current,
      [requestId]: {
        ...(current[requestId] ?? {}),
        [groupKey]: reviewing,
      },
    }));
  };

  const setLocallyConfirmedQuestionState = (requestId: string, questionId: string, confirmed: boolean) => {
    setLocallyConfirmedQuestions((current) => ({
      ...current,
      [requestId]: {
        ...(current[requestId] ?? {}),
        [questionId]: confirmed,
      },
    }));
  };

  const buildQuestionRenderStates = (
    request: ImmigrationWorkspaceRequestSummary,
    template: ImmigrationWorkspaceQuestionnaireTemplate,
    answers: Record<string, unknown>,
  ) => {
    return template.questions.map((question) => {
      const prefill = question.smartIntakePrefill ?? null;
      const value = typeof answers[question.id] === "string"
        ? String(answers[question.id])
        : "";
      const hasLocalValue = value.trim().length > 0;
      const isExpanded = Boolean(expandedQuestions[request.id]?.[question.id]);
      const isLocallyConfirmed = Boolean(locallyConfirmedQuestions[request.id]?.[question.id]);
      const showConflictCard = !isExpanded
        && !isLocallyConfirmed
        && Boolean(prefill?.hasConflict)
        && (prefill?.conflictOptions?.length ?? 0) > 1;
      const showConfirmedCard = !showConflictCard && !isExpanded && (
        prefill?.renderState === "confirmed"
        || isLocallyConfirmed
      );
      const showSuggestedCard = !showConflictCard
        && !isExpanded
        && !hasLocalValue
        && !isLocallyConfirmed
        && prefill?.renderState === "suggested";
      const batchKeySource = prefill?.sourceDocumentId ?? prefill?.sourceLabel ?? null;
      const batchGroupKey = showSuggestedCard
        && prefill?.sourceKind === "document_extraction"
        && batchKeySource
        ? `document:${batchKeySource}`
        : null;

      return {
        question,
        value,
        hasLocalValue,
        isExpanded,
        isLocallyConfirmed,
        prefill,
        showConflictCard,
        showConfirmedCard,
        showSuggestedCard,
        suggestionValue: prefill?.inputValue || prefill?.displayValue || "",
        batchGroupKey,
      } satisfies QuestionRenderState;
    });
  };

  const buildDocumentSuggestionGroups = (
    request: ImmigrationWorkspaceRequestSummary,
    questionStates: readonly QuestionRenderState[],
  ) => {
    const grouped = new Map<string, QuestionRenderState[]>();
    questionStates.forEach((state) => {
      if (!state.batchGroupKey) {
        return;
      }

      const bucket = grouped.get(state.batchGroupKey) ?? [];
      bucket.push(state);
      grouped.set(state.batchGroupKey, bucket);
    });

    return [...grouped.entries()]
      .filter(([, states]) => states.length > 1)
      .map(([key, states]) => {
        const firstPrefill = states[0]?.prefill ?? null;
        const documentSummary = firstPrefill?.sourceDocumentId
          ? documentById.get(firstPrefill.sourceDocumentId) ?? null
          : null;
        const confidenceValues = states
          .map((state) => state.prefill?.extractedConfidence)
          .filter((value): value is number => typeof value === "number");
        const averageConfidence = confidenceValues.length > 0
          ? confidenceValues.reduce((sum, value) => sum + value, 0) / confidenceValues.length
          : null;

        return {
          key,
          label: documentSummary?.fileName
            ?? documentSummary?.label
            ?? firstPrefill?.sourceLabel
            ?? "uploaded document",
          sourceLabel: firstPrefill?.sourceLabel ?? null,
          documentId: firstPrefill?.sourceDocumentId ?? null,
          classification: documentSummary?.classification ?? null,
          averageConfidence,
          questionStates: states,
          isReviewing: Boolean(reviewingDocumentGroups[request.id]?.[key]),
          hasConflict: states.some((state) => Boolean(state.prefill?.hasConflict)),
        } satisfies DocumentSuggestionGroup;
      });
  };

  const buildQuestionPrefillSummary = (questionStates: readonly QuestionRenderState[]) => {
    return questionStates.reduce((summary, state) => {
      if (state.showConflictCard) {
        summary.conflictCount += 1;
        return summary;
      }

      if (state.showConfirmedCard) {
        summary.confirmedCount += 1;
        return summary;
      }

      if (state.showSuggestedCard) {
        summary.suggestedCount += 1;
        return summary;
      }

      summary.unansweredCount += 1;
      return summary;
    }, {
      unansweredCount: 0,
      suggestedCount: 0,
      confirmedCount: 0,
      conflictCount: 0,
    });
  };

  const resolveConflictChoice = (args: {
    request: ImmigrationWorkspaceRequestSummary;
    template: ImmigrationWorkspaceQuestionnaireTemplate;
    questionId: string;
    value: string;
  }) => {
    setQuestionDraftValue(args.request.id, args.template, args.questionId, args.value);
    setExpandedQuestionState(args.request.id, args.questionId, false);
    setLocallyConfirmedQuestionState(args.request.id, args.questionId, true);
  };

  const confirmDocumentSuggestionGroup = (
    request: ImmigrationWorkspaceRequestSummary,
    template: ImmigrationWorkspaceQuestionnaireTemplate,
    group: DocumentSuggestionGroup,
  ) => {
    setDraftAnswers((current) => {
      const nextRequestAnswers = {
        ...(current[request.id] ?? buildQuestionInitialValue(template)),
      };

      group.questionStates.forEach((state) => {
        nextRequestAnswers[state.question.id] = state.suggestionValue;
      });

      return {
        ...current,
        [request.id]: nextRequestAnswers,
      };
    });

    setLocallyConfirmedQuestions((current) => ({
      ...current,
      [request.id]: {
        ...(current[request.id] ?? {}),
        ...Object.fromEntries(group.questionStates.map((state) => [state.question.id, true])),
      },
    }));

    setExpandedQuestions((current) => ({
      ...current,
      [request.id]: {
        ...(current[request.id] ?? {}),
        ...Object.fromEntries(group.questionStates.map((state) => [state.question.id, false])),
      },
    }));

    setDocumentGroupReviewState(request.id, group.key, false);
  };

  const renderDocumentSuggestionGroupCards = (
    request: ImmigrationWorkspaceRequestSummary,
    groups: readonly DocumentSuggestionGroup[],
  ) => {
    if (groups.length === 0) {
      return null;
    }

    return (
      <div className="iq-batch-list">
        {groups.map((group) => {
          const confidenceLabel = typeof group.averageConfidence === "number"
            ? `${Math.round(group.averageConfidence * 100)}% average confidence`
            : null;
          const classificationLabel = formatLabel(group.classification);

          return (
            <div key={group.key} className="iq-batch-card">
              <div className="iq-state-head">
                <div>
                  <div className="iq-state-title">{group.label}</div>
                  <div className="iq-state-meta">
                    {group.questionStates.length} answers extracted
                    {classificationLabel ? ` · ${classificationLabel}` : ""}
                    {confidenceLabel ? ` · ${confidenceLabel}` : ""}
                  </div>
                </div>
                <span className={`iq-state-pill ${group.hasConflict ? "iq-state-pill-suggested" : "iq-state-pill-confirmed"}`}>
                  {group.hasConflict ? "Review fields" : "Confirm together"}
                </span>
              </div>
              <div className="iq-batch-fields">
                {group.questionStates.map((state) => (
                  <div className="iq-batch-field" key={`${group.key}:${state.question.id}`}>
                    <span className="iq-batch-field-label">{state.question.label}</span>
                    <span className="iq-batch-field-value">{state.prefill?.displayValue || state.suggestionValue || "Suggested answer"}</span>
                  </div>
                ))}
              </div>
              {group.hasConflict ? (
                <div className="iq-state-warning">
                  One or more extracted answers from this document conflict with other answers in your file. Review them one by one before you save.
                </div>
              ) : group.isReviewing ? (
                <div className="iq-state-meta">You are reviewing these answers individually below.</div>
              ) : (
                <div className="iq-state-meta">Confirm this document once instead of clicking through each field separately.</div>
              )}
              <div className="iq-state-actions">
                {!group.hasConflict ? (
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => confirmDocumentSuggestionGroup(request, request.questionnaireTemplate!, group)}
                  >
                    Confirm all {group.questionStates.length} answers
                  </button>
                ) : null}
                <button
                  className="btn"
                  type="button"
                  onClick={() => setDocumentGroupReviewState(request.id, group.key, !group.isReviewing)}
                >
                  {group.isReviewing ? "Hide field-by-field review" : "Review individually"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderQuestionFields = (
    request: ImmigrationWorkspaceRequestSummary,
    template: ImmigrationWorkspaceQuestionnaireTemplate,
    answers: Record<string, unknown>,
  ) => {
    const questionStates = buildQuestionRenderStates(request, template, answers);
    const suggestionGroups = buildDocumentSuggestionGroups(request, questionStates);
    const hiddenSuggestedQuestionIds = new Set(
      suggestionGroups
        .filter((group) => !group.isReviewing)
        .flatMap((group) => group.questionStates.map((state) => state.question.id)),
    );

    return (
      <>
        {renderDocumentSuggestionGroupCards(request, suggestionGroups)}
        {questionStates.map((state) => {
          const { question, prefill, value, showConflictCard, showConfirmedCard, showSuggestedCard } = state;

          if (showConflictCard) {
            return (
              <div key={question.id} className="iq-state-card iq-state-card-conflict">
                <div className="iq-state-head">
                  <div>
                    <div className="iq-state-title">{question.label}</div>
                    <div className="iq-state-meta">
                      We found conflicting answers in your file. Choose the value you want to keep.
                    </div>
                  </div>
                  <span className="iq-state-pill iq-state-pill-suggested">Resolve conflict</span>
                </div>
                <div className="iq-conflict-options">
                  {(prefill?.conflictOptions ?? []).map((option) => {
                    const optionValue = option.inputValue ?? option.displayValue ?? "";
                    const confidenceLabel = typeof option.extractedConfidence === "number"
                      ? ` · ${Math.round(option.extractedConfidence * 100)}% confidence`
                      : "";
                    const sourcesLabel = option.sourceLabels.length > 0
                      ? option.sourceLabels.join(", ")
                      : option.sourceLabel ?? "your file";

                    return (
                      <button
                        key={`${question.id}:${option.answerKey}`}
                        className="iq-conflict-option"
                        type="button"
                        onClick={() => resolveConflictChoice({
                          request,
                          template,
                          questionId: question.id,
                          value: optionValue,
                        })}
                      >
                        <span className="iq-conflict-option-value">{option.displayValue || option.inputValue || "Use this value"}</span>
                        <span className="iq-conflict-option-meta">
                          {sourcesLabel}
                          {option.sourceCount > 1 ? ` · ${option.sourceCount} matching sources` : ""}
                          {confidenceLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="iq-state-actions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setQuestionDraftValue(
                        request.id,
                        template,
                        question.id,
                        state.suggestionValue,
                      );
                      setExpandedQuestionState(request.id, question.id, true);
                      setLocallyConfirmedQuestionState(request.id, question.id, false);
                    }}
                  >
                    Enter a different answer
                  </button>
                </div>
              </div>
            );
          }

          if (showConfirmedCard) {
            const confirmationLabel = prefill?.confirmationState === "confirmed_by_rcic"
              ? "Confirmed by your case team"
              : state.isLocallyConfirmed
                ? "Ready to save"
                : "Already confirmed";
            const sourceLabel = prefill?.sourceLabel
              ? `From ${prefill.sourceLabel}`
              : "Saved in your file";

            return (
              <div key={question.id} className="iq-state-card iq-state-card-confirmed">
                <div className="iq-state-head">
                  <div>
                    <div className="iq-state-title">{question.label}</div>
                    <div className="iq-state-meta">{sourceLabel}</div>
                  </div>
                  <span className="iq-state-pill iq-state-pill-confirmed">{confirmationLabel}</span>
                </div>
                <div className="iq-state-value">{value || prefill?.displayValue || "Saved"}</div>
                <div className="iq-state-actions">
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setQuestionDraftValue(
                        request.id,
                        template,
                        question.id,
                        value || prefill?.inputValue || prefill?.displayValue || "",
                      );
                      setExpandedQuestionState(request.id, question.id, true);
                      setLocallyConfirmedQuestionState(request.id, question.id, false);
                    }}
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          }

          if (showSuggestedCard && hiddenSuggestedQuestionIds.has(question.id)) {
            return null;
          }

          if (showSuggestedCard) {
            const confidenceLabel = typeof prefill?.extractedConfidence === "number"
              ? ` · ${Math.round(prefill.extractedConfidence * 100)}% confidence`
              : "";
            const suggestionSource = prefill?.sourceLabel
              ? `Extracted from ${prefill.sourceLabel}${confidenceLabel}`
              : `Suggested from your file${confidenceLabel}`;

            return (
              <div key={question.id} className="iq-state-card iq-state-card-suggested">
                <div className="iq-state-head">
                  <div>
                    <div className="iq-state-title">{question.label}</div>
                    <div className="iq-state-meta">{suggestionSource}</div>
                  </div>
                  <span className="iq-state-pill iq-state-pill-suggested">
                    {prefill?.hasConflict ? "Needs review" : "Please confirm"}
                  </span>
                </div>
                <div className="iq-state-value">{prefill?.displayValue || "Suggested answer available"}</div>
                {prefill?.hasConflict ? (
                  <div className="iq-state-warning">
                    Your file has conflicting answers for this field. Choose the correct one before you submit.
                  </div>
                ) : null}
                <div className="iq-state-actions">
                  <button
                    className="btn btn-primary"
                    type="button"
                    onClick={() => {
                      setQuestionDraftValue(
                        request.id,
                        template,
                        question.id,
                        state.suggestionValue,
                      );
                      setExpandedQuestionState(request.id, question.id, false);
                      setLocallyConfirmedQuestionState(request.id, question.id, true);
                    }}
                  >
                    Looks right
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setQuestionDraftValue(
                        request.id,
                        template,
                        question.id,
                        state.suggestionValue,
                      );
                      setExpandedQuestionState(request.id, question.id, true);
                      setLocallyConfirmedQuestionState(request.id, question.id, false);
                    }}
                  >
                    Edit
                  </button>
                </div>
              </div>
            );
          }

          if (question.type === "textarea") {
            return (
              <label key={question.id} className="iq-field">
                <span>{question.label}</span>
                <textarea
                  rows={4}
                  value={value}
                  onChange={(event) => {
                    setQuestionDraftValue(request.id, template, question.id, event.currentTarget.value);
                    setLocallyConfirmedQuestionState(request.id, question.id, false);
                  }}
                />
              </label>
            );
          }

          if (question.type === "single_select") {
            return (
              <label key={question.id} className="iq-field">
                <span>{question.label}</span>
                <select
                  value={value}
                  onChange={(event) => {
                    setQuestionDraftValue(request.id, template, question.id, event.currentTarget.value);
                    setLocallyConfirmedQuestionState(request.id, question.id, false);
                  }}
                >
                  <option value="">Select one</option>
                  {(question.options ?? []).map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            );
          }

          return (
            <label key={question.id} className="iq-field">
              <span>{question.label}</span>
              <input
                type={question.type === "date" ? "date" : "text"}
                value={value}
                onChange={(event) => {
                  setQuestionDraftValue(request.id, template, question.id, event.currentTarget.value);
                  setLocallyConfirmedQuestionState(request.id, question.id, false);
                }}
              />
            </label>
          );
        })}
      </>
    );
  };

  const activeRequestQuestionnaireAnswers = useMemo(() => (
    activeRequest?.questionnaireTemplate
      ? draftAnswers[activeRequest.id] ?? buildQuestionInitialValue(activeRequest.questionnaireTemplate)
      : null
  ), [activeRequest, draftAnswers]);

  const activeRequestQuestionStates = useMemo(() => (
    activeRequest?.questionnaireTemplate && activeRequestQuestionnaireAnswers
      ? buildQuestionRenderStates(activeRequest, activeRequest.questionnaireTemplate, activeRequestQuestionnaireAnswers)
      : []
  ), [activeRequest, activeRequestQuestionnaireAnswers, expandedQuestions, locallyConfirmedQuestions]);

  const activeRequestPrefillSummary = useMemo(() => (
    activeRequestQuestionStates.length > 0
      ? buildQuestionPrefillSummary(activeRequestQuestionStates)
      : activeRequest?.smartIntake?.prefillSummary ?? null
  ), [activeRequest?.smartIntake?.prefillSummary, activeRequestQuestionStates]);

  const browserExtensionPairingExpiryLabel = useMemo(() => (
    formatPairingExpiryCountdown(browserExtensionPairing?.pairingExpiresAt, browserExtensionPairingNow)
      ?? formatDate(browserExtensionPairing?.pairingExpiresAt, "dateTime")
  ), [browserExtensionPairing?.pairingExpiresAt, browserExtensionPairingNow]);

  const documentsHeaderActions = useMemo(() => {
    if (!showMatterDocumentTools) {
      return null;
    }

    const renderActionButton = (args: {
      label: string;
      onClick: () => void;
      disabled?: boolean;
      primary?: boolean;
    }) => (
      <button
        type="button"
        onClick={args.onClick}
        disabled={args.disabled}
        className="inline-flex h-[32px] flex-1 items-center justify-center gap-1.5 rounded-[8px] border px-3 text-[12px] font-medium transition"
        style={{
          borderColor: args.primary ? "var(--color-bfn-ink)" : "var(--color-bfn-line)",
          background: args.primary ? "var(--color-bfn-ink)" : "var(--color-bfn-surface)",
          color: args.primary ? "#FFFFFF" : "var(--color-bfn-ink-2)",
          opacity: args.disabled ? 0.55 : 1,
          boxShadow: args.primary
            ? "0 1px 0 rgba(255,255,255,0.06) inset, 0 1px 2px rgba(10,10,8,0.12)"
            : "0 1px 0 rgba(10,10,8,0.02)",
          letterSpacing: 0,
          fontFamily: "Inter, -apple-system, system-ui, sans-serif",
          fontFeatureSettings: '"cv11", "ss01", "ss03"',
        }}
      >
        {args.label}
      </button>
    );

    const pairingCodeDisplay = browserExtensionPairing
      ? formatPairingCodeDisplay(browserExtensionPairing.pairingCode)
      : browserExtensionPortalStatus.pairingCodeDisplay ?? null;
    const browserExtensionActive = (
      browserExtensionPortalStatus.state === "active"
      && !browserExtensionPairing
      && !browserExtensionPairingBusy
    );
    const browserExtensionTriggerLabel = browserExtensionPairingBusy
      ? "Pairing..."
      : browserExtensionActive
        ? "Chrome · Active"
        : "Pair Chrome";

    return (
      <div className="flex flex-wrap items-center justify-end gap-2">
        {operatorPortalId ? (
          <PortalDropdown open={browserExtensionPairingPanelOpen} onOpenChange={handleBrowserExtensionPairingOpenChange}>
            <PortalDropdownTrigger
              aria-expanded={browserExtensionPairingPanelOpen ? "true" : "false"}
              aria-label="Pair Chrome"
              icon={<PortalStatusDot tone={browserExtensionActive ? "success" : browserExtensionPairingBusy ? "magic" : "neutral"} />}
              className="min-w-[126px] justify-start"
              disabled={browserExtensionPairingBusy}
              onClick={() => {
                if (!browserExtensionPairingPanelOpen) {
                  primeBrowserExtensionPairingPanel();
                }
              }}
            >
              {browserExtensionTriggerLabel}
            </PortalDropdownTrigger>
            <PortalDropdownContent
              align="start"
              side="bottom"
              sideOffset={6}
              collisionPadding={16}
              className="w-[19.5rem] max-w-[calc(100vw-2rem)]"
              onCloseAutoFocus={(event) => event.preventDefault()}
            >
              <div aria-live="polite">
                {browserExtensionActive ? (
                  <>
                    <PortalDropdownSection className="gap-1.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px]"
                          style={{ background: "var(--color-bfn-ok-soft)" }}
                        >
                          <Check className="h-[14px] w-[14px]" strokeWidth={1.8} style={{ color: "var(--color-bfn-ok)" }} />
                        </div>
                        <div className="min-w-0">
                          <PortalDropdownTitle>Chrome paired</PortalDropdownTitle>
                          <PortalDropdownSubtext>AI sidebar is live in your browser</PortalDropdownSubtext>
                        </div>
                      </div>
                    </PortalDropdownSection>
                    <PortalDropdownSection divided className="gap-1.5 text-[12px]">
                      <div className="flex items-center justify-between gap-3">
                        <span style={{ color: "var(--color-bfn-ink-3)" }}>Status</span>
                        <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                          <PortalStatusDot tone="success" />
                          Active
                        </span>
                      </div>
                      {(browserExtensionPortalStatus.caseDisplayName || browserExtensionPortalStatus.streamLabel) ? (
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ color: "var(--color-bfn-ink-3)" }}>Bound to</span>
                          <span className="text-right font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                            {[browserExtensionPortalStatus.caseDisplayName, browserExtensionPortalStatus.streamLabel].filter(Boolean).join(" · ")}
                          </span>
                        </div>
                      ) : null}
                      {browserExtensionPortalStatus.browserLabel ? (
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ color: "var(--color-bfn-ink-3)" }}>Browser</span>
                          <span className="text-right font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                            {browserExtensionPortalStatus.browserLabel}
                          </span>
                        </div>
                      ) : null}
                      {pairingCodeDisplay ? (
                        <div className="flex items-center justify-between gap-3">
                          <span style={{ color: "var(--color-bfn-ink-3)" }}>Session</span>
                          <PortalDropdownMonoText size="inline">{pairingCodeDisplay}</PortalDropdownMonoText>
                        </div>
                      ) : null}
                      {browserExtensionPortalStatus.pairedAt ? (
                        <div className="text-[10px]" style={{ color: "var(--color-bfn-ink-4)" }}>
                          Paired {formatDate(browserExtensionPortalStatus.pairedAt, "dateTime")}
                        </div>
                      ) : null}
                    </PortalDropdownSection>
                    <PortalDropdownSection divided className="gap-2">
                      <PortalDropdownActionRow>
                        {renderActionButton({
                          label: browserExtensionPortalStatusBusy ? "Refreshing..." : "Refresh",
                          onClick: () => {
                            void refreshBrowserExtensionPortalStatus();
                          },
                          disabled: browserExtensionPortalStatusBusy,
                        })}
                        {renderActionButton({
                          label: browserExtensionPairingBusy ? "Pairing..." : "New code",
                          onClick: () => {
                            void startBrowserExtensionPairing();
                          },
                          disabled: browserExtensionPairingBusy,
                          primary: true,
                        })}
                      </PortalDropdownActionRow>
                    </PortalDropdownSection>
                  </>
                ) : browserExtensionPairing ? (
                    <>
                      <PortalDropdownSection className="gap-1.5">
                      <div className="flex items-center gap-2.5">
                        <div
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px]"
                            style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
                          >
                            <Info className="h-[14px] w-[14px]" strokeWidth={1.6} />
                          </div>
                          <div className="min-w-0">
                            <PortalDropdownTitle>Pair Chrome extension</PortalDropdownTitle>
                            <PortalDropdownSubtext>Use this code in the Chrome extension</PortalDropdownSubtext>
                          </div>
                        </div>
                      </PortalDropdownSection>
                    <PortalDropdownSection divided className="items-center gap-1 py-[12px] text-center">
                      <PortalDropdownMonoText size="label" uppercase>Pairing code</PortalDropdownMonoText>
                      <PortalDropdownMonoText>{formatPairingCodeDisplay(browserExtensionPairing.pairingCode)}</PortalDropdownMonoText>
                      {browserExtensionPairingExpiryLabel ? (
                        <PortalDropdownMetaText className="font-normal" >
                          {browserExtensionPairingExpiryLabel}
                        </PortalDropdownMetaText>
                      ) : null}
                    </PortalDropdownSection>
                    <PortalDropdownSection divided className="gap-2.5 text-[12px] leading-[1.45]">
                      <div className="flex items-start gap-2">
                        <span className="mt-[1px] shrink-0 rounded-full px-1.5 py-[1px] text-[10px] font-semibold" style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-3)" }}>1</span>
                        <span style={{ color: "var(--color-bfn-ink-2)" }}>Open <b style={{ color: "var(--color-bfn-ink)", fontWeight: 600 }}>CoArray IRCC Autofill</b>.</span>
                      </div>
                      <div className="flex items-start gap-2">
                        <span className="mt-[1px] shrink-0 rounded-full px-1.5 py-[1px] text-[10px] font-semibold" style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-3)" }}>2</span>
                        <span style={{ color: "var(--color-bfn-ink-2)" }}>Paste the code or copied payload to bind this case.</span>
                      </div>
                    </PortalDropdownSection>
                    <PortalDropdownSection divided className="gap-2">
                      <PortalDropdownActionRow>
                        {renderActionButton({
                          label: browserExtensionPairingCopied ? "Copied" : "Copy payload",
                          onClick: () => {
                            void copyBrowserExtensionPairingPayload();
                          },
                          primary: true,
                        })}
                        {renderActionButton({
                          label: browserExtensionPairingBusy ? "Pairing..." : "New code",
                          onClick: () => {
                            void startBrowserExtensionPairing();
                          },
                          disabled: browserExtensionPairingBusy,
                        })}
                      </PortalDropdownActionRow>
                      <PortalDropdownMetaText>
                        {browserExtensionPairingFeedback ?? "One-time code ready."}
                      </PortalDropdownMetaText>
                    </PortalDropdownSection>
                  </>
                ) : browserExtensionPairingBusy || browserExtensionPortalStatusBusy ? (
                  <>
                    <PortalDropdownSection className="gap-1.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px] animate-pulse"
                          style={{ background: "var(--color-bfn-magic-soft)" }}
                        >
                          <PortalStatusDot tone="magic" className="h-[7px] w-[7px]" />
                        </div>
                        <div className="min-w-0">
                          <PortalDropdownTitle>Pairing in progress</PortalDropdownTitle>
                          <PortalDropdownSubtext>Extension recognized · binding case</PortalDropdownSubtext>
                        </div>
                      </div>
                    </PortalDropdownSection>
                    <PortalDropdownSection divided className="items-center gap-2 py-[14px] text-center">
                      <div className="text-[12.5px] font-medium" style={{ color: "var(--color-bfn-ink-2)", letterSpacing: 0 }}>
                        Connecting Chrome to this case
                      </div>
                      {pairingCodeDisplay ? (
                        <PortalDropdownMonoText size="inline" className="!leading-[1.3]">{pairingCodeDisplay} · verified</PortalDropdownMonoText>
                      ) : null}
                    </PortalDropdownSection>
                  </>
                ) : (
                  <>
                    <PortalDropdownSection className="gap-1.5">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px]"
                          style={{ background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-2)" }}
                        >
                          <Info className="h-[14px] w-[14px]" strokeWidth={1.6} />
                        </div>
                        <div className="min-w-0">
                          <PortalDropdownTitle>Pair Chrome extension</PortalDropdownTitle>
                          <PortalDropdownSubtext>Generate a code for the extension</PortalDropdownSubtext>
                        </div>
                      </div>
                    </PortalDropdownSection>
                    <PortalDropdownSection divided className="gap-2">
                      <PortalDropdownActionRow>
                        {renderActionButton({
                          label: "Start pairing",
                          onClick: () => {
                            void startBrowserExtensionPairing();
                          },
                          disabled: browserExtensionPairingBusy,
                          primary: true,
                        })}
                      </PortalDropdownActionRow>
                      {browserExtensionPairingFeedback ? (
                        <PortalDropdownMetaText>
                          {browserExtensionPairingFeedback}
                        </PortalDropdownMetaText>
                      ) : null}
                    </PortalDropdownSection>
                  </>
                )}
              </div>
            </PortalDropdownContent>
          </PortalDropdown>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2">
          {workspace.people.length > 1 ? (
            <PortalSelect
              value={documentsMemberScope}
              onValueChange={(nextValue) => {
                const normalizedValue = nextValue || DOCUMENTS_MEMBER_SCOPE_ALL;
                setDocumentsMemberScope(normalizedValue);
                if (normalizedValue !== DOCUMENTS_MEMBER_SCOPE_ALL) {
                  setCurrentFamilyMemberId(normalizedValue);
                }
              }}
            >
              <PortalSelectTrigger aria-label="Filter documents by family member" className="min-w-[220px]" label="Member">
                <PortalSelectValue placeholder="All members" />
              </PortalSelectTrigger>
              <PortalSelectContent align="start">
                <PortalSelectItem value={DOCUMENTS_MEMBER_SCOPE_ALL}>All members</PortalSelectItem>
                {workspace.people.map((person) => (
                  <PortalSelectItem key={person.id} value={person.id}>
                    {resolveWorkspacePersonLabel({
                      person,
                      matterClientName: workspace.matter.clientName,
                      portalClientName: snapshot.portalSummary.clientName,
                      portalOwnerName: snapshot.portalSummary.ownerName,
                    })}
                  </PortalSelectItem>
                ))}
              </PortalSelectContent>
            </PortalSelect>
          ) : null}
          <MatterFormGenerationTrigger
            forms={matterFormSummaries}
            loading={matterFormBusyKey === "load:forms"}
            setupError={matterFormSetupError}
            onOpen={() => void openMatterFormDrawer()}
            onOpenSetup={() => void openMatterFormSetup()}
            onSelectForm={(formTemplateVersionId) => void selectMatterForm(formTemplateVersionId)}
          />
        </div>
      </div>
    );
  }, [
    browserExtensionPairing,
    browserExtensionPairingCopied,
    browserExtensionPairingFeedback,
    browserExtensionPairingBusy,
    browserExtensionPairingPanelOpen,
    browserExtensionPortalStatus,
    browserExtensionPortalStatusBusy,
    copyBrowserExtensionPairingPayload,
    documentsMemberScope,
    handleBrowserExtensionPairingOpenChange,
    matterFormBusyKey,
    matterFormSetupError,
    matterFormSummaries,
    operatorPortalId,
    primeBrowserExtensionPairingPanel,
    refreshBrowserExtensionPortalStatus,
    showMatterDocumentTools,
    snapshot.portalSummary.clientName,
    snapshot.portalSummary.ownerName,
    startBrowserExtensionPairing,
    workspace.matter.clientName,
    workspace.people,
  ]);

  const documentsOverlay = useMemo(() => {
    const buildPdfDownloadHref = (entry: SmartIntakeMatterGeneratedArtifactSummary) => {
      if (!props.portalContext || !entry.pdfOutputId) {
        return entry.pdfSignedUrl ?? null;
      }

      return buildPortalApiPath({
        portalContext: props.portalContext,
        suffix: `operator-document-generation/${encodeURIComponent(entry.formTemplateVersionId)}/artifacts/${encodeURIComponent(entry.pdfOutputId)}`,
      });
    };

    return (
      <MatterFormGenerationDrawer
        open={matterFormDrawerOpen}
        forms={matterFormSummaries}
        selectedFormId={selectedMatterFormId}
        selectedDetail={selectedMatterFormDetail}
        feedback={matterFormFeedback}
        busyKey={matterFormBusyKey}
        connectToServerBusyOutputId={formGenerationConnectBusyOutputId}
        drafts={matterFormDrafts}
        setupError={matterFormSetupError}
        selectedPersonLabel={documentsMemberScopeLabel}
        browserExtensionPairing={browserExtensionPairing}
        browserExtensionPairingBusy={browserExtensionPairingBusy}
        allowInlineFormSelection={false}
        buildPdfDownloadHref={buildPdfDownloadHref}
        onClose={() => setMatterFormDrawerOpen(false)}
        onSelectForm={selectMatterForm}
        onSetDraftValue={setMatterFormDraftValue}
        onResetDraftValue={resetMatterFormDraftValue}
        onSubmitAction={submitMatterFormAction}
        onConnectToServer={operatorPortalId ? connectGeneratedDocumentToServer : null}
        onStartBrowserExtensionPairing={operatorPortalId ? startBrowserExtensionPairing : null}
        onRetry={() => void loadMatterFormSummaries()}
      />
    );
  }, [
    browserExtensionPairing,
    browserExtensionPairingBusy,
    formGenerationConnectBusyOutputId,
    matterFormBusyKey,
    matterFormDrawerOpen,
    matterFormDrafts,
    matterFormFeedback,
    matterFormSetupError,
    matterFormSummaries,
    documentsMemberScopeLabel,
    operatorPortalId,
    props.portalContext,
    props.onRefreshPortal,
    selectedMatterFormDetail,
    selectedMatterFormId,
  ]);

  const renderCard = (card: ImmigrationWorkspaceCard) => {
    const definition = getPortalWidgetDefinition(card.widgetType);
    if (!workspaceBehaviorContract) {
      return null;
    }

    return workspaceBehaviorContract.renderCard({
      card,
      definition,
      context: {
        snapshot,
        workspace: scopedWorkspace,
        documentsWidget,
        currentFamilyMemberId,
        setCurrentFamilyMemberId,
        subjectPerson,
        requestGroups,
        openCard: openCardSurface,
        formatDate,
        formatLabel,
      } satisfies ImmigrationWorkspaceCardRenderContext,
    });
  };

  const renderLayerBody = (target: ImmigrationWorkspaceDrillTarget) => {
    return workspaceBehaviorContract?.renderDrillTarget({
      target,
      context: {
        snapshot,
        workspace: scopedWorkspace,
        subjectPerson,
        activeRequest,
        activeRequestPrefillSummary,
        activeRequestQuestionnaireAnswers,
        pendingActionId,
        feedback,
        latestChanges: props.latestChanges,
        readOnly: props.readOnly,
        formatDate,
        formatLabel,
        openTarget,
        openMessages: () => void handleHeaderAction("messages"),
        openRequests: () => void handleHeaderAction("requests"),
        renderQuestionFields,
        buildQuestionInitialValue,
        submitQuestionnaire,
        uploadDocument,
        acknowledgeInfoRequest,
        setUploadFile: (requestId, file) => {
          setUploadState((current) => ({ ...current, [requestId]: file }));
        },
        selectedUploadFile: activeRequest ? uploadState[activeRequest.id] ?? null : null,
      },
    }) ?? null;
  };

  const renderActivePage = () => {
    if (!activePageCard || !workspaceBehaviorContract?.isPageRendererKey(activePageRendererKey)) {
      return null;
    }

    return workspaceBehaviorContract.renderPage({
      card: activePageCard,
      pageRendererKey: activePageRendererKey,
      context: {
        activePageCard,
        workspace: scopedWorkspace,
        documentsWidget,
        documentsWorkspaceBranding,
        documentsHeaderActions,
        documentsOverlay,
        controllerContext: props.controllerContext,
        workspaceSubjectLabel,
        closePage,
        bookingAppointment,
        bookingCard,
        bookingStartsAt,
        setBookingStartsAt,
        bookingLocationLabel,
        setBookingLocationLabel,
        bookingHostName,
        setBookingHostName,
        pendingActionId,
        submitBookingAction,
        formatDate,
        formatLabel,
      } satisfies ImmigrationWorkspacePageRenderContext,
    });
  };

  return (
    <div style={{ ...PORTAL_WORKSPACE_TOKENS, background: "var(--color-bfn-bg)", minHeight: "100vh" }}>
      <style jsx global>{`
        .iw-page {
          color: var(--color-bfn-ink);
          font-family: var(--font-bfn-sans);
          font-size: 13.5px;
          line-height: 1.55;
          letter-spacing: 0;
        }
        .iw-page * { box-sizing: border-box; }
        .iw-page button, .iw-page input, .iw-page textarea, .iw-page select { font-family: inherit; }
        .iw-page .page {
          max-width: 1100px;
          margin: 0 auto;
          padding: 28px 28px 80px;
        }
        .iw-page .hero {
          display: flex;
          align-items: flex-start;
          gap: 18px;
          margin-bottom: 28px;
        }
        .iw-page .av-lg {
          width: 64px;
          height: 64px;
          border-radius: 14px;
          background: #EFE6D9;
          color: #6B4F20;
          display: grid;
          place-items: center;
          font-size: 22px;
          font-weight: 550;
          flex-shrink: 0;
          letter-spacing: 0;
        }
        .iw-page .hero-name {
          font-size: 22px;
          font-weight: 500;
          letter-spacing: 0;
          margin: 0 0 3px;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .iw-page .verified {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          font-size: 11px;
          color: var(--color-bfn-ok);
          background: var(--color-bfn-ok-soft);
          padding: 2px 7px;
          border-radius: 999px;
          font-weight: 500;
        }
        .iw-page .hero-role { font-size: 14px; color: var(--color-bfn-ink-2); margin: 0 0 10px; }
        .iw-page .hero-meta {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
          font-size: 12.5px;
          color: var(--color-bfn-ink-3);
        }
        .iw-page .hero-meta .sep { color: var(--color-bfn-ink-4); }
        .iw-page .stage-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--color-bfn-warn);
          display: inline-block;
          margin-right: 5px;
        }
        .iw-page .stage-dot.live { background: var(--color-bfn-ok); }
        .iw-page .canvas {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 12px;
        }
        .iw-page .w {
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 10px;
          padding: 14px 16px;
          cursor: pointer;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          transition: border-color 0.12s, box-shadow 0.12s;
        }
        .iw-page .w:hover {
          border-color: var(--color-bfn-line-3);
          box-shadow: 0 1px 2px rgba(27,27,24,0.04), 0 4px 12px rgba(27,27,24,0.04);
        }
        .iw-page .w-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 10px;
        }
        .iw-page .w-head-l { display: flex; align-items: center; gap: 8px; min-width: 0; }
        .iw-page .w-icon {
          width: 18px;
          height: 18px;
          color: var(--color-bfn-ink-3);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .iw-page .w-icon svg { width: 13px; height: 13px; stroke-width: 1.6; }
        .iw-page .w-title {
          font-size: 11.5px;
          color: var(--color-bfn-ink-3);
          font-weight: 500;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .iw-page .w-drill {
          width: 22px;
          height: 22px;
          border-radius: 6px;
          background: transparent;
          border: none;
          color: var(--color-bfn-ink-4);
          display: grid;
          place-items: center;
        }
        .iw-page .w-drill svg { width: 12px; height: 12px; stroke-width: 1.6; }
        .iw-page .w-body { flex: 1; min-width: 0; }
        .iw-page .w.span-6 { grid-column: span 6; }
        .iw-page .w.span-4 { grid-column: span 4; }
        .iw-page .w.span-3 { grid-column: span 3; }
        .iw-page .w.span-2 { grid-column: span 2; }
        .iw-page .docs-widget-shell.span-6 { grid-column: span 6; }
        .iw-page .docs-widget-shell.span-4 { grid-column: span 4; }
        .iw-page .docs-widget-shell.span-3 { grid-column: span 3; }
        .iw-page .docs-widget-shell.span-2 { grid-column: span 2; }
        .iw-page .w-headline {
          font-size: 16px;
          font-weight: 500;
          letter-spacing: 0;
          margin: 0 0 4px;
        }
        .iw-page .w-summary { font-size: 13px; color: var(--color-bfn-ink-2); line-height: 1.55; margin: 0; }
        .iw-page .w-summary.muted { color: var(--color-bfn-ink-3); }
        .iw-page .w-tags { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 8px; }
        .iw-page .w-tag {
          font-size: 11.5px;
          padding: 2px 7px;
          background: var(--color-bfn-surface-alt);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 4px;
          color: var(--color-bfn-ink-2);
        }
        .iw-page .w-goals, .iw-page .w-docs, .iw-page .w-lanes { display: flex; flex-direction: column; gap: 0; }
        .iw-page .w-goal, .iw-page .w-doc, .iw-page .w-lane {
          padding: 8px 0;
          border-bottom: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .w-goal:last-child, .iw-page .w-doc:last-child, .iw-page .w-lane:last-child { border-bottom: none; }
        .iw-page .w-goal {
          display: grid;
          grid-template-columns: 16px 1fr auto;
          gap: 10px;
          align-items: center;
        }
        .iw-page .w-goal-num, .iw-page .w-goal-due { font-size: 11px; color: var(--color-bfn-ink-3); }
        .iw-page .w-goal-text { font-size: 12.5px; color: var(--color-bfn-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .iw-page .w-doc {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 12.5px;
        }
        .iw-page .w-doc-icon {
          width: 22px;
          height: 22px;
          border-radius: 5px;
          background: var(--color-bfn-surface-alt);
          color: var(--color-bfn-ink-3);
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        .iw-page .w-doc-icon svg { width: 11px; height: 11px; stroke-width: 1.6; }
        .iw-page .w-doc-name { flex: 1; min-width: 0; color: var(--color-bfn-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .iw-page .w-doc-status {
          font-size: 10.5px;
          padding: 1px 6px;
          border-radius: 4px;
          background: var(--color-bfn-ok-soft);
          color: var(--color-bfn-ok);
          font-weight: 500;
        }
        .iw-page .w-doc-status.pending {
          background: var(--color-bfn-warn-soft);
          color: var(--color-bfn-warn);
        }
        .iw-page .w-lane {
          display: grid;
          grid-template-columns: 18px 1fr auto;
          gap: 10px;
          align-items: center;
        }
        .iw-page .w-lane svg.lane-i { width: 13px; height: 13px; color: var(--color-bfn-ink-3); stroke-width: 1.6; }
        .iw-page .w-lane-name { font-size: 12.5px; color: var(--color-bfn-ink); }
        .iw-page .w-lane-arrow { color: var(--color-bfn-ink-4); font-size: 12px; }
        .iw-page .w-bio {
          font-size: 14.5px;
          line-height: 1.65;
          color: var(--color-bfn-ink-2);
          margin: 0;
          font-style: italic;
        }
        .iw-page .w-bio::before {
          content: '“';
          color: var(--color-bfn-ink-4);
          font-size: 28px;
          line-height: 0;
          vertical-align: -8px;
          margin-right: 4px;
          font-family: Georgia, serif;
          font-style: normal;
        }
        .iw-page .w-kv {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 6px 16px;
          font-size: 12.5px;
        }
        .iw-page .w-kv .k { color: var(--color-bfn-ink-3); }
        .iw-page .w-kv .v { color: var(--color-bfn-ink); text-align: right; font-variant-numeric: tabular-nums; }
        .iw-page .bk-mini-next { font-size: 12.5px; color: var(--color-bfn-ink-2); margin-bottom: 10px; }
        .iw-page .bk-mini-next b { color: var(--color-bfn-ink); font-weight: 500; }
        .iw-page .bk-slots { display: flex; flex-direction: column; gap: 4px; }
        .iw-page .bk-slot {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 6px 8px;
          background: var(--color-bfn-surface-alt);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 5px;
          font-size: 11.5px;
          color: var(--color-bfn-ink);
        }
        .iw-page .bk-slot-day { color: var(--color-bfn-ink-3); font-size: 11px; }
        .iw-page .bk-slot-time { font-variant-numeric: tabular-nums; font-weight: 500; }
        .iw-page .w-fam-tabs { display: flex; gap: 4px; margin-bottom: 10px; }
        .iw-page .w-fam-tab {
          flex: 1;
          padding: 5px 6px;
          background: var(--color-bfn-surface-alt);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 5px;
          cursor: pointer;
          text-align: center;
        }
        .iw-page .w-fam-tab.active {
          background: var(--color-bfn-surface);
          border-color: var(--color-bfn-ink);
        }
        .iw-page .w-fam-tab-name {
          font-size: 11px;
          color: var(--color-bfn-ink-2);
          font-weight: 500;
        }
        .iw-page .w-fam-tab-role {
          font-size: 9.5px;
          color: var(--color-bfn-ink-3);
          letter-spacing: 0.02em;
          text-transform: uppercase;
          margin-top: 1px;
        }
        .iw-page .w-fam-progress {
          margin-top: 10px;
          padding-top: 10px;
          border-top: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .w-fam-prog-meta {
          display: flex;
          justify-content: space-between;
          font-size: 11px;
          color: var(--color-bfn-ink-3);
        }
        .iw-page .w-fam-prog-meta b { color: var(--color-bfn-ink); font-weight: 500; }
        .iw-page .w-fam-prog-bar {
          height: 3px;
          background: var(--color-bfn-surface-alt);
          border-radius: 999px;
          overflow: hidden;
          margin: 6px 0 4px;
        }
        .iw-page .w-fam-prog-bar > i {
          display: block;
          height: 100%;
          background: var(--color-bfn-ok);
          border-radius: 999px;
        }
        .iw-page .stack-scrim {
          position: fixed;
          inset: 0;
          background: rgba(20,20,18,0.32);
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s;
          z-index: 20;
          backdrop-filter: blur(2px);
        }
        .iw-page .stack-scrim.show { opacity: 1; pointer-events: auto; }
        .iw-page .layer {
          position: fixed;
          top: 0;
          right: 0;
          bottom: 0;
          width: min(640px, 92vw);
          background: var(--color-bfn-bg);
          border-left: 0.5px solid var(--color-bfn-line-2);
          transform: translateX(100%);
          transition: transform 0.3s cubic-bezier(0.2, 0.8, 0.2, 1);
          z-index: 30;
          display: flex;
          flex-direction: column;
          box-shadow: -16px 0 40px rgba(0,0,0,0.06);
        }
        .iw-page .layer.show { transform: translateX(0); }
        .iw-page .layer.pushed { transform: translateX(-32px); }
        .iw-page .layer.l1 { z-index: 31; width: min(960px, 96vw); }
        .iw-page .layer.l2 { z-index: 32; right: -16px; padding-right: 16px; }
        .iw-page .layer.l3 { z-index: 33; right: -32px; padding-right: 32px; }
        .iw-page .l-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 18px;
          border-bottom: 0.5px solid var(--color-bfn-line);
          background: var(--color-bfn-bg);
        }
        .iw-page .l-crumbs {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12.5px;
          color: var(--color-bfn-ink-3);
          min-width: 0;
        }
        .iw-page .l-crumb {
          background: transparent;
          border: none;
          padding: 2px 6px;
          border-radius: 4px;
          color: var(--color-bfn-ink-3);
          font-size: 12.5px;
          white-space: nowrap;
        }
        .iw-page .l-crumb.here { color: var(--color-bfn-ink); font-weight: 500; }
        .iw-page .l-back {
          width: 26px;
          height: 26px;
          border: none;
          background: transparent;
          border-radius: 6px;
          color: var(--color-bfn-ink-3);
          display: grid;
          place-items: center;
        }
        .iw-page .l-body {
          flex: 1;
          overflow: auto;
          padding: 32px 40px 80px;
        }
        .iw-page .layer.l2 .l-body, .iw-page .layer.l3 .l-body { padding: 22px 24px; }
        .iw-page .l-title {
          font-size: 20px;
          font-weight: 500;
          letter-spacing: 0;
          margin: 0 0 4px;
        }
        .iw-page .l-sub { font-size: 13px; color: var(--color-bfn-ink-3); margin: 0 0 22px; line-height: 1.55; }
        .iw-page .l-list {
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 8px;
          overflow: hidden;
        }
        .iw-page .l-row {
          display: grid;
          grid-template-columns: auto 1fr auto;
          gap: 12px;
          padding: 12px 14px;
          border-bottom: 0.5px solid var(--color-bfn-line);
          align-items: center;
          cursor: pointer;
          width: 100%;
          text-align: left;
          background: transparent;
          border-left: none;
          border-right: none;
          border-top: none;
        }
        .iw-page .l-row:last-child { border-bottom: none; }
        .iw-page .l-row-num {
          width: 22px;
          height: 22px;
          border-radius: 50%;
          background: var(--color-bfn-surface-alt);
          border: 0.5px solid var(--color-bfn-line);
          color: var(--color-bfn-ink-3);
          display: grid;
          place-items: center;
          font-size: 11px;
          flex-shrink: 0;
        }
        .iw-page .l-row-name { font-size: 13px; color: var(--color-bfn-ink); font-weight: 500; display: block; }
        .iw-page .l-row-sub { font-size: 11.5px; color: var(--color-bfn-ink-3); margin-top: 2px; display: block; }
        .iw-page .l-row-arrow { color: var(--color-bfn-ink-4); font-size: 14px; }
        .iw-page .case-hero {
          display: grid;
          grid-template-columns: 56px 1fr auto;
          gap: 18px;
          align-items: flex-start;
          margin-bottom: 24px;
        }
        .iw-page .case-logo {
          width: 56px;
          height: 56px;
          border-radius: 12px;
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line-2);
          display: grid;
          place-items: center;
          font-size: 16px;
          font-weight: 550;
          color: #294166;
        }
        .iw-page .case-tag {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 11px;
          color: var(--color-bfn-ink-3);
          font-weight: 500;
          letter-spacing: 0.04em;
          text-transform: uppercase;
          margin-bottom: 6px;
        }
        .iw-page .case-name {
          font-size: 22px;
          font-weight: 500;
          letter-spacing: 0;
          margin: 0 0 4px;
          display: flex;
          align-items: center;
          gap: 10px;
          flex-wrap: wrap;
        }
        .iw-page .case-byline {
          font-size: 13px;
          color: var(--color-bfn-ink-3);
          margin: 0;
          line-height: 1.55;
        }
        .iw-page .stage-chip {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          padding: 2px 8px;
          background: var(--color-bfn-warn-soft);
          border: 0.5px solid rgba(176,115,0,0.18);
          border-radius: 999px;
          font-size: 11px;
          font-weight: 500;
          color: #6E4900;
        }
        .iw-page .case-hero-actions { display: flex; gap: 6px; flex-shrink: 0; }
        .iw-page .case-callout {
          background: var(--color-bfn-warn-soft);
          border: 0.5px solid rgba(176,115,0,0.20);
          border-radius: 8px;
          padding: 14px 16px;
          margin-bottom: 36px;
          display: flex;
          gap: 12px;
          align-items: flex-start;
        }
        .iw-page .case-callout-text { font-size: 13px; line-height: 1.55; color: var(--color-bfn-ink); }
        .iw-page .case-callout-text b { color: #6E4900; font-weight: 500; display: block; font-size: 11px; letter-spacing: 0.04em; text-transform: uppercase; margin-bottom: 4px; }
        .iw-page .countdown { color: #6E4900; font-weight: 500; }
        .iw-page .case-sec { margin-bottom: 32px; }
        .iw-page .case-sec-h {
          display: flex;
          align-items: baseline;
          justify-content: space-between;
          margin: 0 0 12px;
          padding-bottom: 8px;
          border-bottom: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .case-sec-h h2 { font-size: 14px; font-weight: 500; margin: 0; color: var(--color-bfn-ink); }
        .iw-page .case-kv-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px 32px;
        }
        .iw-page .case-kv { display: flex; flex-direction: column; gap: 2px; padding: 4px 0; }
        .iw-page .case-kv .k { font-size: 11.5px; color: var(--color-bfn-ink-3); }
        .iw-page .case-kv .v { font-size: 13.5px; color: var(--color-bfn-ink); }
        .iw-page .update {
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 8px;
          padding: 12px 14px;
        }
        .iw-page .update-body { font-size: 13px; color: var(--color-bfn-ink-2); line-height: 1.55; }
        .iw-page .case-log { display: flex; flex-direction: column; gap: 0; }
        .iw-page .case-log-row {
          display: grid;
          grid-template-columns: 80px 1fr;
          gap: 16px;
          padding: 10px 0;
          border-bottom: 0.5px solid var(--color-bfn-line);
          align-items: flex-start;
          font-size: 13px;
        }
        .iw-page .case-log-date { font-size: 12px; color: var(--color-bfn-ink-3); }
        .iw-page .case-log-text { color: var(--color-bfn-ink); }
        .iw-page .iq-card {
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 8px;
          padding: 14px 16px;
        }
        .iw-page .iq-head { margin-bottom: 12px; }
        .iw-page .iq-title { font-size: 14px; font-weight: 500; color: var(--color-bfn-ink); }
        .iw-page .iq-sub { font-size: 12px; color: var(--color-bfn-ink-3); margin-top: 4px; line-height: 1.55; }
        .iw-page .iq-summary-strip {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          margin-top: 10px;
          font-size: 12px;
          color: var(--color-bfn-ink-3);
        }
        .iw-page .iq-summary-strip span {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 4px 8px;
          border-radius: 999px;
          background: var(--color-bfn-surface-alt);
          border: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .dlp-upload-panel {
          display: grid;
          gap: 16px;
          padding: 4px 0 2px;
        }
        .iw-page .dlp-upload-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 18px;
        }
        .iw-page .dlp-eyebrow {
          font-size: 11px;
          font-weight: 600;
          color: var(--color-bfn-ink-3);
          text-transform: uppercase;
          letter-spacing: 0;
          margin-bottom: 5px;
        }
        .iw-page .dlp-title {
          font-size: 20px;
          line-height: 1.2;
          color: var(--color-bfn-ink);
          font-weight: 560;
        }
        .iw-page .dlp-sub {
          margin-top: 8px;
          max-width: 620px;
          color: var(--color-bfn-ink-3);
          font-size: 13px;
          line-height: 1.55;
        }
        .iw-page .dlp-status {
          flex: 0 0 auto;
          border-radius: 999px;
          background: var(--color-bfn-ok-soft);
          color: var(--color-bfn-ok);
          border: 0.5px solid color-mix(in srgb, var(--color-bfn-ok) 22%, transparent);
          padding: 5px 9px;
          font-size: 11.5px;
          font-weight: 600;
          white-space: nowrap;
        }
        .iw-page .dlp-meta-row {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          color: var(--color-bfn-ink-3);
          font-size: 12px;
        }
        .iw-page .dlp-meta-row span {
          border: 0.5px solid var(--color-bfn-line);
          background: var(--color-bfn-surface);
          border-radius: 999px;
          padding: 4px 8px;
        }
        .iw-page .dlp-drop-zone {
          display: grid;
          grid-template-columns: 40px minmax(0, 1fr);
          align-items: center;
          gap: 14px;
          min-height: 104px;
          border-radius: 8px;
          border: 1px dashed var(--color-bfn-line-3);
          background: var(--color-bfn-surface);
          color: var(--color-bfn-ink);
          padding: 18px;
          cursor: pointer;
          transition: border-color 0.14s, background 0.14s, box-shadow 0.14s;
        }
        .iw-page .dlp-drop-zone:hover,
        .iw-page .dlp-drop-zone.has-file {
          border-color: var(--color-bfn-ink);
          background: #fff;
          box-shadow: 0 1px 2px rgba(27,27,24,0.04);
        }
        .iw-page .dlp-file-input {
          position: absolute;
          width: 1px;
          height: 1px;
          opacity: 0;
          pointer-events: none;
        }
        .iw-page .dlp-drop-icon {
          display: grid;
          place-items: center;
          width: 40px;
          height: 40px;
          border-radius: 8px;
          background: var(--color-bfn-surface-alt);
          color: var(--color-bfn-ink-2);
          border: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .dlp-drop-copy {
          display: grid;
          gap: 3px;
          min-width: 0;
        }
        .iw-page .dlp-drop-copy b {
          color: var(--color-bfn-ink);
          font-size: 15px;
          font-weight: 560;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .iw-page .dlp-drop-copy span {
          color: var(--color-bfn-ink-3);
          font-size: 12.5px;
        }
        .iw-page .dlp-flow-row {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          border: 0.5px solid var(--color-bfn-line);
          border-radius: 8px;
          overflow: hidden;
          color: var(--color-bfn-ink-3);
          background: var(--color-bfn-surface);
          font-size: 11.5px;
          font-weight: 560;
        }
        .iw-page .dlp-flow-row span {
          min-height: 32px;
          display: grid;
          place-items: center;
          border-right: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .dlp-flow-row span:last-child { border-right: none; }
        .iw-page .iq-batch-list {
          display: grid;
          gap: 10px;
          margin-bottom: 18px;
        }
        .iw-page .iq-batch-card {
          display: grid;
          gap: 10px;
          margin-bottom: 8px;
          padding: 14px 0;
          border-radius: 0;
          border: 0;
          border-top: 0.5px solid var(--color-bfn-line);
          border-bottom: 0.5px solid var(--color-bfn-line);
          background: transparent;
        }
        .iw-page .iq-batch-fields {
          display: grid;
          gap: 8px;
        }
        .iw-page .iq-batch-field {
          display: grid;
          grid-template-columns: minmax(0, 0.95fr) minmax(0, 1.05fr);
          gap: 12px;
          align-items: baseline;
          padding: 8px 0;
          border-bottom: 0.5px solid var(--color-bfn-line);
        }
        .iw-page .iq-batch-field:last-child { border-bottom: none; }
        .iw-page .iq-batch-field-label {
          font-size: 12.5px;
          font-weight: 500;
          color: var(--color-bfn-ink-3);
          text-transform: none;
          letter-spacing: 0;
        }
        .iw-page .iq-batch-field-value {
          font-size: 13.5px;
          color: var(--color-bfn-ink);
          line-height: 1.5;
        }
        .iw-page .iq-state-card {
          display: grid;
          gap: 10px;
          margin-bottom: 12px;
          padding: 12px;
          border-radius: 10px;
          border: 0.5px solid var(--color-bfn-line);
          background: var(--color-bfn-surface-alt);
        }
        .iw-page .iq-state-card-suggested {
          background: color-mix(in srgb, var(--color-bfn-surface-alt) 78%, #f1e8c8 22%);
          border-color: color-mix(in srgb, var(--color-bfn-line) 72%, #cba24a 28%);
        }
        .iw-page .iq-state-card-conflict {
          background: linear-gradient(180deg, color-mix(in srgb, var(--color-bfn-surface-alt) 74%, #f4ddd3 26%), color-mix(in srgb, var(--color-bfn-surface) 86%, #fff5f0 14%));
          border-color: color-mix(in srgb, var(--color-bfn-line) 68%, #c26b50 32%);
        }
        .iw-page .iq-state-card-confirmed {
          background: color-mix(in srgb, var(--color-bfn-surface-alt) 82%, #dfe8d5 18%);
        }
        .iw-page .iq-state-head {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
        }
        .iw-page .iq-state-title {
          font-size: 13px;
          font-weight: 500;
          color: var(--color-bfn-ink);
        }
        .iw-page .iq-state-meta {
          margin-top: 4px;
          font-size: 12px;
          color: var(--color-bfn-ink-3);
        }
        .iw-page .iq-state-pill {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 24px;
          padding: 0 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.01em;
          white-space: nowrap;
        }
        .iw-page .iq-state-pill-confirmed {
          background: #e1ead8;
          color: #305336;
        }
        .iw-page .iq-state-pill-suggested {
          background: #f8ecd1;
          color: #825617;
        }
        .iw-page .iq-state-value {
          font-size: 14px;
          color: var(--color-bfn-ink);
          line-height: 1.5;
        }
        .iw-page .iq-state-warning {
          font-size: 12px;
          color: #8d4e38;
          line-height: 1.5;
        }
        .iw-page .iq-state-actions {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }
        .iw-page .iq-conflict-options {
          display: grid;
          gap: 10px;
        }
        .iw-page .iq-conflict-option {
          width: 100%;
          display: grid;
          gap: 4px;
          text-align: left;
          padding: 12px 13px;
          border-radius: 10px;
          background: rgba(255,255,255,0.78);
          border: 0.5px solid color-mix(in srgb, var(--color-bfn-line) 78%, #c98d77 22%);
          color: var(--color-bfn-ink);
        }
        .iw-page .iq-conflict-option:hover {
          border-color: color-mix(in srgb, var(--color-bfn-line-3) 52%, #b05f45 48%);
          box-shadow: 0 4px 14px rgba(99, 54, 38, 0.08);
        }
        .iw-page .iq-conflict-option-value {
          font-size: 14px;
          font-weight: 500;
          color: var(--color-bfn-ink);
        }
        .iw-page .iq-conflict-option-meta {
          font-size: 12px;
          line-height: 1.5;
          color: var(--color-bfn-ink-3);
        }
        .iw-page .iq-field { display: grid; gap: 6px; margin-bottom: 12px; }
        .iw-page .iq-field span { font-size: 12.5px; color: var(--color-bfn-ink-2); }
        .iw-page .iq-field input, .iw-page .iq-field select, .iw-page .iq-field textarea {
          width: 100%;
          border-radius: 8px;
          border: 1px solid var(--color-bfn-line);
          background: var(--color-bfn-surface-alt);
          color: var(--color-bfn-ink);
          padding: 11px 12px;
          font-size: 13px;
        }
        .iw-page .iq-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 4px; }
        .iw-page .btn {
          height: 30px;
          padding: 0 12px;
          font-size: 13px;
          font-weight: 450;
          color: var(--color-bfn-ink-2);
          background: var(--color-bfn-surface);
          border: 0.5px solid var(--color-bfn-line-2);
          border-radius: 6px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          box-shadow: 0 1px 0 rgba(27,27,24,0.02);
          cursor: pointer;
        }
        .iw-page .btn-primary {
          background: var(--color-bfn-ink);
          border-color: var(--color-bfn-ink);
          color: #fff;
        }
        @media (max-width: 960px) {
          .iw-page .canvas { grid-template-columns: repeat(2, 1fr); }
          .iw-page .w.span-6, .iw-page .w.span-4, .iw-page .w.span-3, .iw-page .w.span-2 { grid-column: span 2; }
          .iw-page .docs-widget-shell.span-6, .iw-page .docs-widget-shell.span-4, .iw-page .docs-widget-shell.span-3, .iw-page .docs-widget-shell.span-2 { grid-column: span 2; }
          .iw-page .case-hero { grid-template-columns: 56px 1fr; }
          .iw-page .case-hero-actions { grid-column: span 2; }
        }
        @media (max-width: 720px) {
          .iw-page .page { padding: 20px 16px 56px; }
          .iw-page .hero { gap: 14px; }
          .iw-page .case-kv-grid { grid-template-columns: 1fr; }
          .iw-page .l-body { padding: 20px 18px 40px; }
        }
      `}</style>

      <div className="iw-page">
        {props.controllerContext ? (
          <PortalLiveAssistantDrawer
            founderName={subjectPerson?.displayName ?? workspace.matter.clientName ?? workspace.matter.displayName}
            startupName={workspace.matter.displayName}
            assistantTenantLabel={snapshot.template.productConfig?.brandName
              ?? snapshot.portalSummary.portalName
              ?? "Portal"}
            controllerContext={props.controllerContext}
            showClosedShortcut={false}
            open={assistantOpen}
            onOpenChange={setAssistantOpen}
            onAssistantAction={handleAssistantAction}
          />
        ) : null}

        <PortalWorkspaceHeader
          backLabel="Back"
          onBack={activePageRendererKey ? closePage : null}
          tenantLabel={snapshot.template.productConfig?.brandName
            ?? snapshot.portalSummary.portalName
            ?? "Portal"}
          tenantContextLabel={workspace.matter.matterType ? "Immigration workspace" : "Portal workspace"}
          subjectLabel={subjectPerson?.displayName ?? workspace.matter.clientName ?? workspace.matter.displayName}
          actions={structure?.header.actions ?? ["assistant", "share", "messages", "requests"]}
          requestCount={openRequests.length}
          onAction={handleHeaderAction}
          trailingSupplement={headerFamilySwitcher}
        />

        {activePageRendererKey ? (
          renderActivePage()
        ) : (
          <>
            <div className="page">
              <div className="hero">
                <div className="av-lg">{initialsFromName(subjectPerson?.displayName ?? workspace.matter.displayName)}</div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <h1 className="hero-name">
                    {workspaceSubjectLabel}
                    <span className="verified">
                      <ShieldCheck size={10} strokeWidth={2.2} />
                      {formatLabel(workspace.matter.verificationStatus) ?? "Verified"}
                    </span>
                  </h1>
                  <p className="hero-role">{[workspace.matter.pathway, workspace.matter.stream].filter(Boolean).join(" · ") || "Immigration workspace"}</p>
                  <div className="hero-meta">
                    <span>{subjectPerson?.residenceCountry ?? workspace.matter.clientName ?? "Client"}</span>
                    <span className="sep">·</span>
                    <span><span className="stage-dot" />{workspace.stageSummary.activeLabel}</span>
                    <span className="sep">·</span>
                    <span>File {workspace.matter.fileNumber ?? "Pending"}</span>
                    {latestActivity ? (
                      <>
                        <span className="sep">·</span>
                        <span style={{ color: "var(--color-bfn-ok)" }}><span className="stage-dot live" />Active {formatDate(latestActivity.createdAt, "dateTime") ?? "recently"}</span>
                      </>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="canvas">
                {dashboardCards.map((card) => (
                  <Fragment key={card.id}>
                    {renderCard(card)}
                  </Fragment>
                ))}
              </div>
            </div>

            <div className={`stack-scrim${drillTrail.length > 0 ? " show" : ""}`} onClick={closeStack} />

            {[drillTrail[0], drillTrail[1], drillTrail[2]].map((target, index) => {
              if (!target) {
                return null;
              }

              const layer = (index + 1) as 1 | 2 | 3;
              const show = drillTrail.length >= layer;
              const pushed = drillTrail.length > layer;

              return (
                <aside
                  key={target.id}
                  className={`layer l${layer}${show ? " show" : ""}${pushed ? " pushed" : ""}`}
                >
                  <div className="l-head">
                    <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                      <button className="l-back" type="button" onClick={() => stepBack(layer)}>
                        {layer === 1 ? <X size={13} strokeWidth={1.8} /> : <ChevronLeft size={13} strokeWidth={1.8} />}
                      </button>
                      <div className="l-crumbs">
                        <button className="l-crumb" type="button" onClick={() => closeStack()}>Client</button>
                        <span className="sep">/</span>
                        <button className="l-crumb here" type="button">{target.title}</button>
                      </div>
                    </div>
                  </div>
                  <div className="l-body">
                    {renderLayerBody(target)}
                  </div>
                </aside>
              );
            })}
          </>
        )}
      </div>
    </div>
  );
}
