"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  mergeFounderProfileDraft,
  type FounderEditableWidgetId,
  type FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";
import type {
  FounderContextDraftEnvelope,
  FounderContextDraftPreview,
} from "@/lib/accelerator/founder-context-draft";
import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import { normalizeAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";
import {
  areDiscordAgentConfigsEqual,
  buildDiscordAgentEditorStorageKey,
  readDiscordAgentEditorStateFromStorage,
  resolveDiscordAgentEditorState,
  type DiscordAgentEditorPersistenceScope,
  writeDiscordAgentEditorStateToStorage,
} from "./discord-agent/state";
import { setBfnUploadProgress } from "@/components/accelerator/loading";
import { buildTenantPortalApiPath } from "@/lib/accelerator/portal-routes";
import { createClient as createSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  NetworkingExperimentKey,
  NetworkingFeatureFlag,
  TenantRolloutState,
} from "@/lib/accelerator/rollout-experiments";
import type {
  FounderQuestionnaireDraft,
  FounderQuestionnaireSubmissionLogEntry,
  FounderQuestionnaireResponse,
  PortfolioChangeTimelineItem,
  PortfolioContextSubmission,
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
  PortfolioEnrichmentProposal,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio";
import type { FounderDocumentClassification } from "@/lib/accelerator/founder-document-classification";
import type { FounderSystemConnectionSummary } from "@/lib/accelerator/system-connection";

type FounderPortalEditingSession = {
  available: boolean;
  canEdit: boolean;
  reason: string | null;
  founderClaimed: boolean;
  savedToAccount: boolean;
  emailMatchesFounder: boolean;
  founderEmail: string | null;
  currentUserEmail: string | null;
  profile: FounderProfileDraft | null;
  discordAgentConfig: AcceleratorDiscordAgentConfig;
  activeProposal: PortfolioEnrichmentProposal | null;
  activeContextSubmission: PortfolioContextSubmission | null;
  requestInbox: readonly PortfolioFounderRequest[];
  questionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  changeTimeline: readonly PortfolioChangeTimelineItem[];
  connection: FounderSystemConnectionSummary | null;
  rollout: {
    tenantRolloutState: TenantRolloutState;
    featureFlags: Record<NetworkingFeatureFlag, boolean>;
    experimentAssignments: Partial<Record<NetworkingExperimentKey, string>>;
  };
};

type FounderPortalRuntimeFamily = "accelerator" | "immigration";

function resolveFounderPortalApiSuffix(args: {
  runtimeFamily?: FounderPortalRuntimeFamily | null;
  suffix: string;
}) {
  if (args.runtimeFamily !== "immigration") {
    return args.suffix;
  }

  switch (args.suffix) {
    case "founder-profile":
      return "profile";
    case "founder-profile/ai-note":
    case "founder-profile/context-submissions":
      return "profile/enrichment";
    case "founder-profile/document-access":
      return "profile/document-access";
    case "founder-profile/document-delete":
      return "profile/document-delete";
    case "founder-profile/document-process":
      return "profile/document-process";
    case "founder-profile/document-upload":
      return "profile/document-upload";
    case "founder-profile/proposals":
      return "profile/reviews";
    case "founder-profile/questionnaire":
      return "profile/questionnaire";
    default:
      return args.suffix;
  }
}

type FounderUploadedContextDocument = {
  fileRef: string;
  fileName: string;
  thumbnailUrl: string | null;
  storagePath: string | null;
  thumbnailStoragePath: string | null;
  contentType: string | null;
  documentClassification: FounderDocumentClassification | null;
  documentClassificationLabel: string | null;
  savedBucket: "deck" | "documents";
  savedToDocuments: boolean;
};

type FounderUploadProgress = {
  fileName: string;
  loaded: number;
  percent: number;
  total: number;
};

export type FounderDocumentUploadRequestContext = {
  requestId?: string | null;
  requestTitle?: string | null;
  questionnaireId?: string | null;
  blockId?: string | null;
  blockLabel?: string | null;
  blockHelpText?: string | null;
};

type DiscordAgentConfigUpdater =
  | AcceleratorDiscordAgentConfig
  | ((current: AcceleratorDiscordAgentConfig) => AcceleratorDiscordAgentConfig);

function setOptionalFormValue(body: FormData, key: string, value: string | null | undefined) {
  if (typeof value !== "string") return;
  const normalized = value.trim();
  if (normalized.length > 0) {
    body.set(key, normalized);
  }
}

function formatFounderDocumentUploadMessage(label: string | null | undefined) {
  return label ? `${label} uploaded to the portal.` : "Document uploaded to the portal.";
}

function scheduleFounderDocumentRefresh(onRefreshPortal?: (() => Promise<boolean | void>) | null) {
  void onRefreshPortal?.();
  if (typeof window === "undefined" || !onRefreshPortal) {
    return;
  }

  for (const delayMs of [2000, 8000] as const) {
    window.setTimeout(() => {
      void onRefreshPortal();
    }, delayMs);
  }
}

type FounderPortalEditingContextValue = {
  loading: boolean;
  available: boolean;
  canEdit: boolean;
  reason: string | null;
  profile: FounderProfileDraft | null;
  latestChanges: string[];
  activeWidgetId: FounderEditableWidgetId | null;
  savingWidgetId: FounderEditableWidgetId | null;
  aiPending: boolean;
  uploadProgress: FounderUploadProgress | null;
  statusMessage: string | null;
  pendingContextSubmission: PortfolioContextSubmission | null;
  pendingProposal: PortfolioEnrichmentProposal | null;
  discordAgentConfig: AcceleratorDiscordAgentConfig;
  draftDiscordAgentConfig: AcceleratorDiscordAgentConfig;
  publishedDiscordAgentConfig: AcceleratorDiscordAgentConfig;
  discordAgentConfigDirty: boolean;
  discordAgentSavePending: boolean;
  discordAgentPublishPending: boolean;
  discordLinkPending: boolean;
  discordAgentPersistenceScope: DiscordAgentEditorPersistenceScope;
  discordAgentLastSavedAt: string | null;
  discordAgentLastPublishedAt: string | null;
  requestInbox: readonly PortfolioFounderRequest[];
  questionnaireSubmissionLog: readonly FounderQuestionnaireSubmissionLogEntry[];
  changeTimeline: readonly PortfolioChangeTimelineItem[];
  connection: FounderSystemConnectionSummary | null;
  tenantRolloutState: TenantRolloutState | null;
  publishStatusMessage: (message: string | null) => void;
  isFeatureEnabled: (feature: NetworkingFeatureFlag) => boolean;
  getExperimentVariant: (key: NetworkingExperimentKey) => string | null;
  openWidgetEditor: (widgetId: FounderEditableWidgetId) => void;
  closeWidgetEditor: () => void;
  isEditingWidget: (widgetId: FounderEditableWidgetId) => boolean;
  saveWidget: (args: {
    widgetId: FounderEditableWidgetId;
    updates: Partial<FounderProfileDraft>;
    successMessage?: string;
  }) => Promise<void>;
  previewContextNote: (args: {
    kind: Extract<PortfolioContextSubmissionKind, "text" | "context">;
    text: string;
    metadata?: Record<string, unknown>;
    widgetId?: FounderEditableWidgetId | null;
  }) => Promise<FounderContextDraftPreview | null>;
  finalizeContextNote: (args: {
    kind: Extract<PortfolioContextSubmissionKind, "text" | "context">;
    draftEnvelope: FounderContextDraftEnvelope;
    visibilityScope: PortfolioContextVisibilityScope;
    successMessage?: string;
  }) => Promise<PortfolioEnrichmentProposal | null>;
  applyAiNote: (args: {
    note: string;
    widgetId?: FounderEditableWidgetId | null;
    successMessage?: string;
  }) => Promise<PortfolioEnrichmentProposal | null>;
  submitContext: (args: {
    kind: PortfolioContextSubmissionKind;
    text?: string | null;
    fileRef?: string | null;
    metadata?: Record<string, unknown>;
    visibilityScope?: PortfolioContextVisibilityScope;
    widgetId?: FounderEditableWidgetId | null;
    successMessage?: string;
  }) => Promise<PortfolioEnrichmentProposal | null>;
  submitQuestionnaire: (args: {
    requestId: string;
    answers: Record<string, unknown>;
    successMessage?: string;
  }) => Promise<FounderQuestionnaireResponse | null>;
  markRequestOpened: (args: {
    requestId: string;
  }) => Promise<void>;
  saveQuestionnaireDraft: (args: {
    requestId: string;
    answers: Record<string, unknown>;
  }) => Promise<FounderQuestionnaireDraft | null>;
  uploadContextDocument: (args: {
    file: File;
    onProgress?: (progress: {
      loaded: number;
      percent: number;
      total: number;
    }) => void;
    refreshPortal?: boolean;
    requestContext?: FounderDocumentUploadRequestContext | null;
    saveToDocuments?: boolean;
  }) => Promise<FounderUploadedContextDocument | null>;
  processSavedDocuments: (args?: {
    successMessage?: string;
  }) => Promise<{
    processed: number;
    succeeded: number;
    failed: number;
    skipped: number;
  } | null>;
  deleteSavedDocument: (args: {
    fileRef: string;
    label?: string | null;
    refreshPortal?: boolean;
    successMessage?: string;
  }) => Promise<{
    deleted: boolean;
    fileRef: string;
    label: string | null;
  } | null>;
  linkDiscordAccount: () => void;
  unlinkDiscordAccount: () => Promise<void>;
  updateDiscordAgentConfigDraft: (updater: DiscordAgentConfigUpdater) => void;
  saveDiscordAgentConfigDraft: () => Promise<void>;
  publishDiscordAgentConfig: () => Promise<void>;
  resetDiscordAgentConfigDraft: () => void;
  reviewProposal: (args: {
    proposalId: string;
    action: "save_edit" | "confirm" | "reject" | "revert";
    selectedWidgetIds?: FounderEditableWidgetId[];
    changes?: Array<{
      draftKey: string;
      canonicalPath: string;
      proposedValue: string | null;
    }>;
    successMessage?: string;
  }) => Promise<PortfolioEnrichmentProposal | null>;
  clearPendingProposal: () => void;
};

const FounderPortalEditingContext = createContext<FounderPortalEditingContextValue | null>(null);

function buildDefaultRolloutState() {
  return {
    tenantRolloutState: "enabled" as const,
    featureFlags: {
      founder_context_agent: true,
      founder_ai_search: true,
      founder_intro_recommendations: true,
      mentor_matching: false,
      operator_recommendation_panel: false,
      proposal_review_v2: true,
      network_health_dashboard: false,
    } satisfies Record<NetworkingFeatureFlag, boolean>,
    experimentAssignments: {},
  };
}

function buildDefaultConnectionState() {
  return null as FounderSystemConnectionSummary | null;
}

function getBrowserStorage() {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function buildSessionUrl(args: {
  slug: string;
  token?: string | null;
  invite?: string | null;
  runtimeFamily?: FounderPortalRuntimeFamily | null;
}) {
  return buildTenantPortalApiPath({
    slug: args.slug,
    token: args.token,
    invite: args.invite,
    runtimeFamily: args.runtimeFamily,
    suffix: resolveFounderPortalApiSuffix({
      runtimeFamily: args.runtimeFamily,
      suffix: "founder-profile",
    }),
  });
}

function updateRequestInboxDraft(args: {
  requestInbox: readonly PortfolioFounderRequest[];
  requestId: string;
  draft: FounderQuestionnaireDraft | null;
  response?: FounderQuestionnaireResponse | null;
}) {
  return args.requestInbox.map((request) => (
    request.id === args.requestId
      ? {
          ...request,
          latestQuestionnaireDraft: args.draft,
          ...(args.response !== undefined ? {
            latestQuestionnaireResponse: args.response,
          } : {}),
        }
      : request
  ));
}

export function FounderPortalEditingProvider({
  slug,
  token,
  invite,
  runtimeFamily,
  latestChanges,
  onRefreshPortal,
  demoSession,
  children,
}: {
  slug?: string | null;
  token?: string | null;
  invite?: string | null;
  runtimeFamily?: FounderPortalRuntimeFamily | null;
  latestChanges: string[];
  onRefreshPortal?: (() => Promise<boolean | void>) | null;
  demoSession?: {
    profile: FounderProfileDraft;
    discordAgentConfig?: AcceleratorDiscordAgentConfig | null;
    statusMessage?: string | null;
    saveWidget: (args: {
      widgetId: FounderEditableWidgetId;
      updates: Partial<FounderProfileDraft>;
      successMessage?: string;
    }) => Promise<FounderProfileDraft | null | void>;
  } | null;
  children?: ReactNode;
}) {
  const [loading, setLoading] = useState(Boolean(slug) && !demoSession);
  const [browserAuthHydrated, setBrowserAuthHydrated] = useState(() => !slug || Boolean(demoSession));
  const [session, setSession] = useState<FounderPortalEditingSession | null>(null);
  const [activeWidgetId, setActiveWidgetId] = useState<FounderEditableWidgetId | null>(null);
  const [savingWidgetId, setSavingWidgetId] = useState<FounderEditableWidgetId | null>(null);
  const [aiPending, setAiPending] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<FounderUploadProgress | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [pendingContextSubmission, setPendingContextSubmission] = useState<PortfolioContextSubmission | null>(null);
  const [pendingProposal, setPendingProposal] = useState<PortfolioEnrichmentProposal | null>(null);
  const [draftDiscordAgentConfig, setDraftDiscordAgentConfig] = useState<AcceleratorDiscordAgentConfig>(() => (
    buildDefaultAcceleratorDiscordAgentConfig()
  ));
  const [publishedDiscordAgentConfig, setPublishedDiscordAgentConfig] = useState<AcceleratorDiscordAgentConfig>(() => (
    buildDefaultAcceleratorDiscordAgentConfig()
  ));
  const [discordAgentSavePending, setDiscordAgentSavePending] = useState(false);
  const [discordAgentPublishPending, setDiscordAgentPublishPending] = useState(false);
  const [discordLinkPending, setDiscordLinkPending] = useState(false);
  const [discordAgentPersistenceScope, setDiscordAgentPersistenceScope] = useState<DiscordAgentEditorPersistenceScope>("session");
  const [discordAgentLastSavedAt, setDiscordAgentLastSavedAt] = useState<string | null>(null);
  const [discordAgentLastPublishedAt, setDiscordAgentLastPublishedAt] = useState<string | null>(null);
  const hydratedDiscordAgentStorageKeyRef = useRef<string | null>(null);
  const browserSupabase = useMemo(() => (
    typeof window === "undefined" ? null : createSupabaseBrowserClient()
  ), []);
  const discordAgentStorageKey = useMemo(() => buildDiscordAgentEditorStorageKey(
    slug ?? demoSession?.profile.startupName ?? session?.profile?.startupName ?? "demo",
  ), [demoSession?.profile.startupName, session?.profile?.startupName, slug]);
  const discordAgentConfigDirty = useMemo(() => (
    !areDiscordAgentConfigsEqual(draftDiscordAgentConfig, publishedDiscordAgentConfig)
  ), [draftDiscordAgentConfig, publishedDiscordAgentConfig]);
  const buildPortalApiPath = useCallback((suffix: string) => buildTenantPortalApiPath({
    slug: slug ?? "",
    token,
    invite,
    runtimeFamily,
    suffix: resolveFounderPortalApiSuffix({
      runtimeFamily,
      suffix,
    }),
  }), [invite, runtimeFamily, slug, token]);

  const syncSessionState = useCallback(async () => {
    if (demoSession || !slug) return;

    try {
      const response = await fetch(buildSessionUrl({ slug, token, invite, runtimeFamily }), {
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => null)) as
        | { session?: FounderPortalEditingSession }
        | null;

      if (response.ok && payload?.session) {
        setSession({
          ...payload.session,
          discordAgentConfig: normalizeAcceleratorDiscordAgentConfig(payload.session.discordAgentConfig),
        });
      }
    } catch {
      // Keep the current local session if the silent refresh fails.
    }
  }, [demoSession, invite, runtimeFamily, slug, token]);

  const refreshSession = useCallback(async () => {
    if (demoSession) {
      setLoading(false);
      setSession({
        available: true,
        canEdit: true,
        reason: null,
        founderClaimed: true,
        savedToAccount: false,
        emailMatchesFounder: true,
        founderEmail: demoSession.profile.founderEmail || null,
        currentUserEmail: demoSession.profile.founderEmail || null,
        profile: demoSession.profile,
        discordAgentConfig: normalizeAcceleratorDiscordAgentConfig(demoSession.discordAgentConfig),
        activeProposal: null,
        activeContextSubmission: null,
        requestInbox: [],
        questionnaireSubmissionLog: [],
        changeTimeline: [],
        connection: buildDefaultConnectionState(),
        rollout: buildDefaultRolloutState(),
      });
      return;
    }

    if (!slug) {
      setLoading(false);
      setSession({
        available: false,
        canEdit: false,
        reason: null,
        founderClaimed: false,
        savedToAccount: false,
        emailMatchesFounder: false,
        founderEmail: null,
        currentUserEmail: null,
        profile: null,
        discordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
        activeProposal: null,
        activeContextSubmission: null,
        requestInbox: [],
        questionnaireSubmissionLog: [],
        changeTimeline: [],
        connection: buildDefaultConnectionState(),
        rollout: buildDefaultRolloutState(),
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(buildSessionUrl({ slug, token, invite, runtimeFamily }), {
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => null)) as
        | { session?: FounderPortalEditingSession; error?: string }
        | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Failed to load founder editing session.");
      }

      setSession(payload?.session ? {
        ...payload.session,
        discordAgentConfig: normalizeAcceleratorDiscordAgentConfig(payload.session.discordAgentConfig),
      } : null);
    } catch (error) {
      setSession({
        available: true,
        canEdit: false,
        reason: error instanceof Error ? error.message : "Failed to load founder editing session.",
        founderClaimed: false,
        savedToAccount: false,
        emailMatchesFounder: false,
        founderEmail: null,
        currentUserEmail: null,
        profile: null,
        discordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
        activeProposal: null,
        activeContextSubmission: null,
        requestInbox: [],
        questionnaireSubmissionLog: [],
        changeTimeline: [],
        connection: buildDefaultConnectionState(),
        rollout: buildDefaultRolloutState(),
      });
    } finally {
      setLoading(false);
    }
  }, [demoSession, invite, runtimeFamily, slug, token]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    setBrowserAuthHydrated(!slug || Boolean(demoSession));
  }, [demoSession, slug]);

  useEffect(() => {
    if (demoSession || !slug || !browserSupabase) {
      setBrowserAuthHydrated(true);
      return undefined;
    }

    let active = true;

    const hydrateBrowserAuth = async () => {
      try {
        const { data: { user } } = await browserSupabase.auth.getUser();
        if (!active) return;

        if (user) {
          await refreshSession();
        }
      } finally {
        if (active) {
          setBrowserAuthHydrated(true);
        }
      }
    };

    void hydrateBrowserAuth();

    const { data: { subscription } } = browserSupabase.auth.onAuthStateChange(async () => {
      if (!active) return;

      setBrowserAuthHydrated(false);
      try {
        await refreshSession();
      } finally {
        if (active) {
          setBrowserAuthHydrated(true);
        }
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [browserSupabase, demoSession, refreshSession, slug]);

  useEffect(() => {
    if (!demoSession) return;
    setSession((current) => ({
      available: true,
      canEdit: true,
      reason: null,
      founderClaimed: true,
      savedToAccount: false,
      emailMatchesFounder: true,
      founderEmail: demoSession.profile.founderEmail || null,
      currentUserEmail: demoSession.profile.founderEmail || null,
      profile: demoSession.profile,
      discordAgentConfig: normalizeAcceleratorDiscordAgentConfig(
        demoSession.discordAgentConfig ?? current?.discordAgentConfig ?? null,
      ),
      activeProposal: current?.activeProposal ?? null,
      activeContextSubmission: current?.activeContextSubmission ?? null,
      requestInbox: current?.requestInbox ?? [],
      questionnaireSubmissionLog: current?.questionnaireSubmissionLog ?? [],
      changeTimeline: current?.changeTimeline ?? [],
      connection: buildDefaultConnectionState(),
      rollout: buildDefaultRolloutState(),
    }));
  }, [demoSession]);

  useEffect(() => {
    if (!demoSession?.statusMessage) return;
    setStatusMessage(demoSession.statusMessage);
  }, [demoSession?.statusMessage]);

  useEffect(() => {
    const publishedBaseline = normalizeAcceleratorDiscordAgentConfig(session?.discordAgentConfig);
    const shouldPreserveCurrentDraft = hydratedDiscordAgentStorageKeyRef.current === discordAgentStorageKey
      && discordAgentConfigDirty;

    if (shouldPreserveCurrentDraft) {
      return;
    }

    const storage = getBrowserStorage();
    const storedState = storage
      ? readDiscordAgentEditorStateFromStorage(storage, discordAgentStorageKey)
      : null;
    const resolvedState = resolveDiscordAgentEditorState({
      publishedConfig: publishedBaseline,
      storedState,
    });

    setDraftDiscordAgentConfig(resolvedState.draftConfig);
    setPublishedDiscordAgentConfig(resolvedState.publishedConfig);
    setDiscordAgentPersistenceScope(resolvedState.persistenceScope);
    setDiscordAgentLastSavedAt(resolvedState.lastSavedAt);
    setDiscordAgentLastPublishedAt(resolvedState.lastPublishedAt);
    hydratedDiscordAgentStorageKeyRef.current = discordAgentStorageKey;
  }, [discordAgentConfigDirty, discordAgentStorageKey, session?.discordAgentConfig]);

  useEffect(() => {
    setPendingProposal(session?.activeProposal ?? null);
    setPendingContextSubmission(session?.activeContextSubmission ?? null);
  }, [session?.activeContextSubmission, session?.activeProposal]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const url = new URL(window.location.href);
    const linked = url.searchParams.get("discordLinked");
    const error = url.searchParams.get("discordError");

    if (!linked && !error) return;

    if (linked) {
      setStatusMessage("Discord account linked to this founder portal.");
      setDiscordLinkPending(false);
    }

    if (error) {
      setStatusMessage("Discord link could not be completed. Please try again.");
      setDiscordLinkPending(false);
    }

    url.searchParams.delete("discordLinked");
    url.searchParams.delete("discordError");
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    void syncSessionState();
  }, [syncSessionState]);

  const isFeatureEnabled = useCallback((feature: NetworkingFeatureFlag) => (
    session?.rollout.featureFlags?.[feature] ?? false
  ), [session?.rollout.featureFlags]);

  const getExperimentVariant = useCallback((key: NetworkingExperimentKey) => (
    session?.rollout.experimentAssignments?.[key] ?? null
  ), [session?.rollout.experimentAssignments]);

  const openWidgetEditor = useCallback((widgetId: FounderEditableWidgetId) => {
    setStatusMessage(null);
    setActiveWidgetId(widgetId);
  }, []);

  const closeWidgetEditor = useCallback(() => {
    setActiveWidgetId(null);
  }, []);

  const saveWidget = useCallback(async (args: {
    widgetId: FounderEditableWidgetId;
    updates: Partial<FounderProfileDraft>;
    successMessage?: string;
  }) => {
    if (demoSession && session?.profile) {
      const optimisticProfile = mergeFounderProfileDraft(session.profile, args.updates);
      setSavingWidgetId(args.widgetId);
      setStatusMessage(null);

      try {
        const nextProfile = await demoSession.saveWidget(args);
        setSession((current) => current ? {
          ...current,
          profile: nextProfile ?? optimisticProfile,
        } : current);
        setStatusMessage(args.successMessage ?? "Founder profile updated.");
        setActiveWidgetId(null);
      } catch (error) {
        setStatusMessage(error instanceof Error ? error.message : "Failed to save founder profile widget.");
      } finally {
        setSavingWidgetId(null);
      }
      return;
    }

    if (!slug || !session?.profile) return;

    const nextProfile = mergeFounderProfileDraft(session.profile, args.updates);
    setSavingWidgetId(args.widgetId);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("founder-profile"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          widgetId: args.widgetId,
          updates: args.updates,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string; profile?: FounderProfileDraft }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to save founder profile widget.");
      }

      setSession((current) => current ? {
        ...current,
        profile: payload?.profile ?? nextProfile,
      } : current);

      await onRefreshPortal?.();
      setStatusMessage(args.successMessage ?? "Founder profile updated.");
      setActiveWidgetId(null);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to save founder profile widget.");
    } finally {
      setSavingWidgetId(null);
    }
  }, [buildPortalApiPath, demoSession, invite, onRefreshPortal, session?.profile, slug, token]);

  const previewContextNote = useCallback(async (args: {
    kind: Extract<PortfolioContextSubmissionKind, "text" | "context">;
    text: string;
    metadata?: Record<string, unknown>;
    widgetId?: FounderEditableWidgetId | null;
  }) => {
    if (demoSession) {
      setStatusMessage("AI submission is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/context-submissions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          mode: "preview",
          kind: args.kind,
          widgetId: args.widgetId ?? null,
          text: args.text,
          metadata: args.metadata ?? {},
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | ({
            error?: string;
          } & Partial<FounderContextDraftPreview>)
        | null;
      if (
        !response.ok
        || !payload?.draftEnvelope
        || !payload.submission
        || !payload.proposal
      ) {
        throw new Error(payload?.error || "Failed to preview founder note.");
      }

      setActiveWidgetId(null);
      return {
        submission: payload.submission,
        proposal: payload.proposal,
        draftEnvelope: payload.draftEnvelope,
        digestSummary: typeof payload.digestSummary === "string" ? payload.digestSummary : payload.proposal.summary,
        extractedFacts: Array.isArray(payload.extractedFacts)
          ? payload.extractedFacts.filter((entry): entry is string => typeof entry === "string")
          : [],
        targetWidgetCandidates: Array.isArray(payload.targetWidgetCandidates)
          ? payload.targetWidgetCandidates.filter((entry): entry is FounderContextDraftPreview["targetWidgetCandidates"][number] => (
              Boolean(entry)
              && typeof entry === "object"
              && typeof entry.widgetId === "string"
              && typeof entry.label === "string"
              && (entry.role === "primary" || entry.role === "secondary")
            ))
          : [],
        targetWidgetRationale: typeof payload.targetWidgetRationale === "string"
          ? payload.targetWidgetRationale
          : null,
        sourceAnchors: Array.isArray(payload.sourceAnchors)
          ? payload.sourceAnchors.filter((entry): entry is FounderContextDraftPreview["sourceAnchors"][number] => (
              Boolean(entry)
              && typeof entry === "object"
              && typeof entry.label === "string"
            ))
          : [],
        confidence: typeof payload.confidence === "number" ? payload.confidence : null,
        suggestedVisibilityScope: payload.suggestedVisibilityScope === "private_to_pathwai"
          || payload.suggestedVisibilityScope === "ai_only"
          || payload.suggestedVisibilityScope === "publishable_to_portal"
          ? payload.suggestedVisibilityScope
          : args.kind === "context"
            ? "ai_only"
            : "publishable_to_portal",
      } satisfies FounderContextDraftPreview;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to preview founder note.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, slug, token]);

  const submitContext = useCallback(async (args: {
    kind: PortfolioContextSubmissionKind;
    text?: string | null;
    fileRef?: string | null;
    metadata?: Record<string, unknown>;
    visibilityScope?: PortfolioContextVisibilityScope;
    widgetId?: FounderEditableWidgetId | null;
    successMessage?: string;
  }) => {
    if (demoSession) {
      setStatusMessage("AI submission is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    const visibilityScope = args.visibilityScope ?? "publishable_to_portal";
    const successMessage = args.successMessage
      ?? (visibilityScope === "private_to_pathwai"
        ? "Saved privately for Pathwai."
        : visibilityScope === "ai_only"
          ? "Saved for AI context only."
          : "AI proposal ready for review.");

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/context-submissions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          kind: args.kind,
          widgetId: args.widgetId ?? null,
          text: args.text ?? null,
          fileRef: args.fileRef ?? null,
          visibilityScope,
          metadata: {
            ...(args.metadata ?? {}),
            visibilityScope,
          },
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            submission?: PortfolioContextSubmission;
            proposal?: PortfolioEnrichmentProposal;
          }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to create AI proposal.");
      }

      if (visibilityScope === "publishable_to_portal") {
        setPendingContextSubmission(payload?.submission ?? null);
        setPendingProposal(payload?.proposal ?? null);
      }
      setStatusMessage(successMessage);
      setActiveWidgetId(null);
      await syncSessionState();
      return payload?.proposal ?? null;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to create AI proposal.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, slug, syncSessionState, token]);

  const finalizeContextNote = useCallback(async (args: {
    kind: Extract<PortfolioContextSubmissionKind, "text" | "context">;
    draftEnvelope: FounderContextDraftEnvelope;
    visibilityScope: PortfolioContextVisibilityScope;
    successMessage?: string;
  }) => {
    if (demoSession) {
      setStatusMessage("AI submission is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    const successMessage = args.successMessage
      ?? (args.visibilityScope === "private_to_pathwai"
        ? "Saved privately for Pathwai."
        : args.visibilityScope === "ai_only"
          ? "Saved for AI context only."
          : "AI proposal ready for review.");

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/context-submissions"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          mode: "finalize",
          kind: args.kind,
          visibilityScope: args.visibilityScope,
          draftEnvelopeToken: args.draftEnvelope.token,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            submission?: PortfolioContextSubmission;
            proposal?: PortfolioEnrichmentProposal;
          }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to save founder note.");
      }

      if (args.visibilityScope === "publishable_to_portal") {
        setPendingContextSubmission(payload?.submission ?? null);
        setPendingProposal(payload?.proposal ?? null);
      }
      setStatusMessage(successMessage);
      setActiveWidgetId(null);
      await syncSessionState();
      return payload?.proposal ?? null;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to save founder note.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, slug, syncSessionState, token]);

  const applyAiNote = useCallback(async (args: {
    note: string;
    widgetId?: FounderEditableWidgetId | null;
    successMessage?: string;
  }) => {
    return submitContext({
      kind: "text",
      text: args.note,
      widgetId: args.widgetId ?? null,
      successMessage: args.successMessage,
    });
  }, [submitContext]);

  const saveQuestionnaireDraft = useCallback(async (args: {
    requestId: string;
    answers: Record<string, unknown>;
  }) => {
    if (demoSession || !slug) {
      return null;
    }

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/questionnaire"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          mode: "draft",
          requestId: args.requestId,
          answers: args.answers,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            draft?: FounderQuestionnaireDraft | null;
          }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to save founder questionnaire draft.");
      }

      setSession((current) => current ? {
        ...current,
        requestInbox: updateRequestInboxDraft({
          requestInbox: current.requestInbox,
          requestId: args.requestId,
          draft: payload?.draft ?? null,
        }),
      } : current);

      return payload?.draft ?? null;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to save founder questionnaire draft.");
      return null;
    }
  }, [buildPortalApiPath, demoSession, invite, slug, token]);

  const submitQuestionnaire = useCallback(async (args: {
    requestId: string;
    answers: Record<string, unknown>;
    successMessage?: string;
  }) => {
    if (demoSession) {
      setStatusMessage("Questionnaire submission is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/questionnaire"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          mode: "submit",
          requestId: args.requestId,
          answers: args.answers,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            response?: FounderQuestionnaireResponse;
            profile?: FounderProfileDraft;
          }
        | null;
      if (!response.ok || !payload?.response) {
        throw new Error(payload?.error || "Failed to save founder questionnaire.");
      }

      setSession((current) => current ? {
        ...current,
        profile: payload.profile ?? current.profile,
        requestInbox: updateRequestInboxDraft({
          requestInbox: current.requestInbox,
          requestId: args.requestId,
          draft: null,
          response: payload.response ?? null,
        }),
      } : current);

      await onRefreshPortal?.();
      await syncSessionState();
      setStatusMessage(args.successMessage ?? "Questionnaire saved.");
      return payload.response;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to save founder questionnaire.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, onRefreshPortal, slug, syncSessionState, token]);

  const uploadContextDocument = useCallback(async (args: {
    file: File;
    onProgress?: (progress: {
      loaded: number;
      percent: number;
      total: number;
    }) => void;
    refreshPortal?: boolean;
    requestContext?: FounderDocumentUploadRequestContext | null;
    saveToDocuments?: boolean;
  }) => {
    if (demoSession) {
      setStatusMessage("Document upload is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setUploadProgress(null);
    setStatusMessage(null);

    try {
      const body = new FormData();
      body.set("token", token ?? "");
      body.set("invite", invite ?? "");
      body.set("file", args.file);
      body.set("saveToDocuments", args.saveToDocuments === false ? "false" : "true");
      setOptionalFormValue(body, "requestId", args.requestContext?.requestId);
      setOptionalFormValue(body, "requestTitle", args.requestContext?.requestTitle);
      setOptionalFormValue(body, "questionnaireId", args.requestContext?.questionnaireId);
      setOptionalFormValue(body, "blockId", args.requestContext?.blockId);
      setOptionalFormValue(body, "blockLabel", args.requestContext?.blockLabel);
      setOptionalFormValue(body, "blockHelpText", args.requestContext?.blockHelpText);
      let observedTotal = args.file.size;

      const uploadResult = await new Promise<{
        payload: {
          error?: string;
          fileRef?: string;
          fileName?: string;
          thumbnailUrl?: string | null;
          storagePath?: string | null;
          thumbnailStoragePath?: string | null;
          contentType?: string | null;
          documentClassification?: FounderDocumentClassification | null;
          documentClassificationLabel?: string | null;
          savedBucket?: "deck" | "documents";
          savedToDocuments?: boolean;
        } | null;
        status: number;
      }>((resolve, reject) => {
        const request = new XMLHttpRequest();
        request.open("POST", buildPortalApiPath("founder-profile/document-upload"));
        request.responseType = "text";
        request.upload.onprogress = (event) => {
          if (!event.lengthComputable || event.total <= 0) return;
          observedTotal = event.total;
          const next = {
            fileName: args.file.name,
            loaded: event.loaded,
            percent: Math.max(0, Math.min(100, Math.round((event.loaded / event.total) * 100))),
            total: event.total,
          } satisfies FounderUploadProgress;
          setUploadProgress(next);
          setBfnUploadProgress({
            id: "founder-document-upload",
            label: args.file.name,
            loaded: next.loaded,
            percent: next.percent,
            total: next.total,
            detail: "Uploading founder document",
          });
          args.onProgress?.({
            loaded: next.loaded,
            percent: next.percent,
            total: next.total,
          });
        };
        request.onerror = () => {
          reject(new Error("Failed to upload founder document."));
        };
        request.onabort = () => {
          reject(new Error("Founder document upload was cancelled."));
        };
        request.onload = () => {
          let payload: {
            error?: string;
            fileRef?: string;
            fileName?: string;
            thumbnailUrl?: string | null;
            storagePath?: string | null;
            thumbnailStoragePath?: string | null;
            contentType?: string | null;
            documentClassification?: FounderDocumentClassification | null;
            documentClassificationLabel?: string | null;
            savedBucket?: "deck" | "documents";
            savedToDocuments?: boolean;
          } | null = null;

          if (request.responseText) {
            try {
              payload = JSON.parse(request.responseText) as typeof payload;
            } catch {
              payload = null;
            }
          }

          resolve({
            payload,
            status: request.status,
          });
        };
        request.send(body);
      });
      const payload = uploadResult.payload as
        | {
            error?: string;
            fileRef?: string;
            fileName?: string;
            thumbnailUrl?: string | null;
            storagePath?: string | null;
            thumbnailStoragePath?: string | null;
            contentType?: string | null;
            documentClassification?: FounderDocumentClassification | null;
            documentClassificationLabel?: string | null;
            savedBucket?: "deck" | "documents";
            savedToDocuments?: boolean;
          }
        | null;
      if (uploadResult.status < 200 || uploadResult.status >= 300 || !payload?.fileRef || !payload.fileName) {
        throw new Error(payload?.error || "Failed to upload founder document.");
      }

      setUploadProgress({
        fileName: payload.fileName,
        loaded: observedTotal,
        percent: 100,
        total: observedTotal,
      });
      setBfnUploadProgress({
        id: "founder-document-upload",
        label: payload.fileName,
        loaded: observedTotal,
        percent: 100,
        total: observedTotal,
        detail: "Upload complete",
      });

      if (payload.savedToDocuments && args.refreshPortal !== false) {
        scheduleFounderDocumentRefresh(onRefreshPortal);
        setStatusMessage(formatFounderDocumentUploadMessage(payload.documentClassificationLabel));
      } else if (payload.savedToDocuments) {
        setStatusMessage(formatFounderDocumentUploadMessage(payload.documentClassificationLabel));
      }

      return {
        fileRef: payload.fileRef,
        fileName: payload.fileName,
        thumbnailUrl: payload.thumbnailUrl ?? null,
        storagePath: payload.storagePath ?? null,
        thumbnailStoragePath: payload.thumbnailStoragePath ?? null,
        contentType: payload.contentType ?? null,
        documentClassification: payload.documentClassification ?? null,
        documentClassificationLabel: payload.documentClassificationLabel ?? null,
        savedBucket: payload.savedBucket === "deck" ? "deck" : "documents",
        savedToDocuments: payload.savedToDocuments !== false,
      } satisfies FounderUploadedContextDocument;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to upload founder document.");
      return null;
    } finally {
      setAiPending(false);
      window.setTimeout(() => {
        setUploadProgress(null);
        setBfnUploadProgress(null);
      }, 600);
    }
  }, [buildPortalApiPath, demoSession, invite, onRefreshPortal, slug, token]);

  const processSavedDocuments = useCallback(async (args?: {
    successMessage?: string;
  }) => {
    if (demoSession) {
      setStatusMessage("Document processing is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/document-process"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            message?: string;
            processed?: number;
            succeeded?: number;
            failed?: number;
            skipped?: number;
          }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to process saved documents.");
      }

      await onRefreshPortal?.();
      await syncSessionState();

      const result = {
        processed: payload?.processed ?? 0,
        succeeded: payload?.succeeded ?? 0,
        failed: payload?.failed ?? 0,
        skipped: payload?.skipped ?? 0,
      };

      if (result.processed === 0) {
        setStatusMessage(payload?.message ?? "All saved documents are already processed.");
      } else if (result.failed > 0) {
        setStatusMessage(
          args?.successMessage
            ?? `Processed ${result.succeeded} document${result.succeeded === 1 ? "" : "s"}; ${result.failed} failed.`,
        );
      } else {
        setStatusMessage(
          args?.successMessage
            ?? `Processed ${result.succeeded} document${result.succeeded === 1 ? "" : "s"}.`,
        );
      }

      return result;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to process saved documents.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, onRefreshPortal, slug, syncSessionState, token]);

  const deleteSavedDocument = useCallback(async (args: {
    fileRef: string;
    label?: string | null;
    refreshPortal?: boolean;
    successMessage?: string;
  }) => {
    if (demoSession) {
      setStatusMessage("Document deletion is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/document-delete"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          fileRef: args.fileRef,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            deleted?: boolean;
            fileRef?: string;
            label?: string | null;
          }
        | null;
      if (!response.ok || payload?.deleted !== true || !payload.fileRef) {
        throw new Error(payload?.error || "Failed to delete saved document.");
      }

      if (args.refreshPortal !== false) {
        await onRefreshPortal?.();
        await syncSessionState();
      }

      const label = payload.label ?? args.label ?? null;
      setStatusMessage(
        args.successMessage
          ?? (label ? `${label} removed from the portal.` : "Document removed from the portal."),
      );

      return {
        deleted: true,
        fileRef: payload.fileRef,
        label,
      };
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to delete saved document.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, onRefreshPortal, slug, syncSessionState, token]);

  const updateDiscordAgentConfigDraft = useCallback((updater: DiscordAgentConfigUpdater) => {
    setStatusMessage(null);
    setDraftDiscordAgentConfig((current) => normalizeAcceleratorDiscordAgentConfig(
      typeof updater === "function" ? updater(current) : updater,
    ));
  }, []);

  const linkDiscordAccount = useCallback(() => {
    if (typeof window === "undefined" || !slug || demoSession) return;

    const url = new URL(buildPortalApiPath("discord/link"), window.location.origin);
    url.searchParams.set("returnUrl", `${window.location.pathname}${window.location.search}`);
    if (token) url.searchParams.set("token", token);
    if (invite) url.searchParams.set("invite", invite);
    setDiscordLinkPending(true);
    window.location.assign(url.toString());
  }, [buildPortalApiPath, demoSession, invite, slug, token]);

  const unlinkDiscordAccount = useCallback(async () => {
    if (demoSession) {
      setStatusMessage("Discord unlink is not wired in the demo backend.");
      return;
    }

    if (!slug) return;

    setDiscordLinkPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("discord/unlink"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string; config?: AcceleratorDiscordAgentConfig | null }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to unlink Discord.");
      }

      if (payload?.config) {
        const nextConfig = normalizeAcceleratorDiscordAgentConfig(payload.config);
        setSession((current) => current ? {
          ...current,
          discordAgentConfig: nextConfig,
        } : current);
      }

      await syncSessionState();
      setStatusMessage("Discord account unlinked from this founder portal.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to unlink Discord.");
    } finally {
      setDiscordLinkPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, slug, syncSessionState, token]);

  const saveDiscordAgentConfigDraft = useCallback(async () => {
    const storage = getBrowserStorage();
    const nextSavedAt = new Date().toISOString();

    setDiscordAgentSavePending(true);
    setStatusMessage(null);

    try {
      if (storage) {
        writeDiscordAgentEditorStateToStorage(storage, discordAgentStorageKey, {
          draftConfig: draftDiscordAgentConfig,
          publishedConfig: publishedDiscordAgentConfig,
          lastSavedAt: nextSavedAt,
          lastPublishedAt: discordAgentLastPublishedAt,
        });
      }

      setDiscordAgentPersistenceScope(storage ? "local_browser" : "session");
      setDiscordAgentLastSavedAt(nextSavedAt);
      setStatusMessage(
        storage
          ? "Discord agent draft saved in this browser."
          : "Discord agent draft saved for this session.",
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to save Discord agent draft.");
    } finally {
      setDiscordAgentSavePending(false);
    }
  }, [
    draftDiscordAgentConfig,
    discordAgentLastPublishedAt,
    discordAgentStorageKey,
    publishedDiscordAgentConfig,
  ]);

  const publishDiscordAgentConfig = useCallback(async () => {
    const storage = getBrowserStorage();
    const nextPublishedAt = new Date().toISOString();
    const nextPublishedConfig = normalizeAcceleratorDiscordAgentConfig(draftDiscordAgentConfig);

    setDiscordAgentPublishPending(true);
    setStatusMessage(null);

    try {
      if (storage) {
        writeDiscordAgentEditorStateToStorage(storage, discordAgentStorageKey, {
          draftConfig: nextPublishedConfig,
          publishedConfig: nextPublishedConfig,
          lastSavedAt: discordAgentLastSavedAt ?? nextPublishedAt,
          lastPublishedAt: nextPublishedAt,
        });
      }

      setPublishedDiscordAgentConfig(nextPublishedConfig);
      setDraftDiscordAgentConfig(nextPublishedConfig);
      setDiscordAgentPersistenceScope(storage ? "local_browser" : "session");
      setDiscordAgentLastSavedAt((current) => current ?? nextPublishedAt);
      setDiscordAgentLastPublishedAt(nextPublishedAt);
      setSession((current) => current ? {
        ...current,
        discordAgentConfig: nextPublishedConfig,
      } : current);
      setStatusMessage(
        storage
          ? "Discord agent config published in this browser."
          : "Discord agent config published for this session.",
      );
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to publish Discord agent config.");
    } finally {
      setDiscordAgentPublishPending(false);
    }
  }, [
    draftDiscordAgentConfig,
    discordAgentLastSavedAt,
    discordAgentStorageKey,
  ]);

  const resetDiscordAgentConfigDraft = useCallback(() => {
    const storage = getBrowserStorage();

    setDraftDiscordAgentConfig(publishedDiscordAgentConfig);
    if (storage) {
      writeDiscordAgentEditorStateToStorage(storage, discordAgentStorageKey, {
        draftConfig: publishedDiscordAgentConfig,
        publishedConfig: publishedDiscordAgentConfig,
        lastSavedAt: discordAgentLastSavedAt,
        lastPublishedAt: discordAgentLastPublishedAt,
      });
      setDiscordAgentPersistenceScope("local_browser");
    }
    setStatusMessage("Discord agent draft reset to the published config.");
  }, [
    discordAgentLastPublishedAt,
    discordAgentLastSavedAt,
    discordAgentStorageKey,
    publishedDiscordAgentConfig,
  ]);

  const reviewProposal = useCallback(async (args: {
    proposalId: string;
    action: "save_edit" | "confirm" | "reject" | "revert";
    selectedWidgetIds?: FounderEditableWidgetId[];
    changes?: Array<{
      draftKey: string;
      canonicalPath: string;
      proposedValue: string | null;
    }>;
    successMessage?: string;
  }) => {
    if (demoSession) {
      setStatusMessage("AI proposal review is not wired into the demo backend yet.");
      return null;
    }

    if (!slug) return null;

    setAiPending(true);
    setStatusMessage(null);

    try {
      const response = await fetch(buildPortalApiPath("founder-profile/proposals"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          proposalId: args.proposalId,
          action: args.action,
          selectedWidgetIds: args.selectedWidgetIds ?? [],
          changes: args.changes ?? [],
        }),
      });
      const payload = (await response.json().catch(() => null)) as
        | {
            error?: string;
            proposal?: PortfolioEnrichmentProposal;
            profile?: FounderProfileDraft;
          }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to review AI proposal.");
      }

      if (args.action === "reject" || args.action === "revert") {
        setPendingProposal(null);
        setPendingContextSubmission(null);
      } else {
        setPendingProposal(payload?.proposal ?? null);
      }

      if (payload?.profile) {
        setSession((current) => current ? {
          ...current,
          profile: payload.profile ?? current.profile,
          activeProposal:
            args.action === "reject" || args.action === "revert"
              ? null
              : payload?.proposal ?? null,
          activeContextSubmission:
            args.action === "reject" || args.action === "revert"
              ? null
              : current.activeContextSubmission,
        } : current);
      }

      if (args.action === "confirm" || args.action === "revert") {
        await onRefreshPortal?.();
      }

      if (args.action === "reject") {
        setStatusMessage(args.successMessage ?? "AI proposal dismissed.");
      } else if (args.action === "save_edit") {
        setStatusMessage(args.successMessage ?? "AI proposal edits saved.");
      } else if (args.action === "confirm") {
        setStatusMessage(args.successMessage ?? "AI proposal confirmed.");
      } else {
        setStatusMessage(args.successMessage ?? "AI proposal reverted.");
      }

      await syncSessionState();

      return payload?.proposal ?? null;
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to review AI proposal.");
      return null;
    } finally {
      setAiPending(false);
    }
  }, [buildPortalApiPath, demoSession, invite, onRefreshPortal, slug, syncSessionState, token]);

  const clearPendingProposal = useCallback(() => {
    setPendingContextSubmission(null);
    setPendingProposal(null);
    setSession((current) => current ? {
      ...current,
      activeProposal: null,
      activeContextSubmission: null,
    } : current);
  }, []);

  const openedRequestIdsRef = useRef<Set<string>>(new Set());

  const markRequestOpened = useCallback(async (args: {
    requestId: string;
  }) => {
    if (demoSession || !slug || openedRequestIdsRef.current.has(args.requestId)) {
      return;
    }

    openedRequestIdsRef.current.add(args.requestId);
    try {
      await fetch(buildPortalApiPath("founder-profile/questionnaire"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token: token ?? null,
          invite: invite ?? null,
          mode: "opened",
          requestId: args.requestId,
        }),
      });
    } catch {
      openedRequestIdsRef.current.delete(args.requestId);
    }
  }, [buildPortalApiPath, demoSession, invite, slug, token]);

  const value = useMemo<FounderPortalEditingContextValue>(() => ({
    loading: loading || (!demoSession && Boolean(slug) && !browserAuthHydrated),
    available: session?.available ?? false,
    canEdit: session?.canEdit ?? false,
    reason: session?.reason ?? null,
    profile: session?.profile ?? null,
    latestChanges,
    activeWidgetId,
    savingWidgetId,
    aiPending,
    uploadProgress,
    statusMessage,
    pendingContextSubmission,
    pendingProposal,
    discordAgentConfig: draftDiscordAgentConfig,
    draftDiscordAgentConfig,
    publishedDiscordAgentConfig,
    discordAgentConfigDirty,
    discordAgentSavePending,
    discordAgentPublishPending,
    discordLinkPending,
    discordAgentPersistenceScope,
    discordAgentLastSavedAt,
    discordAgentLastPublishedAt,
    requestInbox: session?.requestInbox ?? [],
    questionnaireSubmissionLog: session?.questionnaireSubmissionLog ?? [],
    changeTimeline: session?.changeTimeline ?? [],
    connection: session?.connection ?? null,
    tenantRolloutState: session?.rollout.tenantRolloutState ?? null,
    publishStatusMessage: setStatusMessage,
    isFeatureEnabled,
    getExperimentVariant,
    openWidgetEditor,
    closeWidgetEditor,
    isEditingWidget: (widgetId) => activeWidgetId === widgetId,
    saveWidget,
    previewContextNote,
    finalizeContextNote,
    applyAiNote,
    submitContext,
    submitQuestionnaire,
    markRequestOpened,
    saveQuestionnaireDraft,
    uploadContextDocument,
    processSavedDocuments,
    deleteSavedDocument,
    linkDiscordAccount,
    unlinkDiscordAccount,
    updateDiscordAgentConfigDraft,
    saveDiscordAgentConfigDraft,
    publishDiscordAgentConfig,
    resetDiscordAgentConfigDraft,
    reviewProposal,
    clearPendingProposal,
  }), [
    activeWidgetId,
    aiPending,
    clearPendingProposal,
    discordAgentConfigDirty,
    discordAgentLastPublishedAt,
    discordAgentLastSavedAt,
    discordLinkPending,
    discordAgentPersistenceScope,
    discordAgentPublishPending,
    discordAgentSavePending,
    draftDiscordAgentConfig,
    demoSession,
    getExperimentVariant,
    isFeatureEnabled,
    latestChanges,
    loading,
    browserAuthHydrated,
    openWidgetEditor,
    closeWidgetEditor,
    pendingContextSubmission,
    pendingProposal,
    previewContextNote,
    finalizeContextNote,
    setStatusMessage,
    saveWidget,
    applyAiNote,
    submitContext,
    submitQuestionnaire,
    markRequestOpened,
    saveQuestionnaireDraft,
    uploadContextDocument,
    processSavedDocuments,
    deleteSavedDocument,
    linkDiscordAccount,
    unlinkDiscordAccount,
    updateDiscordAgentConfigDraft,
    saveDiscordAgentConfigDraft,
    publishDiscordAgentConfig,
    resetDiscordAgentConfigDraft,
    publishedDiscordAgentConfig,
    reviewProposal,
    savingWidgetId,
    session,
    slug,
    statusMessage,
    uploadProgress,
  ]);

  return (
    <FounderPortalEditingContext.Provider value={value}>
      {children}
    </FounderPortalEditingContext.Provider>
  );
}

export function useFounderPortalEditing() {
  const context = useContext(FounderPortalEditingContext);
  if (!context) {
    return {
      loading: false,
      available: false,
      canEdit: false,
      reason: null,
      profile: null,
      latestChanges: [],
      activeWidgetId: null,
      savingWidgetId: null,
      aiPending: false,
      uploadProgress: null,
      statusMessage: null,
      pendingContextSubmission: null,
      pendingProposal: null,
      discordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      draftDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      publishedDiscordAgentConfig: buildDefaultAcceleratorDiscordAgentConfig(),
      discordAgentConfigDirty: false,
      discordAgentSavePending: false,
      discordAgentPublishPending: false,
      discordLinkPending: false,
      discordAgentPersistenceScope: "session",
      discordAgentLastSavedAt: null,
      discordAgentLastPublishedAt: null,
      requestInbox: [],
      questionnaireSubmissionLog: [],
      changeTimeline: [],
      connection: buildDefaultConnectionState(),
      tenantRolloutState: null,
      publishStatusMessage: () => undefined,
      isFeatureEnabled: () => false,
      getExperimentVariant: () => null,
      openWidgetEditor: () => undefined,
      closeWidgetEditor: () => undefined,
      isEditingWidget: () => false,
      saveWidget: async () => undefined,
      previewContextNote: async () => null,
      finalizeContextNote: async () => null,
      applyAiNote: async () => null,
      submitContext: async () => null,
      submitQuestionnaire: async () => null,
      markRequestOpened: async () => undefined,
      saveQuestionnaireDraft: async () => null,
      uploadContextDocument: async () => null,
      processSavedDocuments: async () => null,
      deleteSavedDocument: async () => null,
      linkDiscordAccount: () => undefined,
      unlinkDiscordAccount: async () => undefined,
      updateDiscordAgentConfigDraft: () => undefined,
      saveDiscordAgentConfigDraft: async () => undefined,
      publishDiscordAgentConfig: async () => undefined,
      resetDiscordAgentConfigDraft: () => undefined,
      reviewProposal: async () => null,
      clearPendingProposal: () => undefined,
    } satisfies FounderPortalEditingContextValue;
  }

  return context;
}
