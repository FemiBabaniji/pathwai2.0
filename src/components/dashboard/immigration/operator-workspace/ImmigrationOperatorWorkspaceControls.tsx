"use client";

import type React from "react";
import { useEffect, useState } from "react";
import {
  PathwaiFrame,
  PathwaiKicker,
  PathwaiTag,
} from "@/components/pathwai";
import {
  MatterFormGenerationDrawer,
  type MatterFormBrowserExtensionPairingState,
  type MatterFormGenerationSubmitOptions,
} from "@/components/immigration/smart-intakes/MatterFormGenerationDrawer";
import type { BrowserExtensionPairStartResponse } from "@/lib/immigration/browser-extension/types";
import { ImmigrationOperatorClientIntake } from "./ImmigrationOperatorClientIntake";
import { bfnPathwaiStyle } from "@/lib/design-system/pathwai/bfn";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import type {
  SmartIntakeMatterFormGenerationDetail,
  SmartIntakeMatterGeneratedArtifactSummary,
  SmartIntakeMatterFormReadinessSummary,
} from "@/lib/immigration/smart-intakes/types";
import type {
  ImmigrationCaseBlueprintSummary,
  ImmigrationWorkspaceDocumentSummary,
  ImmigrationWorkspaceNoteSummary,
  ImmigrationWorkspacePublicSnapshot,
  ImmigrationWorkspaceQuestion,
  ImmigrationWorkspaceRequestSurfaceType,
  ImmigrationWorkspaceStageKey,
} from "@/lib/immigration/workspace/types";

const theme = bfnPathwaiStyle;

type WorkspaceData = ImmigrationWorkspacePublicSnapshot["workspace"];

type QuestionDraft = {
  id: string;
  label: string;
  type: ImmigrationWorkspaceQuestion["type"];
  required: boolean;
  helpText: string;
  optionsText: string;
};

type AttachmentDraft = {
  id: string;
  label: string;
  href: string;
  meta: string;
};

type ImmigrationOperatorWorkspaceControlsProps = {
  portalId: string | null;
  workspace: WorkspaceData;
  availableBlueprints: readonly ImmigrationCaseBlueprintSummary[];
};

