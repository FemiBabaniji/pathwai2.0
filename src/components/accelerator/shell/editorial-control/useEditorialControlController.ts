import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { FounderContextDraftPreview } from "@/lib/accelerator/founder-context-draft";
import {
  getFounderUpdateTemplate,
  type FounderUpdateTemplateKey,
} from "@/lib/accelerator/founder-update-templates";
import type {
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio";
import { isAiEnrichmentWidgetId } from "@/lib/accelerator/portfolio/contextualization";
import { useFounderPortalEditing } from "../FounderPortalEditingContext";
import {
  DOCUMENT_TARGET_WIDGET_OPTIONS,
  VISIBILITY_SCOPE_OPTIONS,
} from "./constants";
import type {
  CaptureFlowStage,
  CapturePreviewDirective,
  ComposerChoiceOption,
  ComposerView,
  DocumentTargetWidgetValue,
  PathwaiAwaitingRequestEntry,
  QuestionnaireDraftStateMap,
  QuestionnaireReceipt,
  SubmissionLogFilter,
} from "./types";
import {
  areQuestionnaireAnswerMapsEqual,
  areQuestionnaireDraftStateMapsEqual,
  buildDefaultVisibilityScope,
  buildPanelQueryRemoved,
  buildQuestionnaireAnswerDraft,
  canSubmitQuestionnaire as canSubmitQuestionnaireBlocks,
  countAnsweredQuestionnaireFields,
  countQuestionnaireBlocks,
  countRequiredQuestionnaireBlocksRemaining,
  hasQuestionnaireAnswer,
  isPassivePortalNotification,
} from "./utils";

export function useEditorialControlController() {
  const founderEditing = useFounderPortalEditing();
  const router = useRouter();
  const searchParams = useSearchParams();
  const handledPanelRef = useRef<string | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const pathwaiOverlayRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<ComposerView>("menu");
  const [activeTrigger, setActiveTrigger] = useState<"add" | "notifications">("add");
  const [kind, setKind] = useState<PortfolioContextSubmissionKind>("text");
  const [visibilityScope, setVisibilityScope] = useState<PortfolioContextVisibilityScope>("publishable_to_portal");
  const [captureStage, setCaptureStage] = useState<CaptureFlowStage>("capture");
  const [capturePreviewDirective, setCapturePreviewDirective] = useState<CapturePreviewDirective>(null);
  const [draftPreview, setDraftPreview] = useState<FounderContextDraftPreview | null>(null);
  const [showSecondaryTargets, setShowSecondaryTargets] = useState(false);
  const [submittedDraftText, setSubmittedDraftText] = useState("");
  const [expandedTimelineSourceIds, setExpandedTimelineSourceIds] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [fileRef, setFileRef] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentTargetWidgetId, setDocumentTargetWidgetId] = useState<DocumentTargetWidgetValue>("");
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [questionnaireAnswers, setQuestionnaireAnswers] = useState<Record<string, unknown>>({});
  const [questionnaireDrafts, setQuestionnaireDrafts] = useState<QuestionnaireDraftStateMap>({});
  const [questionnaireSaveState, setQuestionnaireSaveState] = useState<"saved" | "saving">("saved");
  const [questionnaireReceipt, setQuestionnaireReceipt] = useState<QuestionnaireReceipt | null>(null);
  const [expandedSubmissionIds, setExpandedSubmissionIds] = useState<string[]>([]);
  const [logFilter, setLogFilter] = useState<SubmissionLogFilter>("all");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [updateTemplateKey, setUpdateTemplateKey] = useState<FounderUpdateTemplateKey | null>(null);
  const [saveDocumentToPortal, setSaveDocumentToPortal] = useState(true);
  const questionnaireSaveTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const contextAgentEnabled = founderEditing.isFeatureEnabled("founder_context_agent");
  const canUseComposer = founderEditing.canEdit && contextAgentEnabled;
  const hasPendingProposal = Boolean(founderEditing.pendingProposal);
  const requestInbox = founderEditing.requestInbox;
  const questionnaireSubmissionLog = founderEditing.questionnaireSubmissionLog;
  const changeTimeline = founderEditing.changeTimeline;
  const actionableRequestCount = requestInbox.filter((request) => (
    request.status === "requested" || request.status === "due" || request.status === "review_needed"
  )).length;
  const selectedRequest = useMemo(() => (
    requestInbox.find((request) => request.id === activeRequestId) ?? null
  ), [activeRequestId, requestInbox]);
  const selectedQuestionnaire = selectedRequest?.questionnaire ?? null;
  const founderLabel = founderEditing.profile?.founderName ?? "Founder";
  const selectedUpdateTemplate = useMemo(() => (
    getFounderUpdateTemplate(updateTemplateKey)
  ), [updateTemplateKey]);
  const notificationBadgeCount = actionableRequestCount > 0
    ? actionableRequestCount
    : hasPendingProposal
      ? 1
      : 0;
  const hasNotificationTrigger = canUseComposer || requestInbox.length > 0 || hasPendingProposal;
  const notificationTriggerLabel = hasPendingProposal && requestInbox.length === 0
    ? "Review update"
    : "Requests";
  const notificationTargetView: ComposerView = requestInbox.length > 0
    ? "requests"
    : hasPendingProposal
      ? "review"
      : "requests";
  const pathwaiAwaitingRequests = useMemo<PathwaiAwaitingRequestEntry[]>(() => requestInbox.flatMap((request) => {
    if (isPassivePortalNotification(request)) {
      return [];
    }

    const draft = questionnaireDrafts[request.id] ?? null;
    const draftProgress = request.questionnaire && draft
      ? countAnsweredQuestionnaireFields({
          questionnaire: request.questionnaire,
          answers: draft.answers,
        }) / Math.max(countQuestionnaireBlocks(request.questionnaire), 1)
      : 0;
    const hasDraft = draftProgress > 0;

    if (request.questionnaire && request.latestQuestionnaireResponse && !hasDraft) {
      return [];
    }

    if (
      request.status !== "requested"
      && request.status !== "due"
      && request.status !== "review_needed"
      && !hasDraft
    ) {
      return [];
    }

    return [{
      request,
      draft,
      progress: hasDraft ? draftProgress : 0,
      displayStatus: hasDraft ? "in_progress" : request.status === "review_needed" ? "review_needed" : "requested",
    }];
  }), [questionnaireDrafts, requestInbox]);
  const requestedSnapshotCount = pathwaiAwaitingRequests.filter((entry) => entry.displayStatus === "requested").length;
  const questionnaireDraftLogEntries = useMemo(() => Object.entries(questionnaireDrafts).flatMap(([requestId, draft]) => {
    const request = requestInbox.find((entry) => entry.id === requestId);
    if (!request?.questionnaire) {
      return [];
    }

    const answeredCount = countAnsweredQuestionnaireFields({
      questionnaire: request.questionnaire,
      answers: draft.answers,
    });
    if (answeredCount === 0) {
      return [];
    }

      return [{
      id: `draft:${requestId}`,
      requestTitle: request.title,
      updatedAt: draft.updatedAt,
      answeredCount,
      totalCount: countQuestionnaireBlocks(request.questionnaire),
    }];
  }), [questionnaireDrafts, requestInbox]);
  const filteredQuestionnaireSubmissionLog = useMemo(() => {
    if (logFilter === "quarter") {
      return questionnaireSubmissionLog.filter((entry) => entry.isCurrentQuarter);
    }

    if (logFilter === "drafts") {
      return [];
    }

    return questionnaireSubmissionLog;
  }, [logFilter, questionnaireSubmissionLog]);
  const selectedQuestionnaireAnsweredCount = selectedQuestionnaire
    ? countAnsweredQuestionnaireFields({
        questionnaire: selectedQuestionnaire,
        answers: questionnaireAnswers,
      })
    : 0;
  const selectedQuestionnaireTotalCount = selectedQuestionnaire
    ? countQuestionnaireBlocks(selectedQuestionnaire)
    : 0;
  const selectedQuestionnaireRequiredRemaining = selectedQuestionnaire
    ? countRequiredQuestionnaireBlocksRemaining({
        questionnaire: selectedQuestionnaire,
        answers: questionnaireAnswers,
      })
    : 0;
  const selectedQuestionnaireProgressPercent = selectedQuestionnaireTotalCount > 0
    ? (selectedQuestionnaireAnsweredCount / selectedQuestionnaireTotalCount) * 100
    : 0;
  const canSubmitQuestionnaire = selectedQuestionnaire
    ? canSubmitQuestionnaireBlocks({
        questionnaire: selectedQuestionnaire,
        answers: questionnaireAnswers,
      })
    : false;

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (!popoverRef.current) return;
      if (popoverRef.current.contains(event.target as Node)) return;
      if (pathwaiOverlayRef.current?.contains(event.target as Node)) return;
      setOpen(false);
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  useEffect(() => () => {
    if (questionnaireSaveTimerRef.current) {
      window.clearTimeout(questionnaireSaveTimerRef.current);
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
  }, []);

  useEffect(() => {
    const nextDrafts = Object.fromEntries(
      requestInbox.flatMap((request) => (
        request.latestQuestionnaireDraft
          ? [[request.id, {
              answers: request.latestQuestionnaireDraft.answers,
              updatedAt: request.latestQuestionnaireDraft.updatedAt,
            }] as const]
          : []
      )),
    );

    startTransition(() => {
      setQuestionnaireDrafts((current) => (
        areQuestionnaireDraftStateMapsEqual(current, nextDrafts)
          ? current
          : nextDrafts
      ));
    });
  }, [requestInbox]);

  useEffect(() => {
    const requestedPanel = searchParams.get("panel");
    const requestedCampaignId = searchParams.get("requestCampaignId");
    const requestedRequestId = searchParams.get("requestId");
    const requestKey = [requestedPanel, requestedCampaignId ?? "", requestedRequestId ?? ""].join(":");
    if (!requestedPanel || handledPanelRef.current === requestKey || (!canUseComposer && !hasPendingProposal)) {
      return;
    }

    handledPanelRef.current = requestKey;

    const timer = window.setTimeout(() => {
      const matchedRequest = requestInbox.find((request) => (
        (requestedRequestId && request.id === requestedRequestId)
        || (requestedCampaignId && request.campaignId === requestedCampaignId)
      )) ?? null;
      setActiveTrigger("notifications");
      setOpen(true);
      if (matchedRequest) {
        setCaptureStage("capture");
        setCapturePreviewDirective(null);
        setDraftPreview(null);
        setShowSecondaryTargets(false);
        setSubmittedDraftText("");
        setActiveRequestId(matchedRequest.id);
        setKind(matchedRequest.suggestedKind);
        setVisibilityScope(buildDefaultVisibilityScope(matchedRequest.suggestedKind));
        setText("");
        setFileRef("");
        setSelectedFile(null);
        setDocumentTargetWidgetId(matchedRequest.targetWidgetId ?? "");
        setQuestionnaireAnswers(questionnaireDrafts[matchedRequest.id]?.answers ?? buildQuestionnaireAnswerDraft(matchedRequest));
        setQuestionnaireSaveState("saved");
        setQuestionnaireReceipt(null);
        setUpdateTemplateKey(null);
        setSaveDocumentToPortal(matchedRequest.suggestedVisibilityScope === "publishable_to_portal");
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
        setView(matchedRequest.status === "review_needed" ? "review" : "compose");
        void founderEditing.markRequestOpened({ requestId: matchedRequest.id });
      } else {
        setView(notificationTargetView);
      }
      router.replace(`${window.location.pathname}${buildPanelQueryRemoved(searchParams)}`, { scroll: false });
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [canUseComposer, founderEditing, hasPendingProposal, notificationTargetView, questionnaireDrafts, requestInbox, router, searchParams]);

  const isCaptureFirstFlow = kind === "text" || kind === "context";
  const allowsPortalPublishing = visibilityScope === "publishable_to_portal";
  const allowsDirectDocumentUpload = kind === "document" && allowsPortalPublishing;
  const canSubmit = isCaptureFirstFlow
    ? (
        captureStage === "refine"
          ? Boolean(draftPreview?.draftEnvelope.token)
          : Boolean(text.trim())
      )
    : kind === "document"
      ? Boolean(text.trim() || fileRef.trim() || selectedFile)
      : Boolean(text.trim());
  const activeView = view === "review" && !founderEditing.pendingProposal
    ? (requestInbox.length > 0 ? "requests" : "menu")
    : view === "timeline" && changeTimeline.length === 0
        ? (requestInbox.length > 0 ? "requests" : "menu")
      : view;
  const composerLoading = Boolean(founderEditing.loading) && !canUseComposer && !hasPendingProposal;
  const panelWidth = activeView === "review" || activeView === "timeline"
    ? "min(520px, calc(100vw - 1rem))"
    : "min(438px, calc(100vw - 1rem))";
  const visibilityOptions = VISIBILITY_SCOPE_OPTIONS.map((option) => ({
    value: option.value,
    label: option.label,
    description: option.description,
  })) as readonly ComposerChoiceOption<PortfolioContextVisibilityScope>[];
  const documentTargetOptions = [
    {
      value: "",
      label: "Let AI decide",
    },
    ...DOCUMENT_TARGET_WIDGET_OPTIONS,
  ] as readonly ComposerChoiceOption<DocumentTargetWidgetValue>[];

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  };

  const persistQuestionnaireDraft = async (request: PortfolioFounderRequest, answers: Record<string, unknown>) => {
    if (!request.questionnaire) return;
    const currentDraft = questionnaireDrafts[request.id]?.answers ?? {};
    if (areQuestionnaireAnswerMapsEqual(currentDraft, answers)) {
      setQuestionnaireSaveState("saved");
      return;
    }

    const draft = await founderEditing.saveQuestionnaireDraft({
      requestId: request.id,
      answers,
    });
    setQuestionnaireDrafts((current) => {
      const next = { ...current };
      if (draft) {
        next[request.id] = {
          answers: draft.answers,
          updatedAt: draft.updatedAt,
        };
      } else {
        delete next[request.id];
      }
      return next;
    });
    setQuestionnaireSaveState("saved");
  };

  const queueQuestionnaireDraftSave = (request: PortfolioFounderRequest, answers: Record<string, unknown>) => {
    if (!request.questionnaire) return;
    setQuestionnaireSaveState("saving");
    if (questionnaireSaveTimerRef.current) {
      window.clearTimeout(questionnaireSaveTimerRef.current);
    }
    questionnaireSaveTimerRef.current = window.setTimeout(() => {
      void persistQuestionnaireDraft(request, answers);
    }, 600);
  };

  const flushQuestionnaireDraftSave = () => {
    if (!selectedRequest?.questionnaire) return;
    if (questionnaireSaveTimerRef.current) {
      window.clearTimeout(questionnaireSaveTimerRef.current);
      questionnaireSaveTimerRef.current = null;
    }
    void persistQuestionnaireDraft(selectedRequest, questionnaireAnswers);
  };

  const updateQuestionnaireAnswer = (questionId: string, value: unknown) => {
    setQuestionnaireAnswers((current) => {
      const next = {
        ...current,
        [questionId]: value,
      };
      if (selectedRequest) {
        queueQuestionnaireDraftSave(selectedRequest, next);
      }
      return next;
    });
  };

  const openSubmissionLog = () => {
    setQuestionnaireReceipt(null);
    setExpandedSubmissionIds([]);
    setLogFilter("all");
    setView("submission_log");
  };

  const closeQuestionnaireOverlayToInbox = () => {
    flushQuestionnaireDraftSave();
    setQuestionnaireReceipt(null);
    setView("requests");
    showToast("Saved as draft");
  };

  const openAddContentReferenceFlow = () => {
    setActiveRequestId(null);
    setActiveTrigger("add");
    setView("menu");
  };

  const returnToInboxOrAddContent = () => {
    if (activeTrigger === "notifications" || selectedRequest || requestInbox.length > 0) {
      setActiveTrigger("notifications");
      setView("requests");
      return;
    }

    openAddContentReferenceFlow();
  };

  const resetCaptureFlowState = () => {
    setCaptureStage("capture");
    setCapturePreviewDirective(null);
    setDraftPreview(null);
    setShowSecondaryTargets(false);
    setSubmittedDraftText("");
  };

  const handleVisibilityScopeChange = (nextScope: PortfolioContextVisibilityScope) => {
    setVisibilityScope(nextScope);
    if (nextScope !== "publishable_to_portal") {
      setSaveDocumentToPortal(false);
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setSaveDocumentToPortal(true);
  };

  const resetComposerState = () => {
    resetCaptureFlowState();
    setText("");
    setFileRef("");
    setSelectedFile(null);
    setKind("text");
    setVisibilityScope("publishable_to_portal");
    setDocumentTargetWidgetId("");
    setQuestionnaireAnswers({});
    setQuestionnaireSaveState("saved");
    setQuestionnaireReceipt(null);
    setUpdateTemplateKey(null);
    setSaveDocumentToPortal(true);
    setActiveRequestId(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openComposer = () => {
    setActiveTrigger("add");
    setView("menu");
    setOpen(true);
  };

  const openNotifications = () => {
    setQuestionnaireReceipt(null);
    setActiveTrigger("notifications");
    setView(notificationTargetView);
    setOpen(true);
  };

  const closeComposer = () => {
    if (selectedRequest?.questionnaire) {
      flushQuestionnaireDraftSave();
    }
    resetCaptureFlowState();
    setQuestionnaireReceipt(null);
    setQuestionnaireSaveState("saved");
    if (questionnaireSaveTimerRef.current) {
      window.clearTimeout(questionnaireSaveTimerRef.current);
      questionnaireSaveTimerRef.current = null;
    }
    setActiveTrigger("add");
    setOpen(false);
  };

  const openManualComposer = (nextKind: PortfolioContextSubmissionKind) => {
    resetCaptureFlowState();
    setActiveRequestId(null);
    setKind(nextKind);
    setVisibilityScope(buildDefaultVisibilityScope(nextKind));
    setText("");
    setFileRef("");
    setSelectedFile(null);
    setDocumentTargetWidgetId("");
    setQuestionnaireAnswers({});
    setUpdateTemplateKey(null);
    setSaveDocumentToPortal(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setView("compose");
  };

  const openRequestComposer = (request: PortfolioFounderRequest) => {
    resetCaptureFlowState();
    setActiveRequestId(request.id);
    setKind(request.suggestedKind);
    setVisibilityScope(buildDefaultVisibilityScope(request.suggestedKind));
    setText("");
    setFileRef("");
    setSelectedFile(null);
    setDocumentTargetWidgetId(request.targetWidgetId ?? "");
    setQuestionnaireAnswers(questionnaireDrafts[request.id]?.answers ?? buildQuestionnaireAnswerDraft(request));
    setQuestionnaireSaveState("saved");
    setQuestionnaireReceipt(null);
    setUpdateTemplateKey(null);
    setSaveDocumentToPortal(request.suggestedVisibilityScope === "publishable_to_portal");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    setView(request.status === "review_needed" ? "review" : "compose");
    void founderEditing.markRequestOpened({ requestId: request.id });
  };

  const applyUpdateTemplate = (nextTemplateKey: FounderUpdateTemplateKey) => {
    const nextTemplate = getFounderUpdateTemplate(nextTemplateKey);
    setUpdateTemplateKey(nextTemplateKey);
    if (!nextTemplate) return;
    if (text.trim().length === 0) {
      setText(nextTemplate.scaffold);
    }
  };

  const buildCaptureRequestMetadata = (nextDirective: CapturePreviewDirective) => {
    const metadata: Record<string, unknown> = selectedRequest
      ? {
          requestId: selectedRequest.id,
          campaignId: selectedRequest.campaignId,
          requestPurpose: selectedRequest.purpose,
          requestTitle: selectedRequest.title,
          requestEventType: selectedRequest.requestEventType,
        }
      : {};

    if (nextDirective) {
      metadata.previewDirective = nextDirective;
    }

    return Object.keys(metadata).length > 0 ? metadata : undefined;
  };

  const resolveCaptureTargetWidgetId = () => (
    selectedRequest?.targetWidgetId && isAiEnrichmentWidgetId(selectedRequest.targetWidgetId)
      ? selectedRequest.targetWidgetId
      : null
  );

  const requestCapturePreview = async (nextDirective: CapturePreviewDirective) => {
    if (!isCaptureFirstFlow) return false;

    const captureKind = kind as Extract<PortfolioContextSubmissionKind, "text" | "context">;
    const trimmedText = (submittedDraftText || text).trim();
    if (!trimmedText) return false;

    const previousStage = captureStage;
    const previousDirective = capturePreviewDirective;
    setSubmittedDraftText(trimmedText);
    setCaptureStage("digesting");

    const preview = await founderEditing.previewContextNote({
      kind: captureKind,
      text: trimmedText,
      metadata: buildCaptureRequestMetadata(nextDirective),
      widgetId: resolveCaptureTargetWidgetId(),
    });

    if (!preview) {
      setCaptureStage(previousStage === "refine" ? "refine" : "capture");
      setCapturePreviewDirective(previousDirective);
      return false;
    }

    setCapturePreviewDirective(nextDirective);
    setDraftPreview(preview);
    setShowSecondaryTargets(false);
    setVisibilityScope(preview.suggestedVisibilityScope);
    setCaptureStage("refine");
    return true;
  };

  const submitContext = async () => {
    if (selectedQuestionnaire && selectedRequest) {
      if (!canSubmitQuestionnaire || founderEditing.aiPending) return;

      const response = await founderEditing.submitQuestionnaire({
        requestId: selectedRequest.id,
        answers: questionnaireAnswers,
        successMessage: "Questionnaire saved.",
      });
      if (!response) return;

      if (questionnaireSaveTimerRef.current) {
        window.clearTimeout(questionnaireSaveTimerRef.current);
        questionnaireSaveTimerRef.current = null;
      }
      setQuestionnaireDrafts((current) => {
        const next = { ...current };
        delete next[selectedRequest.id];
        return next;
      });
      setQuestionnaireReceipt({
        responseId: response.id,
        requestTitle: selectedRequest.title,
        submittedAt: response.submittedAt,
        answeredCount: selectedQuestionnaireAnsweredCount,
        totalCount: selectedQuestionnaireTotalCount,
      });
      setQuestionnaireSaveState("saved");
      showToast("Submitted to BFN team");
      return;
    }

    if (!canSubmit || founderEditing.aiPending) return;

    const requestMetadata = selectedRequest
      ? {
          requestId: selectedRequest.id,
          campaignId: selectedRequest.campaignId,
          requestPurpose: selectedRequest.purpose,
          requestTitle: selectedRequest.title,
          requestEventType: selectedRequest.requestEventType,
        }
      : {};
    const requestTargetWidgetId = resolveCaptureTargetWidgetId();

    if (isCaptureFirstFlow) {
      const captureKind = kind as Extract<PortfolioContextSubmissionKind, "text" | "context">;

      if (captureStage === "refine") {
        if (!draftPreview) return;

        const proposal = await founderEditing.finalizeContextNote({
          kind: captureKind,
          draftEnvelope: draftPreview.draftEnvelope,
          visibilityScope,
          successMessage: allowsPortalPublishing
            ? "AI proposal ready for review."
            : undefined,
        });

        if (!proposal) return;

        resetComposerState();
        if (allowsPortalPublishing) {
          setView("review");
          return;
        }

        returnToInboxOrAddContent();
        return;
      }

      const captured = await requestCapturePreview(capturePreviewDirective);
      if (!captured) return;
      return;
    }

    let resolvedFileRef = kind === "document" ? (fileRef.trim() || null) : null;
    let uploadedDocument: Awaited<ReturnType<typeof founderEditing.uploadContextDocument>> = null;

    if (allowsDirectDocumentUpload && selectedFile) {
      uploadedDocument = await founderEditing.uploadContextDocument({
        file: selectedFile,
        saveToDocuments: saveDocumentToPortal,
      });
      if (!uploadedDocument) return;
      resolvedFileRef = uploadedDocument.fileRef;
    }

    const targetWidgetId = kind === "document"
      ? (documentTargetWidgetId || null)
      : requestTargetWidgetId
        ? requestTargetWidgetId
        : kind === "update" && selectedUpdateTemplate?.suggestedWidgetId && isAiEnrichmentWidgetId(selectedUpdateTemplate.suggestedWidgetId)
        ? selectedUpdateTemplate.suggestedWidgetId
        : null;
    const documentMetadata = kind === "document" ? {
      ...(uploadedDocument?.fileName
        ? {
            fileName: uploadedDocument.fileName,
          }
        : {}),
      ...(uploadedDocument?.contentType
        ? {
            contentType: uploadedDocument.contentType,
          }
        : {}),
      ...(uploadedDocument?.storagePath
        ? {
            storagePath: uploadedDocument.storagePath,
          }
        : {}),
      ...(uploadedDocument?.documentClassification
        ? {
            documentClassification: uploadedDocument.documentClassification,
            documentClassificationLabel: uploadedDocument.documentClassificationLabel,
            savedBucket: uploadedDocument.savedBucket,
            savedToDocuments: uploadedDocument.savedToDocuments,
          }
        : {}),
    } : {};
    const metadata = {
      ...requestMetadata,
      ...(kind === "update" && selectedUpdateTemplate
        ? {
            updateTemplateKey: selectedUpdateTemplate.key,
          }
        : {}),
      ...documentMetadata,
    };

    const proposal = await founderEditing.submitContext({
      kind,
      text: text.trim() || null,
      fileRef: resolvedFileRef,
      visibilityScope,
      metadata: Object.keys(metadata).length > 0 ? metadata : undefined,
      widgetId: targetWidgetId,
      successMessage: allowsPortalPublishing
        ? "AI proposal ready for review."
        : undefined,
    });

    if (!proposal) return;

    resetComposerState();
    if (allowsPortalPublishing) {
      setView("review");
      return;
    }

    returnToInboxOrAddContent();
  };

  const shouldRenderPathwaiNotificationFlow = open
    && activeTrigger === "notifications"
    && (
      activeView === "requests"
      || activeView === "submission_log"
      || (activeView === "compose" && Boolean(selectedQuestionnaire))
    );

  return {
    aiPending: founderEditing.aiPending,
    activeTrigger,
    activeView,
    allowsPortalPublishing,
    canSubmit,
    canSubmitQuestionnaire,
    canUseComposer,
    capturePreviewDirective,
    captureStage,
    changeTimeline,
    closeComposer,
    closeQuestionnaireOverlayToInbox,
    composerLoading,
    documentTargetOptions,
    documentTargetWidgetId,
    draftPreview,
    expandedSubmissionIds,
    expandedTimelineSourceIds,
    fileInputRef,
    fileRef,
    filteredQuestionnaireSubmissionLog,
    founderLabel,
    handleVisibilityScopeChange,
    hasNotificationTrigger,
    hasPendingProposal,
    isCaptureFirstFlow,
    kind,
    logFilter,
    notificationBadgeCount,
    notificationTriggerLabel,
    open,
    openAddContentReferenceFlow,
    openComposer,
    openManualComposer,
    openNotifications,
    openRequestComposer,
    openSubmissionLog,
    panelWidth,
    pathwaiAwaitingRequests,
    pathwaiOverlayRef,
    popoverRef,
    questionnaireAnswers,
    questionnaireDraftLogEntries,
    questionnaireReceipt,
    questionnaireSaveState,
    questionnaireSubmissionLog,
    requestCapturePreview,
    requestInbox,
    requestedSnapshotCount,
    resetCaptureFlowState,
    returnToInboxOrAddContent,
    saveDocumentToPortal,
    selectedFile,
    selectedQuestionnaire,
    selectedQuestionnaireAnsweredCount,
    selectedQuestionnaireProgressPercent,
    selectedQuestionnaireRequiredRemaining,
    selectedQuestionnaireTotalCount,
    selectedRequest,
    selectedUpdateTemplate,
    setActiveTrigger,
    setDocumentTargetWidgetId,
    setExpandedSubmissionIds,
    setExpandedTimelineSourceIds,
    setFileRef,
    setLogFilter,
    setQuestionnaireReceipt,
    setSaveDocumentToPortal,
    setSelectedFile,
    setShowSecondaryTargets,
    setText,
    setView,
    shouldRenderPathwaiNotificationFlow,
    showSecondaryTargets,
    statusMessage: founderEditing.statusMessage,
    submittedDraftText,
    submitContext,
    text,
    toastMessage,
    uploadProgress: founderEditing.uploadProgress,
    updateQuestionnaireAnswer,
    updateTemplateKey,
    applyUpdateTemplate,
    visibilityOptions,
    visibilityScope,
  };
}

export type EditorialControlController = ReturnType<typeof useEditorialControlController>;