function formatDate(value: string | null | undefined, mode: "date" | "dateTime" = "date") {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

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

function buildQuestionDraft(index = 0): QuestionDraft {
  return {
    id: `question-${index + 1}`,
    label: "",
    type: "text",
    required: true,
    helpText: "",
    optionsText: "",
  };
}

function buildAttachmentDraft(index = 0): AttachmentDraft {
  return {
    id: `attachment-${index + 1}`,
    label: "",
    href: "",
    meta: "",
  };
}

const fieldLabelStyle = {
  color: theme.palette.textSoft,
  ...T.monoLabel,
} satisfies React.CSSProperties;

const inputStyle = {
  width: "100%",
  borderRadius: 14,
  border: `1px solid ${theme.border.subtle}`,
  background: "#fff",
  color: theme.palette.text,
  padding: "12px 14px",
  ...T.pageSummary,
} satisfies React.CSSProperties;

const sectionCardStyle = {
  padding: 18,
  display: "grid",
  gap: 14,
} satisfies React.CSSProperties;

export function ImmigrationOperatorWorkspaceControls(props: ImmigrationOperatorWorkspaceControlsProps) {
  const activeStage = props.workspace.stageCatalog.find((stage) => stage.status === "active") ?? props.workspace.stageCatalog[0] ?? null;
  const requestGroups = props.workspace.requestGroups ?? [];
  const notes = props.workspace.notes ?? [];
  const smartIntakeRequests = props.workspace.requests.filter((request) => Boolean(request.smartIntake));
  const documentRequests = props.workspace.requests.filter((request) => request.kind === "document_upload");

  const [surfaceType, setSurfaceType] = useState<ImmigrationWorkspaceRequestSurfaceType>("form");
  const [stageKey, setStageKey] = useState<ImmigrationWorkspaceStageKey>(activeStage?.key ?? props.workspace.matter.currentStage);
  const [requestGroupMode, setRequestGroupMode] = useState<"existing" | "new">(requestGroups.length > 0 ? "existing" : "new");
  const [requestGroupId, setRequestGroupId] = useState(requestGroups[0]?.id ?? "");
  const [requestGroupTitle, setRequestGroupTitle] = useState("");
  const [requestGroupDescription, setRequestGroupDescription] = useState("");
  const [personId, setPersonId] = useState(props.workspace.people[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("normal");
  const [blocking, setBlocking] = useState(true);
  const [dueAt, setDueAt] = useState("");
  const [infoKind, setInfoKind] = useState<"clarification" | "confirmation" | "payment">("clarification");
  const [questionnaireTitle, setQuestionnaireTitle] = useState("");
  const [questionnaireDescription, setQuestionnaireDescription] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([buildQuestionDraft(0)]);
  const [documentLabel, setDocumentLabel] = useState("");
  const [documentClass, setDocumentClass] = useState("supporting_document");
  const [acceptedTypes, setAcceptedTypes] = useState("pdf,jpg,jpeg,png");
  const [maxFiles, setMaxFiles] = useState("2");
  const [infoBody, setInfoBody] = useState("");
  const [acknowledgementLabel, setAcknowledgementLabel] = useState("Acknowledge");
  const [acknowledgeRequired, setAcknowledgeRequired] = useState(true);
  const [attachments, setAttachments] = useState<AttachmentDraft[]>([buildAttachmentDraft(0)]);
  const [requestFeedback, setRequestFeedback] = useState<string | null>(null);
  const [noteFeedback, setNoteFeedback] = useState<string | null>(null);
  const [smartIntakeFeedback, setSmartIntakeFeedback] = useState<string | null>(null);
  const [smartIntakeBusyRequestId, setSmartIntakeBusyRequestId] = useState<string | null>(null);
  const [pendingRequest, setPendingRequest] = useState(false);
  const [pendingNote, setPendingNote] = useState(false);
  const [noteBody, setNoteBody] = useState("");
  const [notePinned, setNotePinned] = useState(false);
  const [consultantDocumentRequestId, setConsultantDocumentRequestId] = useState(documentRequests[0]?.id ?? "");
  const [consultantDocumentPersonId, setConsultantDocumentPersonId] = useState(props.workspace.people[0]?.id ?? "");
  const [consultantDocumentStageKey, setConsultantDocumentStageKey] = useState<ImmigrationWorkspaceStageKey>(activeStage?.key ?? props.workspace.matter.currentStage);
  const [consultantDocumentLabel, setConsultantDocumentLabel] = useState("");
  const [consultantDocumentClass, setConsultantDocumentClass] = useState("supporting_document");
  const [consultantDocumentFile, setConsultantDocumentFile] = useState<File | null>(null);
  const [documentFeedback, setDocumentFeedback] = useState<string | null>(null);
  const [pendingDocumentUpload, setPendingDocumentUpload] = useState(false);
  const [pendingDocumentReviewId, setPendingDocumentReviewId] = useState<string | null>(null);
  const [consultantDocumentEdits, setConsultantDocumentEdits] = useState<Record<string, Record<string, string>>>({});
  const [formGenerationDrawerOpen, setFormGenerationDrawerOpen] = useState(false);
  const [formGenerationForms, setFormGenerationForms] = useState<readonly SmartIntakeMatterFormReadinessSummary[]>([]);
  const [selectedGeneratedFormId, setSelectedGeneratedFormId] = useState<string | null>(null);
  const [selectedGeneratedFormDetail, setSelectedGeneratedFormDetail] = useState<SmartIntakeMatterFormGenerationDetail | null>(null);
  const [formGenerationFeedback, setFormGenerationFeedback] = useState<string | null>(null);
  const [formGenerationBusyKey, setFormGenerationBusyKey] = useState<string | null>(null);
  const [formGenerationConnectBusyOutputId, setFormGenerationConnectBusyOutputId] = useState<string | null>(null);
  const [formGenerationDrafts, setFormGenerationDrafts] = useState<Record<string, string>>({});
  const [browserExtensionPairing, setBrowserExtensionPairing] = useState<MatterFormBrowserExtensionPairingState | null>(null);
  const [browserExtensionPairingBusy, setBrowserExtensionPairingBusy] = useState(false);

  const selectedGroup = requestGroups.find((group) => group.id === requestGroupId) ?? null;
  const selectedDocumentRequest = documentRequests.find((request) => request.id === consultantDocumentRequestId) ?? null;

  useEffect(() => {
    setConsultantDocumentEdits({});
  }, [props.workspace.documents]);

  useEffect(() => {
    setBrowserExtensionPairing(null);
  }, [props.portalId]);

  const reloadWorkspace = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  const loadFormGenerationForms = async () => {
    if (!props.portalId) {
      throw new Error("Choose a matter before generating forms.");
    }

    const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/form-generation`);
    const payload = await response.json().catch(() => ({})) as {
      error?: string;
      forms?: SmartIntakeMatterFormReadinessSummary[];
    };
    if (!response.ok) {
      throw new Error(payload.error || "Failed to load form readiness.");
    }

    setFormGenerationForms(payload.forms ?? []);
    return payload.forms ?? [];
  };

  const loadFormGenerationDetail = async (formTemplateVersionId: string) => {
    if (!props.portalId) {
      throw new Error("Choose a matter before opening form readiness.");
    }

    const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/form-generation/${formTemplateVersionId}`);
    const payload = await response.json().catch(() => ({})) as {
      error?: string;
      detail?: SmartIntakeMatterFormGenerationDetail | null;
    };
    if (!response.ok) {
      throw new Error(payload.error || "Failed to load form detail.");
    }

    setSelectedGeneratedFormId(formTemplateVersionId);
    setSelectedGeneratedFormDetail(payload.detail ?? null);
    setFormGenerationDrafts({});
    return payload.detail ?? null;
  };

  const refreshFormGenerationState = async (formTemplateVersionId: string | null) => {
    const forms = await loadFormGenerationForms();
    if (formTemplateVersionId) {
      const exists = forms.some((form) => form.formTemplateVersionId === formTemplateVersionId);
      if (exists) {
        await loadFormGenerationDetail(formTemplateVersionId);
        return;
      }
    }

    setSelectedGeneratedFormId(null);
    setSelectedGeneratedFormDetail(null);
    setFormGenerationDrafts({});
  };

  const openFormGenerationDrawer = async () => {
    setFormGenerationDrawerOpen(true);
    setFormGenerationFeedback(null);
    setFormGenerationBusyKey("load:forms");
    try {
      const forms = await loadFormGenerationForms();
      if (forms.length === 1) {
        await loadFormGenerationDetail(forms[0].formTemplateVersionId);
      } else {
        setSelectedGeneratedFormId(null);
        setSelectedGeneratedFormDetail(null);
      }
    } catch (error) {
      setFormGenerationFeedback(error instanceof Error ? error.message : "Failed to open form generation.");
    } finally {
      setFormGenerationBusyKey(null);
    }
  };

  const closeFormGenerationDrawer = () => {
    setFormGenerationDrawerOpen(false);
    setSelectedGeneratedFormId(null);
    setSelectedGeneratedFormDetail(null);
    setFormGenerationDrafts({});
    setFormGenerationFeedback(null);
    setBrowserExtensionPairing(null);
  };

  const selectGeneratedForm = async (formTemplateVersionId: string) => {
    setFormGenerationBusyKey(`detail:${formTemplateVersionId}`);
    setFormGenerationFeedback(null);
    try {
      await loadFormGenerationDetail(formTemplateVersionId);
    } catch (error) {
      setFormGenerationFeedback(error instanceof Error ? error.message : "Failed to load form detail.");
    } finally {
      setFormGenerationBusyKey(null);
    }
  };

  const setFormGenerationDraftValue = (canonicalPath: string, value: string) => {
    setFormGenerationDrafts((current) => ({
      ...current,
      [canonicalPath]: value,
    }));
  };

  const resetFormGenerationDraftValue = (canonicalPath: string) => {
    setFormGenerationDrafts((current) => {
      const next = { ...current };
      delete next[canonicalPath];
      return next;
    });
  };

  const submitGeneratedFormAction = async (
    action: "generate" | "request_missing" | "save_operator_answers" | "process_documents",
    options?: MatterFormGenerationSubmitOptions,
  ) => {
    if (!props.portalId || !selectedGeneratedFormId || !selectedGeneratedFormDetail) {
      setFormGenerationFeedback("Select a form before running generation actions.");
      return;
    }

    setFormGenerationBusyKey(action);
    setFormGenerationFeedback(null);

    const answers = action === "save_operator_answers"
      ? selectedGeneratedFormDetail.allFields
          .flatMap((field) => {
            if (!Object.prototype.hasOwnProperty.call(formGenerationDrafts, field.canonicalPath)) {
              return [];
            }

            const nextValue = formGenerationDrafts[field.canonicalPath] ?? "";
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

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/form-generation/${selectedGeneratedFormId}`, {
        method: "POST",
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
        error?: string;
        requestId?: string;
        renderRunId?: string;
        documentCount?: number;
        contextDocumentCount?: number;
        contextChunkCount?: number;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to update form generation.");
      }

      if (action === "save_operator_answers") {
        setFormGenerationDrafts({});
        setFormGenerationFeedback("Saved operator answers into the matter bank.");
      } else if (action === "request_missing") {
        setFormGenerationFeedback(payload.requestId
          ? `Sent targeted Smart Intake follow-up ${payload.requestId}.`
          : "Sent a targeted Smart Intake follow-up.");
      } else if (action === "process_documents") {
        const documentCount = typeof payload.documentCount === "number" ? payload.documentCount : null;
        const contextDocumentCount = typeof payload.contextDocumentCount === "number" ? payload.contextDocumentCount : null;
        const contextChunkCount = typeof payload.contextChunkCount === "number" ? payload.contextChunkCount : null;
        setFormGenerationFeedback(
          documentCount !== null
            ? `Reprocessed ${documentCount} document${documentCount === 1 ? "" : "s"}${contextDocumentCount && contextDocumentCount > 0 ? `, refreshed AI context for ${contextDocumentCount} file${contextDocumentCount === 1 ? "" : "s"}` : ""}${contextChunkCount && contextChunkCount > 0 ? `, and indexed ${contextChunkCount} chunk${contextChunkCount === 1 ? "" : "s"}` : ""}.`
            : "Reprocessed matter documents for this form.",
        );
      } else {
        setFormGenerationFeedback(payload.renderRunId
          ? `Queued PDF generation run ${payload.renderRunId}.`
          : "Queued PDF generation.");
      }

      await refreshFormGenerationState(selectedGeneratedFormId);
    } catch (error) {
      setFormGenerationFeedback(error instanceof Error ? error.message : "Failed to update form generation.");
    } finally {
      setFormGenerationBusyKey(null);
    }
  };

  const connectGeneratedDocumentToServer = async (entry: SmartIntakeMatterGeneratedArtifactSummary) => {
    if (!props.portalId || !entry.pdfOutputId) {
      setFormGenerationFeedback("This generated PDF is not available for server connection yet.");
      return;
    }

    setFormGenerationConnectBusyOutputId(entry.pdfOutputId);
    setFormGenerationFeedback(null);
    setBrowserExtensionPairing(null);

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/form-generation/${entry.formTemplateVersionId}/artifacts/${entry.pdfOutputId}/connect`, {
        method: "POST",
      });

      const payload = await response.json().catch(() => ({})) as {
        error?: string;
        fileName?: string;
      };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to connect generated PDF to the server.");
      }

      setFormGenerationFeedback(`Connected ${payload.fileName ?? entry.pdfFileName ?? "generated PDF"} to the server for the browser extension.`);
      await refreshFormGenerationState(entry.formTemplateVersionId);
    } catch (error) {
      setFormGenerationFeedback(error instanceof Error ? error.message : "Failed to connect generated PDF to the server.");
    } finally {
      setFormGenerationConnectBusyOutputId(null);
    }
  };

  const startBrowserExtensionPairing = async () => {
    if (!props.portalId) {
      setFormGenerationFeedback("Choose a matter before starting browser extension pairing.");
      return;
    }

    if (!formGenerationDrawerOpen) {
      await openFormGenerationDrawer();
    }

    setBrowserExtensionPairingBusy(true);
    setFormGenerationFeedback(null);

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/browser-extension/pair`, {
        method: "POST",
      });
      const payload = await response.json().catch(() => ({})) as Partial<BrowserExtensionPairStartResponse> & { error?: string };
      if (!response.ok || !payload.pairingCode || !payload.pairingExpiresAt) {
        throw new Error(payload.error || "Failed to start browser extension pairing.");
      }

      const appOrigin = typeof window !== "undefined" ? window.location.origin : "";
      setBrowserExtensionPairing({
        pairingCode: payload.pairingCode,
        pairingPayload: appOrigin ? `${appOrigin}::${payload.pairingCode}` : payload.pairingCode,
        pairingExpiresAt: payload.pairingExpiresAt,
      });
      setFormGenerationFeedback(`Pairing ready. Paste ${payload.pairingCode} into the extension.`);
    } catch (error) {
      setFormGenerationFeedback(error instanceof Error ? error.message : "Failed to start browser extension pairing.");
    } finally {
      setBrowserExtensionPairingBusy(false);
    }
  };

  const submitSmartIntakeAction = async (requestId: string, action: "queue_generation" | "rebase_form_versions") => {
    if (!props.portalId) {
      setSmartIntakeFeedback("Choose a matter before changing Smart Intake generation.");
      return;
    }

    setSmartIntakeBusyRequestId(requestId);
    setSmartIntakeFeedback(null);

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/smart-intakes/${requestId}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({ action }),
      });

      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to update Smart Intake generation.");
      }

      reloadWorkspace();
    } catch (error) {
      setSmartIntakeFeedback(error instanceof Error ? error.message : "Failed to update Smart Intake generation.");
    } finally {
      setSmartIntakeBusyRequestId(null);
    }
  };

  const submitRequest = async () => {
    if (!props.portalId) {
      setRequestFeedback("Choose a matter before creating requests.");
      return;
    }

    setPendingRequest(true);
    setRequestFeedback(null);

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/requests`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          surfaceType,
          stageKey,
          requestGroupId: requestGroupMode === "existing" ? requestGroupId || null : null,
          requestGroupTitle: requestGroupMode === "new" ? requestGroupTitle || null : null,
          requestGroupDescription: requestGroupMode === "new" ? requestGroupDescription || null : null,
          personId: personId || null,
          title,
          description,
          priority,
          blocking,
          dueAt: dueAt || null,
          infoKind,
          questionnaireTemplate: surfaceType === "form"
            ? {
                title: questionnaireTitle || title,
                description: questionnaireDescription || description,
                questions: questions.map((question) => ({
                  id: question.id,
                  label: question.label,
                  type: question.type,
                  required: question.required,
                  helpText: question.helpText || null,
                  options: question.type === "single_select"
                    ? question.optionsText
                        .split(",")
                        .map((option) => option.trim())
                        .filter(Boolean)
                        .map((option, index) => ({
                          id: `${question.id}-option-${index + 1}`,
                          label: option,
                        }))
                    : [],
                })),
              }
            : null,
          documentRequirement: surfaceType === "documents"
            ? {
                label: documentLabel || title,
                documentClass,
                acceptedTypes: acceptedTypes.split(",").map((entry) => entry.trim()).filter(Boolean),
                maxFiles: Number.parseInt(maxFiles, 10) || null,
              }
            : null,
          infoRequest: surfaceType === "info"
            ? {
                body: infoBody || description,
                acknowledgementLabel,
                acknowledgeRequired,
                attachments: attachments
                  .filter((attachment) => attachment.label.trim().length > 0)
                  .map((attachment) => ({
                    id: attachment.id,
                    label: attachment.label,
                    href: attachment.href || null,
                    meta: attachment.meta || null,
                  })),
              }
            : null,
        }),
      });

      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to create request.");
      }

      reloadWorkspace();
    } catch (error) {
      setRequestFeedback(error instanceof Error ? error.message : "Failed to create request.");
    } finally {
      setPendingRequest(false);
    }
  };

  const submitNote = async () => {
    if (!props.portalId) {
      setNoteFeedback("Choose a matter before sending consultant notes.");
      return;
    }

    setPendingNote(true);
    setNoteFeedback(null);

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/notes`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          body: noteBody,
          pinned: notePinned,
        }),
      });

      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to save consultant note.");
      }

      reloadWorkspace();
    } catch (error) {
      setNoteFeedback(error instanceof Error ? error.message : "Failed to save consultant note.");
    } finally {
      setPendingNote(false);
    }
  };

  const submitConsultantDocumentUpload = async () => {
    if (!props.portalId) {
      setDocumentFeedback("Choose a matter before uploading consultant documents.");
      return;
    }

    if (!consultantDocumentFile) {
      setDocumentFeedback("Choose a document file to upload.");
      return;
    }

    setPendingDocumentUpload(true);
    setDocumentFeedback(null);

    try {
      const formData = new FormData();
      formData.set("file", consultantDocumentFile);
      if (consultantDocumentRequestId) formData.set("requestId", consultantDocumentRequestId);
      if (consultantDocumentPersonId) formData.set("personId", consultantDocumentPersonId);
      if (consultantDocumentStageKey) formData.set("stageKey", consultantDocumentStageKey);
      if (consultantDocumentLabel.trim()) formData.set("label", consultantDocumentLabel.trim());
      if (consultantDocumentClass.trim()) formData.set("classification", consultantDocumentClass.trim());

      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/documents`, {
        method: "POST",
        body: formData,
      });

      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to upload consultant document.");
      }

      setConsultantDocumentFile(null);
      setConsultantDocumentLabel("");
      reloadWorkspace();
    } catch (error) {
      setDocumentFeedback(error instanceof Error ? error.message : "Failed to upload consultant document.");
    } finally {
      setPendingDocumentUpload(false);
    }
  };

  const setConsultantDocumentEditValue = (documentId: string, canonicalPath: string, value: string) => {
    setConsultantDocumentEdits((current) => ({
      ...current,
      [documentId]: {
        ...(current[documentId] ?? {}),
        [canonicalPath]: value,
      },
    }));
  };

  const resetConsultantDocumentEditValue = (documentId: string, canonicalPath: string) => {
    setConsultantDocumentEdits((current) => {
      const nextDocumentEdits = { ...(current[documentId] ?? {}) };
      delete nextDocumentEdits[canonicalPath];

      if (Object.keys(nextDocumentEdits).length === 0) {
        const nextState = { ...current };
        delete nextState[documentId];
        return nextState;
      }

      return {
        ...current,
        [documentId]: nextDocumentEdits,
      };
    });
  };

  const buildEditedCanonicalAnswersForDocument = (document: ImmigrationWorkspaceDocumentSummary) => {
    const edits = consultantDocumentEdits[document.id] ?? {};
    return (document.canonicalAnswerPreview ?? [])
      .flatMap((entry) => {
        if (!Object.prototype.hasOwnProperty.call(edits, entry.canonicalPath)) {
          return [];
        }

        const nextValue = edits[entry.canonicalPath] ?? "";
        if (nextValue === entry.displayValue) {
          return [];
        }

        return [{
          canonicalPath: entry.canonicalPath,
          value: nextValue,
        }];
      });
  };

  const submitConsultantDocumentReview = async (document: ImmigrationWorkspaceDocumentSummary, action: "approve" | "needs_follow_up" | "reject") => {
    if (!props.portalId) {
      setDocumentFeedback("Choose a matter before reviewing consultant documents.");
      return;
    }

    setPendingDocumentReviewId(document.id);
    setDocumentFeedback(null);

    try {
      const response = await fetch(`/api/immigration/operator-workspace/${props.portalId}/documents/${document.id}`, {
        method: "PATCH",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          action,
          editedCanonicalAnswers: buildEditedCanonicalAnswersForDocument(document),
        }),
      });

      const payload = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error || "Failed to review consultant document.");
      }

      reloadWorkspace();
    } catch (error) {
      setDocumentFeedback(error instanceof Error ? error.message : "Failed to review consultant document.");
    } finally {
      setPendingDocumentReviewId(null);
    }
  };

  const formatDocumentConfidence = (value: number | null | undefined) => (
    typeof value === "number" && Number.isFinite(value)
      ? `${Math.round(value * 100)}%`
      : null
  );

  return (
    <div className="grid gap-5">
      <ImmigrationOperatorClientIntake
        stageCatalog={props.workspace.stageCatalog}
        availableBlueprints={props.availableBlueprints}
      />

      {smartIntakeRequests.length > 0 ? (
        <PathwaiFrame tone="surface" style={sectionCardStyle}>
          <PathwaiKicker
            label="Generate & fill forms"
            detail={`${smartIntakeRequests.length} Smart Intake request${smartIntakeRequests.length === 1 ? "" : "s"}`}
            theme={theme}
            detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
          />
          <div className="grid gap-3">
            {smartIntakeRequests.map((request) => {
              const smartIntake = request.smartIntake;
              if (!smartIntake) {
                return null;
              }

              const busy = smartIntakeBusyRequestId === request.id;
              return (
                <div
                  key={request.id}
                  className="grid gap-3 rounded-[18px] border p-4"
                  style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div style={{ color: theme.palette.text, ...T.cardBody }}>{request.title}</div>
                      <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                        {smartIntake.formTemplateVersionIds.length} pinned form version{smartIntake.formTemplateVersionIds.length === 1 ? "" : "s"}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <PathwaiTag tone={smartIntake.status === "flagged" ? "warning" : "neutral"} theme={theme}>
                        Intake {smartIntake.status}
                      </PathwaiTag>
                      <PathwaiTag
                        tone={smartIntake.formGenerationStatus === "ready_with_warnings" || smartIntake.formGenerationStatus === "stale" ? "warning" : smartIntake.formGenerationStatus === "ready" ? "success" : "neutral"}
                        theme={theme}
                      >
                        Forms {smartIntake.formGenerationStatus ?? "not_generated"}
                      </PathwaiTag>
                    </div>
                  </div>
                  <div className="grid gap-2 md:grid-cols-3">
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      Pinned: {smartIntake.formTemplateVersionIds.join(", ") || "None"}
                    </div>
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      Warnings: {smartIntake.latestGenerationWarningCount ?? 0}
                    </div>
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      Current run: {smartIntake.currentGenerationRunId ?? "Not generated"}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitSmartIntakeAction(request.id, "queue_generation")}
                      style={{
                        borderRadius: theme.radius.control,
                        border: `1px solid ${theme.border.subtle}`,
                        background: theme.palette.text,
                        color: "#fff",
                        padding: "10px 14px",
                        ...T.buttonLabel,
                        opacity: busy ? 0.6 : 1,
                      }}
                    >
                      {busy ? "Working..." : "Generate & fill forms"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitSmartIntakeAction(request.id, "rebase_form_versions")}
                      style={{
                        borderRadius: theme.radius.control,
                        border: `1px solid ${theme.border.subtle}`,
                        background: theme.palette.surface,
                        color: theme.palette.text,
                        padding: "10px 14px",
                        ...T.buttonLabel,
                        opacity: busy ? 0.6 : 1,
                      }}
                    >
                      Rebase pinned forms
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          {smartIntakeFeedback ? (
            <div style={{ color: "#9f1239", ...T.pageSummary }}>{smartIntakeFeedback}</div>
          ) : null}
        </PathwaiFrame>
      ) : null}

      <PathwaiFrame tone="surface" style={sectionCardStyle}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <PathwaiKicker
            label="Consultant document intake"
            detail="Upload case documents and review extracted canonical answers"
            theme={theme}
            detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={browserExtensionPairingBusy}
              onClick={() => void startBrowserExtensionPairing()}
              style={{
                borderRadius: theme.radius.control,
                border: `1px solid ${theme.border.subtle}`,
                background: theme.palette.text,
                color: "#fff",
                padding: "10px 14px",
                ...T.buttonLabel,
                opacity: browserExtensionPairingBusy ? 0.6 : 1,
              }}
            >
              {browserExtensionPairingBusy ? "Starting pairing..." : "Pair Chrome extension"}
            </button>
            <button
              type="button"
              disabled={formGenerationBusyKey === "load:forms"}
              onClick={() => void openFormGenerationDrawer()}
              style={{
                borderRadius: theme.radius.control,
                border: `1px solid ${theme.border.subtle}`,
                background: theme.palette.surface,
                color: theme.palette.text,
                padding: "10px 14px",
                ...T.buttonLabel,
                opacity: formGenerationBusyKey === "load:forms" ? 0.6 : 1,
              }}
            >
              {formGenerationBusyKey === "load:forms" ? "Loading forms..." : "Generate document"}
            </button>
          </div>
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <div className="grid gap-4 rounded-[18px] border p-4" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <div>
              <div style={{ color: theme.palette.text, ...T.cardBody }}>Upload on the client&apos;s behalf</div>
              <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                Pull documents into the canonical bank before the client ever opens the intake.
              </div>
            </div>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Linked request</span>
              <select value={consultantDocumentRequestId} onChange={(event) => setConsultantDocumentRequestId(event.currentTarget.value)} style={inputStyle}>
                <option value="">Standalone evidence upload</option>
                {documentRequests.map((request) => (
                  <option key={request.id} value={request.id}>
                    {request.title}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Person scope</span>
              <select value={consultantDocumentPersonId} onChange={(event) => setConsultantDocumentPersonId(event.currentTarget.value)} style={inputStyle}>
                <option value="">Matter-wide</option>
                {props.workspace.people.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.displayName}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Stage</span>
              <select value={consultantDocumentStageKey} onChange={(event) => setConsultantDocumentStageKey(event.currentTarget.value as ImmigrationWorkspaceStageKey)} style={inputStyle}>
                {props.workspace.stageCatalog.map((stage) => (
                  <option key={stage.key} value={stage.key}>{stage.label}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Document label</span>
              <input
                value={consultantDocumentLabel}
                onChange={(event) => setConsultantDocumentLabel(event.currentTarget.value)}
                style={inputStyle}
                placeholder={selectedDocumentRequest?.title ?? "Passport bio page"}
              />
            </label>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Document class</span>
              <select value={consultantDocumentClass} onChange={(event) => setConsultantDocumentClass(event.currentTarget.value)} style={inputStyle}>
                <option value="passport">Passport</option>
                <option value="police_certificate">Police certificate</option>
                <option value="proof_of_funds">Proof of funds</option>
                <option value="supporting_document">Supporting document / resume</option>
              </select>
            </label>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Document file</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(event) => setConsultantDocumentFile(event.currentTarget.files?.[0] ?? null)}
                style={inputStyle}
              />
            </label>
            <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
              Supported: PDF, JPG, JPEG, and PNG. Use supporting document for resumes, CVs, and other evidence. Uploaded files land in review first so consultants can approve extracted answers before the client sees them.
            </div>
            <button
              type="button"
              disabled={pendingDocumentUpload}
              onClick={() => void submitConsultantDocumentUpload()}
              style={{
                borderRadius: theme.radius.control,
                border: `1px solid ${theme.border.subtle}`,
                background: theme.palette.text,
                color: "#fff",
                padding: "12px 16px",
                ...T.buttonLabel,
                opacity: pendingDocumentUpload ? 0.6 : 1,
              }}
            >
              {pendingDocumentUpload ? "Uploading document..." : "Upload consultant document"}
            </button>
          </div>

          <div className="grid gap-3">
            {props.workspace.documents.length > 0 ? props.workspace.documents.map((document: ImmigrationWorkspaceDocumentSummary) => {
              const busy = pendingDocumentReviewId === document.id;
              return (
                <div
                  key={document.id}
                  className="grid gap-3 rounded-[18px] border p-4"
                  style={{ borderColor: theme.border.subtle, background: "#fff" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div style={{ color: theme.palette.text, ...T.cardBody }}>{document.label}</div>
                      <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                        {document.personLabel ?? "Matter-wide"} · {document.classification.replace(/_/g, " ")}
                        {document.requestTitle ? ` · ${document.requestTitle}` : ""}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <PathwaiTag tone={document.reviewStatus === "approved" ? "success" : document.reviewStatus === "review_needed" ? "warning" : "neutral"} theme={theme}>
                        {document.reviewStatus}
                      </PathwaiTag>
                      {document.uploadedVia ? (
                        <PathwaiTag tone="neutral" theme={theme}>
                          {document.uploadedVia}
                        </PathwaiTag>
                      ) : null}
                    </div>
                  </div>
                  <div className="grid gap-2 md:grid-cols-3">
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      File {document.fileName ?? "uploaded file"}
                    </div>
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      Extracted {document.extractedFieldCount ?? 0} canonical field{document.extractedFieldCount === 1 ? "" : "s"}
                    </div>
                    <div style={{ color: theme.palette.textSoft, ...T.pageSummary }}>
                      Confidence {formatDocumentConfidence(document.confidence) ?? "pending"}
                    </div>
                  </div>
                  {document.canonicalAnswerPreview && document.canonicalAnswerPreview.length > 0 ? (
                    <div className="grid gap-2 rounded-[16px] border p-3" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
                      <div style={{ color: theme.palette.text, ...T.pageSummary }}>Edit extracted values before approval</div>
                      <div className="grid gap-2">
                        {document.canonicalAnswerPreview.map((entry) => {
                          const currentValue = consultantDocumentEdits[document.id]?.[entry.canonicalPath] ?? entry.displayValue;
                          const hasPendingEdit = currentValue !== entry.displayValue;
                          return (
                            <div key={`${document.id}:${entry.canonicalPath}`} className="grid gap-2 rounded-[14px] border p-3 md:grid-cols-[minmax(0,190px)_minmax(0,1fr)]" style={{ borderColor: theme.border.subtle, background: "#fff" }}>
                              <div className="grid gap-1">
                                <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>{entry.canonicalPath}</div>
                                <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                                  {formatDocumentConfidence(entry.extractedConfidence) ? `${formatDocumentConfidence(entry.extractedConfidence)} extracted confidence` : "Extracted value"}
                                </div>
                                {entry.editedByConsultant ? (
                                  <PathwaiTag tone="accent" theme={theme}>
                                    consultant edited
                                  </PathwaiTag>
                                ) : null}
                              </div>
                              <div className="grid gap-2">
                                <input
                                  value={currentValue}
                                  onChange={(event) => setConsultantDocumentEditValue(document.id, entry.canonicalPath, event.currentTarget.value)}
                                  style={inputStyle}
                                />
                                <div className="flex flex-wrap items-center gap-2" style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                                  {hasPendingEdit ? (
                                    <span>Will save edited value on review.</span>
                                  ) : entry.editedByConsultant ? (
                                    <span>This field already reflects a consultant edit.</span>
                                  ) : (
                                    <span>Approve to promote this extracted value into the case bank.</span>
                                  )}
                                  {hasPendingEdit ? (
                                    <button
                                      type="button"
                                      onClick={() => resetConsultantDocumentEditValue(document.id, entry.canonicalPath)}
                                      style={{ color: theme.palette.text, ...T.pageSummary }}
                                    >
                                      Reset
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[16px] border border-dashed p-3" style={{ borderColor: theme.border.subtle, color: theme.palette.textMuted, ...T.pageSummary }}>
                      No extracted canonical answers are attached to this document yet. Once extraction lands, approve will promote those answers into the case bank as RCIC-confirmed values.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitConsultantDocumentReview(document, "approve")}
                      style={{
                        borderRadius: theme.radius.control,
                        border: `1px solid ${theme.border.subtle}`,
                        background: theme.palette.text,
                        color: "#fff",
                        padding: "10px 14px",
                        ...T.buttonLabel,
                        opacity: busy ? 0.6 : 1,
                      }}
                    >
                      {busy ? "Working..." : "Approve extraction"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitConsultantDocumentReview(document, "needs_follow_up")}
                      style={{
                        borderRadius: theme.radius.control,
                        border: `1px solid ${theme.border.subtle}`,
                        background: theme.palette.surface,
                        color: theme.palette.text,
                        padding: "10px 14px",
                        ...T.buttonLabel,
                        opacity: busy ? 0.6 : 1,
                      }}
                    >
                      Mark follow-up
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void submitConsultantDocumentReview(document, "reject")}
                      style={{
                        borderRadius: theme.radius.control,
                        border: `1px solid ${theme.border.subtle}`,
                        background: "#fff5f5",
                        color: "#9f1239",
                        padding: "10px 14px",
                        ...T.buttonLabel,
                        opacity: busy ? 0.6 : 1,
                      }}
                    >
                      Reject document
                    </button>
                  </div>
                </div>
              );
            }) : (
              <div className="rounded-[18px] border border-dashed p-4" style={{ borderColor: theme.border.subtle, color: theme.palette.textMuted, ...T.pageSummary }}>
                No consultant-led documents yet. Upload a passport, police certificate, resume, or other supporting PDF here to prefill the canonical bank before you send a client intake.
              </div>
            )}
          </div>
        </div>
        {documentFeedback ? (
          <div style={{ color: "#9f1239", ...T.pageSummary }}>{documentFeedback}</div>
        ) : null}
      </PathwaiFrame>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
        <PathwaiFrame tone="surface" style={{ ...sectionCardStyle, alignSelf: "start" }}>
        <PathwaiKicker
          label="Case request builder"
          detail="Create form, document, or info requests"
          theme={theme}
          detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Surface type</span>
            <select value={surfaceType} onChange={(event) => setSurfaceType(event.currentTarget.value as ImmigrationWorkspaceRequestSurfaceType)} style={inputStyle}>
              <option value="form">Form request</option>
              <option value="documents">Document request</option>
              <option value="info">Info request</option>
            </select>
          </label>
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Stage</span>
            <select value={stageKey} onChange={(event) => setStageKey(event.currentTarget.value as ImmigrationWorkspaceStageKey)} style={inputStyle}>
              {props.workspace.stageCatalog.map((stage) => (
                <option key={stage.key} value={stage.key}>{stage.label}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Requirement group mode</span>
            <select value={requestGroupMode} onChange={(event) => setRequestGroupMode(event.currentTarget.value as "existing" | "new")} style={inputStyle}>
              <option value="existing">Add to existing group</option>
              <option value="new">Create new group</option>
            </select>
          </label>
          {requestGroupMode === "existing" ? (
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Requirement group</span>
              <select value={requestGroupId} onChange={(event) => setRequestGroupId(event.currentTarget.value)} style={inputStyle}>
                {requestGroups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.title} ({group.completion.openCount} open)
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>New group title</span>
              <input value={requestGroupTitle} onChange={(event) => setRequestGroupTitle(event.currentTarget.value)} style={inputStyle} placeholder="Assessment and intake" />
            </label>
          )}
          {requestGroupMode === "new" ? (
            <label className="grid gap-2 md:col-span-2">
              <span style={fieldLabelStyle}>New group description</span>
              <textarea value={requestGroupDescription} onChange={(event) => setRequestGroupDescription(event.currentTarget.value)} rows={3} style={inputStyle} placeholder="Describe what this requirement group is for." />
            </label>
          ) : null}
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Person scope</span>
            <select value={personId} onChange={(event) => setPersonId(event.currentTarget.value)} style={inputStyle}>
              <option value="">Matter-wide</option>
              {props.workspace.people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.displayName}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Priority</span>
            <select value={priority} onChange={(event) => setPriority(event.currentTarget.value)} style={inputStyle}>
              <option value="high">High</option>
              <option value="normal">Normal</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="grid gap-2 md:col-span-2">
            <span style={fieldLabelStyle}>Request title</span>
            <input value={title} onChange={(event) => setTitle(event.currentTarget.value)} style={inputStyle} placeholder="Complete your intake questionnaire" />
          </label>
          <label className="grid gap-2 md:col-span-2">
            <span style={fieldLabelStyle}>Description</span>
            <textarea value={description} onChange={(event) => setDescription(event.currentTarget.value)} rows={3} style={inputStyle} placeholder="Describe what the client needs to do and why it matters." />
          </label>
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Due date</span>
            <input type="date" value={dueAt} onChange={(event) => setDueAt(event.currentTarget.value)} style={inputStyle} />
          </label>
          <label className="flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <input type="checkbox" checked={blocking} onChange={(event) => setBlocking(event.currentTarget.checked)} />
            <span style={{ color: theme.palette.text, ...T.pageSummary }}>Block stage progress until this request is completed</span>
          </label>
        </div>

        {surfaceType === "form" ? (
          <div className="grid gap-4 rounded-[18px] border p-4" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div style={{ color: theme.palette.text, ...T.cardBody }}>Form builder</div>
                <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>Compose the questionnaire the client will answer in the portal.</div>
              </div>
              <PathwaiTag tone="accent" theme={theme}>{questions.length} question{questions.length === 1 ? "" : "s"}</PathwaiTag>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Form title</span>
                <input value={questionnaireTitle} onChange={(event) => setQuestionnaireTitle(event.currentTarget.value)} style={inputStyle} placeholder="Immigration intake questionnaire" />
              </label>
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Form description</span>
                <input value={questionnaireDescription} onChange={(event) => setQuestionnaireDescription(event.currentTarget.value)} style={inputStyle} placeholder="Structured intake used to confirm pathway and evidence." />
              </label>
            </div>
            <div className="grid gap-3">
              {questions.map((question, index) => (
                <div key={question.id} className="grid gap-3 rounded-[16px] border p-4" style={{ borderColor: theme.border.subtle, background: "#fff" }}>
                  <div className="flex items-center justify-between gap-3">
                    <div style={{ color: theme.palette.text, ...T.cardBody }}>Question {index + 1}</div>
                    {questions.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => setQuestions((current) => current.filter((entry) => entry.id !== question.id))}
                        style={{ color: theme.palette.textMuted, ...T.pageSummary }}
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="grid gap-2">
                      <span style={fieldLabelStyle}>Label</span>
                      <input value={question.label} onChange={(event) => setQuestions((current) => current.map((entry) => entry.id === question.id ? { ...entry, label: event.currentTarget.value } : entry))} style={inputStyle} />
                    </label>
                    <label className="grid gap-2">
                      <span style={fieldLabelStyle}>Type</span>
                      <select value={question.type} onChange={(event) => setQuestions((current) => current.map((entry) => entry.id === question.id ? { ...entry, type: event.currentTarget.value as ImmigrationWorkspaceQuestion["type"] } : entry))} style={inputStyle}>
                        <option value="text">Text</option>
                        <option value="textarea">Textarea</option>
                        <option value="date">Date</option>
                        <option value="single_select">Single select</option>
                      </select>
                    </label>
                    <label className="grid gap-2 md:col-span-2">
                      <span style={fieldLabelStyle}>Help text</span>
                      <input value={question.helpText} onChange={(event) => setQuestions((current) => current.map((entry) => entry.id === question.id ? { ...entry, helpText: event.currentTarget.value } : entry))} style={inputStyle} />
                    </label>
                    {question.type === "single_select" ? (
                      <label className="grid gap-2 md:col-span-2">
                        <span style={fieldLabelStyle}>Options</span>
                        <input value={question.optionsText} onChange={(event) => setQuestions((current) => current.map((entry) => entry.id === question.id ? { ...entry, optionsText: event.currentTarget.value } : entry))} style={inputStyle} placeholder="Option A, Option B, Option C" />
                      </label>
                    ) : null}
                    <label className="flex items-center gap-3 rounded-2xl border px-4 py-3 md:col-span-2" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
                      <input type="checkbox" checked={question.required} onChange={(event) => setQuestions((current) => current.map((entry) => entry.id === question.id ? { ...entry, required: event.currentTarget.checked } : entry))} />
                      <span style={{ color: theme.palette.text, ...T.pageSummary }}>Required question</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setQuestions((current) => [...current, buildQuestionDraft(current.length)])} style={{ ...inputStyle, textAlign: "center", cursor: "pointer" }}>
              Add question
            </button>
          </div>
        ) : null}

        {surfaceType === "documents" ? (
          <div className="grid gap-4 rounded-[18px] border p-4" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <div>
              <div style={{ color: theme.palette.text, ...T.cardBody }}>Document request builder</div>
              <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>Define the evidence requirement, accepted file types, and upload limits.</div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Document label</span>
                <input value={documentLabel} onChange={(event) => setDocumentLabel(event.currentTarget.value)} style={inputStyle} placeholder="Passport bio page" />
              </label>
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Document class</span>
                <select value={documentClass} onChange={(event) => setDocumentClass(event.currentTarget.value)} style={inputStyle}>
                  <option value="passport">Passport</option>
                  <option value="police_certificate">Police certificate</option>
                  <option value="proof_of_funds">Proof of funds</option>
                  <option value="supporting_document">Supporting document / resume</option>
                </select>
              </label>
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Accepted file types</span>
                <input value={acceptedTypes} onChange={(event) => setAcceptedTypes(event.currentTarget.value)} style={inputStyle} placeholder="pdf,jpg,jpeg,png" />
              </label>
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Max files</span>
                <input value={maxFiles} onChange={(event) => setMaxFiles(event.currentTarget.value)} style={inputStyle} placeholder="2" />
              </label>
            </div>
          </div>
        ) : null}

        {surfaceType === "info" ? (
          <div className="grid gap-4 rounded-[18px] border p-4" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Workflow meaning</span>
                <select value={infoKind} onChange={(event) => setInfoKind(event.currentTarget.value as "clarification" | "confirmation" | "payment")} style={inputStyle}>
                  <option value="clarification">Clarification</option>
                  <option value="confirmation">Confirmation</option>
                  <option value="payment">Payment-style request</option>
                </select>
              </label>
              <label className="grid gap-2">
                <span style={fieldLabelStyle}>Acknowledgement label</span>
                <input value={acknowledgementLabel} onChange={(event) => setAcknowledgementLabel(event.currentTarget.value)} style={inputStyle} placeholder="I confirm these details" />
              </label>
            </div>
            <label className="grid gap-2">
              <span style={fieldLabelStyle}>Message body</span>
              <textarea value={infoBody} onChange={(event) => setInfoBody(event.currentTarget.value)} rows={4} style={inputStyle} placeholder="Explain what the client needs to review and acknowledge." />
            </label>
            <label className="flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: theme.border.subtle, background: "#fff" }}>
              <input type="checkbox" checked={acknowledgeRequired} onChange={(event) => setAcknowledgeRequired(event.currentTarget.checked)} />
              <span style={{ color: theme.palette.text, ...T.pageSummary }}>Require explicit acknowledgement in the portal</span>
            </label>
            <div className="grid gap-3">
              {attachments.map((attachment, index) => (
                <div key={attachment.id} className="grid gap-3 rounded-[16px] border p-4 md:grid-cols-3" style={{ borderColor: theme.border.subtle, background: "#fff" }}>
                  <label className="grid gap-2">
                    <span style={fieldLabelStyle}>Attachment label</span>
                    <input value={attachment.label} onChange={(event) => setAttachments((current) => current.map((entry) => entry.id === attachment.id ? { ...entry, label: event.currentTarget.value } : entry))} style={inputStyle} />
                  </label>
                  <label className="grid gap-2">
                    <span style={fieldLabelStyle}>URL</span>
                    <input value={attachment.href} onChange={(event) => setAttachments((current) => current.map((entry) => entry.id === attachment.id ? { ...entry, href: event.currentTarget.value } : entry))} style={inputStyle} />
                  </label>
                  <label className="grid gap-2">
                    <span style={fieldLabelStyle}>Meta</span>
                    <input value={attachment.meta} onChange={(event) => setAttachments((current) => current.map((entry) => entry.id === attachment.id ? { ...entry, meta: event.currentTarget.value } : entry))} style={inputStyle} />
                  </label>
                  {attachments.length > 1 ? (
                    <button type="button" onClick={() => setAttachments((current) => current.filter((entry) => entry.id !== attachment.id))} style={{ color: theme.palette.textMuted, ...T.pageSummary, textAlign: "left" }}>
                      Remove attachment {index + 1}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
            <button type="button" onClick={() => setAttachments((current) => [...current, buildAttachmentDraft(current.length)])} style={{ ...inputStyle, textAlign: "center", cursor: "pointer" }}>
              Add attachment
            </button>
          </div>
        ) : null}

        {selectedGroup ? (
          <div className="rounded-[18px] border p-4" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <div className="flex items-center justify-between gap-3">
              <div>
                <div style={{ color: theme.palette.text, ...T.cardBody }}>Current requirement group context</div>
                <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>{selectedGroup.title}</div>
              </div>
              <PathwaiTag tone={selectedGroup.completion.blockingCount > 0 ? "warning" : "neutral"} theme={theme}>
                {selectedGroup.completion.openCount} open
              </PathwaiTag>
            </div>
          </div>
        ) : null}

        {requestFeedback ? (
          <div style={{ color: "#9f1239", ...T.pageSummary }}>{requestFeedback}</div>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
            Requests created here appear immediately in the founder-facing widget registry and the sidebar/page drill flows.
          </div>
          <button
            type="button"
            disabled={pendingRequest}
            onClick={() => void submitRequest()}
            style={{
              borderRadius: theme.radius.control,
              border: `1px solid ${theme.border.subtle}`,
              background: theme.palette.text,
              color: "#fff",
              padding: "12px 16px",
              ...T.buttonLabel,
              opacity: pendingRequest ? 0.6 : 1,
            }}
          >
            {pendingRequest ? "Creating request..." : "Create request"}
          </button>
        </div>
      </PathwaiFrame>

      <div className="grid gap-5">
        <PathwaiFrame tone="surface" style={{ ...sectionCardStyle, alignSelf: "start" }}>
          <PathwaiKicker
            label="Consultant note ledger"
            detail={`${notes.length} note${notes.length === 1 ? "" : "s"} on record`}
            theme={theme}
            detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
          />
          <div
            className="grid gap-3"
            style={notes.length > 6 ? { maxHeight: 560, overflowY: "auto", paddingRight: 4 } : undefined}
          >
            {notes.length > 0 ? notes.map((note: ImmigrationWorkspaceNoteSummary) => (
              <div key={note.id} className="rounded-[16px] border p-4" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {note.pinned ? <PathwaiTag tone="accent" theme={theme}>Pinned</PathwaiTag> : null}
                    <PathwaiTag tone="neutral" theme={theme}>{note.authorLabel ?? note.actorType}</PathwaiTag>
                  </div>
                  <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>{formatDate(note.createdAt, "dateTime") ?? "Recent"}</div>
                </div>
                <div style={{ color: theme.palette.text, ...T.pageSummary, marginTop: 10 }}>{note.body}</div>
              </div>
            )) : (
              <div className="rounded-[16px] border border-dashed p-4" style={{ borderColor: theme.border.subtle, color: theme.palette.textMuted, ...T.pageSummary }}>
                No consultant notes have been sent yet.
              </div>
            )}
          </div>
        </PathwaiFrame>

        <PathwaiFrame tone="surface" style={sectionCardStyle}>
          <PathwaiKicker
            label="Send consultant note"
            detail="Publish a visible note into the founder workspace"
            theme={theme}
            detailStyle={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}
          />
          <label className="grid gap-2">
            <span style={fieldLabelStyle}>Note body</span>
            <textarea value={noteBody} onChange={(event) => setNoteBody(event.currentTarget.value)} rows={6} style={inputStyle} placeholder="Share the latest case direction, blocker, or next-step guidance." />
          </label>
          <label className="flex items-center gap-3 rounded-2xl border px-4 py-3" style={{ borderColor: theme.border.subtle, background: theme.palette.surfaceSoft }}>
            <input type="checkbox" checked={notePinned} onChange={(event) => setNotePinned(event.currentTarget.checked)} />
            <span style={{ color: theme.palette.text, ...T.pageSummary }}>Pin this note to the top of the founder workspace</span>
          </label>
          {noteFeedback ? (
            <div style={{ color: "#9f1239", ...T.pageSummary }}>{noteFeedback}</div>
          ) : null}
          <button
            type="button"
            disabled={pendingNote}
            onClick={() => void submitNote()}
            style={{
              borderRadius: theme.radius.control,
              border: `1px solid ${theme.border.subtle}`,
              background: theme.palette.text,
              color: "#fff",
              padding: "12px 16px",
              ...T.buttonLabel,
              opacity: pendingNote ? 0.6 : 1,
            }}
          >
            {pendingNote ? "Sending note..." : "Send consultant note"}
          </button>
          </PathwaiFrame>
        </div>
      </div>

      <MatterFormGenerationDrawer
        open={formGenerationDrawerOpen}
        forms={formGenerationForms}
        selectedFormId={selectedGeneratedFormId}
        selectedDetail={selectedGeneratedFormDetail}
        feedback={formGenerationFeedback}
        busyKey={formGenerationBusyKey}
        connectToServerBusyOutputId={formGenerationConnectBusyOutputId}
        drafts={formGenerationDrafts}
        browserExtensionPairing={browserExtensionPairing}
        browserExtensionPairingBusy={browserExtensionPairingBusy}
        buildPdfDownloadHref={(entry) => (
          props.portalId && entry.pdfOutputId
            ? `/api/immigration/operator-workspace/${encodeURIComponent(props.portalId)}/form-generation/${encodeURIComponent(entry.formTemplateVersionId)}/artifacts/${encodeURIComponent(entry.pdfOutputId)}`
            : entry.pdfSignedUrl ?? null
        )}
        onClose={closeFormGenerationDrawer}
        onSelectForm={selectGeneratedForm}
        onSetDraftValue={setFormGenerationDraftValue}
        onResetDraftValue={resetFormGenerationDraftValue}
        onSubmitAction={submitGeneratedFormAction}
        onConnectToServer={connectGeneratedDocumentToServer}
        onStartBrowserExtensionPairing={startBrowserExtensionPairing}
      />
    </div>
  );
}
