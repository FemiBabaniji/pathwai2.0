"use client";

import { useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  FileText,
  Link2,
  MessageSquareText,
  Mic,
  Paperclip,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { DeterminateProgressCard, InlineDots } from "@/components/accelerator/loading";
import {
  summarizeFounderWidgetLabel,
  type FounderEditableWidgetId,
} from "@/lib/accelerator/founder-profile-draft";
import type {
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
} from "@/lib/accelerator/portfolio";
import { cn } from "@/lib/utils";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";

type AddFlowStage = "chooser" | "text" | "drafting" | "review" | "saved";
type ReviewConfidence = "high" | "med";

type ReviewChange = {
  canonicalPath: string;
  draftKey: string;
  fieldLabel: string;
  label: string;
  previousValue: string | null;
  proposedValue: string | null;
  widgetId: FounderEditableWidgetId | null;
  confidence: ReviewConfidence;
};

const OPTION_META: Record<
  PortfolioContextSubmissionKind,
  {
    label: string;
    description: string;
    icon: typeof MessageSquareText;
    operatorOnly?: boolean;
  }
> = {
  text: {
    label: "Text",
    description: "Writing, response, pitch, or bio",
    icon: MessageSquareText,
  },
  document: {
    label: "Document",
    description: "PDF, spreadsheet, or file link",
    icon: FileText,
  },
  context: {
    label: "Context",
    description: "Background info that's not founder-visible",
    icon: Sparkles,
    operatorOnly: true,
  },
  update: {
    label: "Update",
    description: "Progress note attached to a goal or milestone",
    icon: TrendingUp,
  },
  summary: {
    label: "Summary",
    description: "Condensed founder activity or context",
    icon: FileText,
  },
};

function countWords(text: string) {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

function detectFieldChips(text: string) {
  const trimmed = text.trim();
  if (trimmed.length < 10) return [] as string[];

  const detected: string[] = [];
  if (/contract|signed|paid|hatch|arc/i.test(trimmed)) detected.push("goal.milestone");
  if (/\$[\d,]+|\d+k|revenue|mrr|acv/i.test(trimmed)) detected.push("venture.revenue");
  if (/blocked|stuck|risk|push|delay|pushed|review/i.test(trimmed)) detected.push("goal.blocker");
  detected.push("activity.note");
  return detected;
}

function buildChangeFieldLabel(canonicalPath: string) {
  const segment = canonicalPath.split(".").filter(Boolean).pop() ?? canonicalPath;
  const spaced = segment
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .trim();
  return spaced.length > 0
    ? `${spaced.slice(0, 1).toUpperCase()}${spaced.slice(1)}`
    : canonicalPath;
}

function stringifyProposalValue(value: unknown): string | null {
  if (value == null) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    const flattened: string[] = value
      .map((entry) => stringifyProposalValue(entry))
      .filter((entry): entry is string => Boolean(entry));
    return flattened.length > 0 ? flattened.join(" · ") : null;
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function formatUploadMetadata(uploadedDocument: Awaited<ReturnType<ReturnType<typeof useFounderPortalEditing>["uploadContextDocument"]>>) {
  if (!uploadedDocument) return undefined;

  return {
    ...(uploadedDocument.fileName
      ? {
          fileName: uploadedDocument.fileName,
        }
      : {}),
    ...(uploadedDocument.contentType
      ? {
          contentType: uploadedDocument.contentType,
        }
      : {}),
    ...(uploadedDocument.storagePath
      ? {
          storagePath: uploadedDocument.storagePath,
        }
      : {}),
    ...(uploadedDocument.documentClassification
      ? {
          documentClassification: uploadedDocument.documentClassification,
          documentClassificationLabel: uploadedDocument.documentClassificationLabel,
          savedBucket: uploadedDocument.savedBucket,
          savedToDocuments: uploadedDocument.savedToDocuments,
        }
      : {}),
  };
}

function founderTitle(founderName: string | null | undefined) {
  const trimmed = founderName?.trim();
  if (!trimmed) return "Saved";
  return trimmed.endsWith("s") ? `Saved to ${trimmed}' profile` : `Saved to ${trimmed}'s profile`;
}

export function AcceleratorEditorialFounderAddContentReferenceFlow({
  onClose,
  onOpenTimeline,
}: {
  onClose: () => void;
  onOpenTimeline: () => void;
}) {
  const founderEditing = useFounderPortalEditing();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [stage, setStage] = useState<AddFlowStage>("chooser");
  const [kind, setKind] = useState<PortfolioContextSubmissionKind>("text");
  const [text, setText] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof founderEditing.previewContextNote>>>(null);
  const [dismissedChanges, setDismissedChanges] = useState<string[]>([]);
  const [acceptedChanges, setAcceptedChanges] = useState<string[]>([]);
  const [editedValues, setEditedValues] = useState<Record<string, string>>({});
  const [editingPath, setEditingPath] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState("");
  const [savedItems, setSavedItems] = useState<string[]>([]);
  const [savedProposalId, setSavedProposalId] = useState<string | null>(null);
  const [savedRevertible, setSavedRevertible] = useState(false);
  const [savedScope, setSavedScope] = useState<PortfolioContextVisibilityScope>("publishable_to_portal");

  const wordCount = useMemo(() => countWords(text), [text]);
  const detectedFields = useMemo(() => detectFieldChips(text), [text]);
  const previewKind = kind === "context" ? "context" : "text";
  const resolvedVisibilityScope: PortfolioContextVisibilityScope = kind === "context"
    ? (preview?.suggestedVisibilityScope ?? "ai_only")
    : "publishable_to_portal";

  const reviewChanges = useMemo(() => {
    const proposalChanges = preview?.proposal?.changes ?? [];

    return proposalChanges.map((change) => {
      const widgetLabel = change.widgetId ? summarizeFounderWidgetLabel(change.widgetId) : null;
      const fieldLabel = buildChangeFieldLabel(change.canonicalPath);
      const label = widgetLabel ? `${widgetLabel} · ${fieldLabel}` : fieldLabel;

      return {
        canonicalPath: change.canonicalPath,
        draftKey: change.draftKey,
        fieldLabel,
        label,
        previousValue: stringifyProposalValue(change.previousValue),
        proposedValue: stringifyProposalValue(change.proposedValue),
        widgetId: change.widgetId ?? null,
        confidence: /blocker|risk|delay/i.test(change.canonicalPath) ? "med" : "high",
      } satisfies ReviewChange;
    });
  }, [preview]);

  const visibleReviewChanges = useMemo(() => (
    reviewChanges.filter((change) => !dismissedChanges.includes(change.canonicalPath))
  ), [dismissedChanges, reviewChanges]);

  const composeAttachmentLabel = selectedFile?.name ?? null;
  const canSend = text.trim().length > 0 && !founderEditing.aiPending;
  const canSave = visibleReviewChanges.length > 0 && !founderEditing.aiPending;

  const resetFlow = () => {
    setStage("chooser");
    setKind("text");
    setText("");
    setSelectedFile(null);
    setPreview(null);
    setDismissedChanges([]);
    setAcceptedChanges([]);
    setEditedValues({});
    setEditingPath(null);
    setEditingValue("");
    setSavedItems([]);
    setSavedProposalId(null);
    setSavedRevertible(false);
    setSavedScope("publishable_to_portal");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const openTextStage = (nextKind: PortfolioContextSubmissionKind) => {
    setKind(nextKind);
    setPreview(null);
    setDismissedChanges([]);
    setAcceptedChanges([]);
    setEditedValues({});
    setEditingPath(null);
    setEditingValue("");
    setSavedItems([]);
    setSavedProposalId(null);
    setSavedRevertible(false);
    setSavedScope("publishable_to_portal");
    setStage("text");
  };

  const applyEdit = (canonicalPath: string, nextValue: string) => {
    setEditedValues((current) => ({
      ...current,
      [canonicalPath]: nextValue,
    }));
  };

  const startEditing = (change: ReviewChange) => {
    setEditingPath(change.canonicalPath);
    setEditingValue(editedValues[change.canonicalPath] ?? change.proposedValue ?? "");
  };

  const finishEditing = () => {
    if (!editingPath) return;
    applyEdit(editingPath, editingValue.trim());
    setEditingPath(null);
    setEditingValue("");
  };

  const addPreview = async () => {
    if (!canSend) return;

    setStage("drafting");

    const nextPreview = await founderEditing.previewContextNote({
      kind: previewKind,
      text: text.trim(),
      metadata: kind !== previewKind
        ? {
            requestedKind: kind,
          }
        : undefined,
      widgetId: null,
    });

    if (!nextPreview) {
      setStage("text");
      return;
    }

    setPreview(nextPreview);
    setDismissedChanges([]);
    setAcceptedChanges([]);
    setEditedValues({});
    setEditingPath(null);
    setEditingValue("");
    setSavedItems([]);
    setSavedProposalId(null);
    setSavedRevertible(false);
    setSavedScope(kind === "context" ? nextPreview.suggestedVisibilityScope : "publishable_to_portal");
    setStage("review");
  };

  const saveAll = async () => {
    if (!preview || !canSave) return;

    const keptChanges = visibleReviewChanges;
    const savedSummaries = keptChanges.map((change) => change.label);
    const selectedWidgetIds = [...new Set(
      keptChanges
        .map((change) => change.widgetId)
        .filter((widgetId): widgetId is FounderEditableWidgetId => Boolean(widgetId)),
    )];
    const changesPayload = keptChanges.map((change) => ({
      draftKey: change.draftKey,
      canonicalPath: change.canonicalPath,
      proposedValue: (editedValues[change.canonicalPath] ?? change.proposedValue ?? "").trim() || null,
    }));

    let proposal: Awaited<ReturnType<typeof founderEditing.finalizeContextNote>> | Awaited<ReturnType<typeof founderEditing.submitContext>> | null = null;

    if (kind === "text" || kind === "context") {
      proposal = await founderEditing.finalizeContextNote({
        kind: previewKind,
        draftEnvelope: preview.draftEnvelope,
        visibilityScope: resolvedVisibilityScope,
        successMessage: resolvedVisibilityScope === "publishable_to_portal"
          ? "AI proposal ready for review."
          : undefined,
      });
    } else {
      let uploadedDocument: Awaited<ReturnType<typeof founderEditing.uploadContextDocument>> = null;
      let fileRef: string | null = null;

      if (selectedFile) {
        uploadedDocument = await founderEditing.uploadContextDocument({
          file: selectedFile,
          saveToDocuments: true,
        });
        if (!uploadedDocument) return;
        fileRef = uploadedDocument.fileRef;
      }

      proposal = await founderEditing.submitContext({
        kind,
        text: text.trim() || null,
        fileRef,
        visibilityScope: "publishable_to_portal",
        metadata: formatUploadMetadata(uploadedDocument),
        successMessage: "AI proposal ready for review.",
      });
    }

    if (!proposal) return;

    let nextSavedProposalId = proposal.id;
    let nextSavedRevertible = false;

    if (resolvedVisibilityScope === "publishable_to_portal") {
      const confirmedProposal = await founderEditing.reviewProposal({
        proposalId: proposal.id,
        action: "confirm",
        selectedWidgetIds: selectedWidgetIds.length > 0 ? selectedWidgetIds : undefined,
        changes: changesPayload.length > 0 ? changesPayload : undefined,
      });

      if (!confirmedProposal) return;

      nextSavedProposalId = confirmedProposal.id;
      nextSavedRevertible = true;
    }

    setSavedItems(savedSummaries);
    setSavedProposalId(nextSavedProposalId);
    setSavedRevertible(nextSavedRevertible);
    setSavedScope(resolvedVisibilityScope);
    setStage("saved");
  };

  const undoSaved = async () => {
    if (!savedRevertible || !savedProposalId) {
      setStage("review");
      return;
    }

    await founderEditing.reviewProposal({
      proposalId: savedProposalId,
      action: "revert",
    });

    setStage("review");
  };

  const quickInputEnabled = text.trim().length > 0;
  const textOptionMeta = OPTION_META[kind];
  const savedTitle = savedScope === "publishable_to_portal"
    ? founderTitle(founderEditing.profile?.founderName)
    : "Saved for Pathwai";
  const savedSubcopy = savedScope === "publishable_to_portal"
    ? "All changes are reflected on the founder profile and visible to the BFN network."
    : "This context is saved for Pathwai and will inform future matching without publishing to the founder profile.";
  const footerHint = savedScope === "publishable_to_portal"
    ? "review individually before saving"
    : "review before saving privately";

  return (
    <div className="overflow-hidden rounded-[16px] border border-[rgba(0,0,0,0.05)] bg-[#FBFBFA] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_16px_48px_rgba(0,0,0,0.08)]">
      <div className="flex h-[760px] flex-col">
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
          onChange={(event) => {
            const nextFile = event.target.files?.[0] ?? null;
            setSelectedFile(nextFile);
            if (nextFile) {
              setKind("document");
            }
          }}
        />

        <div className="flex items-start justify-between gap-3 border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-[18px] pb-3 pt-[14px]">
          <div className="min-w-0 flex-1">
            <div className="flex items-start gap-2">
              {(stage === "text" || stage === "review") ? (
                <button
                  type="button"
                  onClick={() => {
                    if (stage === "review") {
                      setStage("text");
                      return;
                    }
                    resetFlow();
                  }}
                  className="mt-1 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(27,27,24,0.14)] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                  aria-label="Back"
                >
                  <ArrowLeft size={13} />
                </button>
              ) : null}

              <div className="min-w-0">
                <div className="mb-1 inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                  {stage === "chooser" ? (
                    <span className="font-medium text-[#46443E]">Add content</span>
                  ) : stage === "text" ? (
                    <>
                      <span>Add content</span>
                      <span className="text-[#B6B3A8]">/</span>
                      <span className="font-medium text-[#46443E]">{textOptionMeta.label}</span>
                    </>
                  ) : stage === "drafting" ? (
                    <>
                      <span>Add content</span>
                      <span className="text-[#B6B3A8]">/</span>
                      <span>Text</span>
                      <span className="text-[#B6B3A8]">/</span>
                      <span className="font-medium text-[#46443E]">Drafting</span>
                    </>
                  ) : stage === "review" ? (
                    <>
                      <span>Add content</span>
                      <span className="text-[#B6B3A8]">/</span>
                      <span className="font-medium text-[#46443E]">Review</span>
                    </>
                  ) : (
                    <span className="font-medium text-[#46443E]">Saved</span>
                  )}
                </div>

                <h2 className="text-[18px] font-medium leading-[1.3] tracking-[-0.014em] text-[#1B1B18]">
                  {stage === "chooser"
                    ? "What do you want to add?"
                    : stage === "text"
                      ? "Tell Pathwai what happened"
                      : stage === "drafting"
                        ? "Drafting..."
                        : stage === "review"
                          ? "Review changes"
                          : "Saved"}
                </h2>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[rgba(27,27,24,0.14)] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
            aria-label="Close"
          >
            <X size={13} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-[18px] pb-3 pt-[18px]">
          {stage === "chooser" ? (
            <>
              <p className="mb-[18px] text-[13.5px] leading-[1.6] text-[#87857C]">
                Start with a note, document, or quick update. Pathwai turns it into a draft before anything changes.
              </p>

              <div className="mb-[22px] rounded-[8px] border border-[rgba(91,63,204,0.15)] bg-[#F0EDFB] px-[14px] py-3">
                <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#5B3FCC]">
                  <Sparkles size={10} />
                  Fastest path
                </div>
                <p className="mb-1 text-sm font-medium text-[#1B1B18]">
                  Just tell Pathwai what happened.
                </p>
                <p className="mb-[10px] text-[12.5px] leading-[1.5] text-[#46443E]">
                  Type or paste anything — Pathwai sorts the rest.
                </p>
                <div className="flex items-end gap-2 rounded-[6px] border border-[rgba(91,63,204,0.18)] bg-white px-[10px] py-2 focus-within:border-[#5B3FCC] focus-within:shadow-[0_0_0_3px_rgba(91,63,204,0.08)]">
                  <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="e.g. Closed the Hatch contract today, ARC procurement pushed to Q3..."
                    rows={1}
                    className="max-h-[120px] min-h-[22px] flex-1 resize-none bg-transparent py-0.5 text-[13.5px] leading-[1.5] text-[#1B1B18] outline-none placeholder:text-[#B6B3A8]"
                  />
                  <button
                    type="button"
                    onClick={() => openTextStage("text")}
                    disabled={!quickInputEnabled}
                    className={cn(
                      "inline-flex h-[26px] w-[26px] items-center justify-center rounded-full transition",
                      quickInputEnabled
                        ? "bg-[#5B3FCC] text-white hover:bg-[#4A31A8]"
                        : "cursor-not-allowed bg-[#F6F5F2] text-[#B6B3A8]",
                    )}
                    aria-label="Send"
                  >
                    <ArrowLeft className="rotate-45" size={11} />
                  </button>
                </div>
              </div>

              <div className="mb-[10px] text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                Or be specific
              </div>

              <div className="overflow-hidden rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white">
                {(Object.keys(OPTION_META) as PortfolioContextSubmissionKind[]).map((optionKey) => {
                  const option = OPTION_META[optionKey];
                  const Icon = option.icon;
                  return (
                    <button
                      key={optionKey}
                      type="button"
                      onClick={() => openTextStage(optionKey)}
                      className="grid w-full grid-cols-[32px_1fr_14px] items-start gap-3 border-b border-[rgba(27,27,24,0.08)] px-[14px] py-[14px] text-left last:border-b-0 hover:bg-[#F6F5F2]"
                    >
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F6F5F2] text-[#46443E]">
                        <Icon size={14} />
                      </span>
                      <span className="min-w-0">
                        <span className="mb-1 flex items-center gap-1.5 text-sm font-medium leading-[1.35] text-[#1B1B18]">
                          <span>{option.label}</span>
                          {option.operatorOnly ? (
                            <span className="rounded-[4px] border border-[rgba(91,63,204,0.15)] bg-[#F0EDFB] px-1.5 py-px text-[10px] font-medium text-[#5B3FCC]">
                              Operator only
                            </span>
                          ) : null}
                        </span>
                        <span className="block text-[12.5px] leading-[1.5] text-[#87857C]">
                          {option.description}
                        </span>
                      </span>
                      <span className="self-center text-[#B6B3A8]">
                        <ArrowLeft className="rotate-180" size={14} />
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onOpenTimeline}
                className="mt-[22px] inline-flex items-center gap-1.5 py-1.5 text-[12.5px] text-[#87857C] transition hover:text-[#1B1B18]"
              >
                <Sparkles size={11} />
                Review recent profile changes
                <ArrowLeft className="rotate-180" size={11} />
              </button>
            </>
          ) : null}

          {stage === "text" ? (
            <div className="flex h-full min-h-0 flex-col">
              <div className="mb-[14px]">
                <h3 className="mb-1 text-[18px] font-medium tracking-[-0.012em] text-[#1B1B18]">
                  Tell Pathwai what happened
                </h3>
                <p className="text-[13px] leading-[1.55] text-[#87857C]">
                  Write the note first. Pathwai will draft the structured changes after it understands.
                </p>
              </div>

              <div className={cn(
                "mb-3 flex min-h-[200px] flex-1 flex-col overflow-hidden rounded-[8px] border bg-white transition",
                text.trim().length > 0
                  ? "border-[rgba(91,63,204,0.35)] shadow-[0_0_0_3px_rgba(91,63,204,0.08)]"
                  : "border-[rgba(27,27,24,0.14)]",
              )}>
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="e.g. Closed the Hatch contract today for $48k, 12-month term. ARC pushed to Q3 — flagged a budget review."
                  className="min-h-[140px] flex-1 resize-none bg-transparent px-4 pb-2 pt-[14px] text-[14.5px] leading-[1.6] text-[#1B1B18] outline-none placeholder:text-[#B6B3A8]"
                />
                <div className="flex items-center gap-1 border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#87857C] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                    title="Attach"
                  >
                    <Paperclip size={13} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#87857C] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                    title="Voice"
                  >
                    <Mic size={13} />
                  </button>
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#87857C] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                    title="Paste"
                  >
                    <Sparkles size={13} />
                  </button>
                  <span className="mx-1 h-4 w-px bg-[rgba(27,27,24,0.14)]" />
                  <button
                    type="button"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#87857C] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                    title="Link"
                  >
                    <Link2 size={13} />
                  </button>
                  <span className="ml-auto pr-1 text-[11px] text-[#B6B3A8]">
                    <b className="font-medium text-[#87857C]">{wordCount}</b> word{wordCount === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              {composeAttachmentLabel ? (
                <div className="mb-3 inline-flex w-fit items-center gap-2 rounded-[6px] border border-[rgba(91,63,204,0.15)] bg-[#F0EDFB] px-2.5 py-1 text-[11.5px] font-medium text-[#5B3FCC]">
                  <FileText size={11} />
                  {composeAttachmentLabel}
                </div>
              ) : null}

              <div className={cn(
                "overflow-hidden rounded-[8px] border px-[14px] py-3 transition",
                detectedFields.length > 0
                  ? "border-[rgba(27,27,24,0.08)] bg-white"
                  : "border-[rgba(27,27,24,0.08)] bg-white/70 opacity-60",
              )}>
                <div className="mb-2 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#5B3FCC]">
                  <Sparkles size={11} className={detectedFields.length > 0 ? "animate-[spin_4s_linear_infinite]" : ""} />
                  <span>
                    {text.trim().length === 0
                      ? "What Pathwai will draft"
                      : text.trim().length < 10
                        ? "What Pathwai will draft"
                        : `Pathwai found ${detectedFields.length} field${detectedFields.length === 1 ? "" : "s"}`}
                  </span>
                </div>
                <p className={cn(
                  "text-[12.5px] leading-[1.5]",
                  detectedFields.length > 0 ? "text-[#46443E]" : "text-[#87857C]",
                )}>
                  {text.trim().length === 0
                    ? "Start typing — Pathwai will detect what fields to update as you write."
                    : text.trim().length < 10
                      ? "Keep going — Pathwai needs a bit more to understand."
                      : detectedFields.length === 1
                        ? "Pathwai will draft an activity log entry on the founder's profile. Nothing else changes."
                        : `Pathwai will draft updates to ${detectedFields.length - 1} field${detectedFields.length === 2 ? "" : "s"} plus an activity log entry. You'll see the changes before anything saves.`}
                </p>
                {detectedFields.length > 0 ? (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {detectedFields.map((field) => (
                      <span
                        key={field}
                        className="inline-flex items-center rounded-[4px] border border-[rgba(91,63,204,0.15)] bg-[#F0EDFB] px-2 py-[3px] font-mono text-[11px] font-medium text-[#5B3FCC]"
                      >
                        {field}
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {stage === "drafting" ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="relative mb-[18px] h-12 w-12 rounded-full">
                <div className="absolute inset-[-4px] rounded-full border border-[rgba(91,63,204,0.18)] animate-pulse" />
                <div className="flex h-full w-full items-center justify-center text-[#5B3FCC]">
                  <Sparkles size={24} className="animate-[spin_4s_linear_infinite]" />
                </div>
              </div>
              <h3 className="mb-1 text-base font-medium text-[#1B1B18]">
                Drafting changes
              </h3>
              <p className="mb-[22px] max-w-[280px] text-[13px] leading-[1.55] text-[#87857C]">
                Pathwai is reading your note and matching it to founder profile fields.
              </p>
              <div className="w-full max-w-[320px] space-y-1">
                {[
                  "Parsing note for entities",
                  "Matching to profile fields",
                  "Composing diffs",
                  "Scoring confidence",
                ].map((label, index) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 rounded-[6px] px-3 py-1.5 text-left text-[12.5px] text-[#46443E]"
                    style={{
                      opacity: 1 - index * 0.12,
                    }}
                  >
                    <span
                      className={cn(
                        "h-[7px] w-[7px] shrink-0 rounded-full border",
                        index === 0
                          ? "animate-pulse border-[#5B3FCC] bg-[#5B3FCC]"
                          : "border-[rgba(27,27,24,0.22)] bg-white",
                      )}
                    />
                    <span>{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {stage === "review" ? (
            <>
              <div className="mb-4 flex items-center gap-2 rounded-[8px] border border-[rgba(31,122,77,0.18)] bg-[#E5F1EA] px-3 py-2.5 text-[12.5px] text-[#46443E]">
                <Check size={14} className="text-[#1F7A4D]" />
                <span>
                  Pathwai drafted <b className="font-medium text-[#1B1B18]">{visibleReviewChanges.length} change{visibleReviewChanges.length === 1 ? "" : "s"}</b> from your note. Review each one before saving.
                </span>
              </div>

              <div className="mb-[18px] rounded-r-[6px] rounded-l-none border border-[rgba(27,27,24,0.08)] border-l-2 border-l-[#5B3FCC] bg-white px-3 py-2.5">
                <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.03em] text-[#87857C]">
                  <MessageSquareText size={10} className="text-[#5B3FCC]" />
                  Your note
                </div>
                <p className="text-[12.5px] italic leading-[1.55] text-[#46443E]">
                  &ldquo;{text.trim()}&rdquo;
                </p>
              </div>

              <div className="space-y-2">
                {visibleReviewChanges.map((change) => {
                  const editedValue = editedValues[change.canonicalPath];
                  const isEditing = editingPath === change.canonicalPath;
                  const isAccepted = acceptedChanges.includes(change.canonicalPath);

                  return (
                    <div
                      key={change.canonicalPath}
                      className={cn(
                        "overflow-hidden rounded-[8px] border bg-white transition",
                        isAccepted ? "border-[rgba(31,122,77,0.25)]" : "border-[rgba(27,27,24,0.08)]",
                      )}
                    >
                      <div className="grid grid-cols-[1fr_auto_auto] items-start gap-2 border-b border-[rgba(27,27,24,0.08)] px-[14px] pb-2 pt-2.5">
                        <div className="min-w-0">
                          <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.03em] text-[#87857C]">
                            <span className="rounded-[3px] border border-[rgba(91,63,204,0.15)] bg-[#F0EDFB] px-1.5 py-px font-mono text-[10.5px] text-[#5B3FCC]">
                              {change.canonicalPath}
                            </span>
                          </div>
                          <div className="text-[13px] font-medium leading-[1.35] text-[#1B1B18]">
                            {change.label}
                          </div>
                        </div>

                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium",
                            change.confidence === "high"
                              ? "bg-[#E5F1EA] text-[#1F7A4D]"
                              : "bg-[#FBF3DF] text-[#B07300]",
                          )}
                        >
                          <span className="inline-flex h-2 items-end gap-[1.5px]">
                            <i className="h-[30%] w-[2px] rounded-[0.5px] bg-current" />
                            <i className="h-[60%] w-[2px] rounded-[0.5px] bg-current" />
                            <i className={cn(
                              "h-full w-[2px] rounded-[0.5px] bg-current",
                              change.confidence === "med" ? "opacity-30" : "",
                            )} />
                          </span>
                          {change.confidence === "high" ? "High" : "Medium"}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setDismissedChanges((current) => [...current, change.canonicalPath]);
                            setAcceptedChanges((current) => current.filter((entry) => entry !== change.canonicalPath));
                          }}
                          className="inline-flex h-[22px] w-[22px] items-center justify-center rounded-[6px] text-[#B6B3A8] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                          aria-label="Dismiss"
                        >
                          <X size={11} />
                        </button>
                      </div>

                      <div className="px-[14px] py-2.5">
                        <div className="flex items-start gap-2 py-1 text-[12.5px] leading-[1.55]">
                          <span className="w-9 shrink-0 pt-0.5 text-[10px] font-medium uppercase tracking-[0.03em] text-[#87857C]">
                            Old
                          </span>
                          <span className={cn(
                            "min-w-0 flex-1",
                            change.previousValue
                              ? "text-[#87857C] line-through decoration-[#B6B3A8]"
                              : "italic text-[#B6B3A8]",
                          )}>
                            {change.previousValue ?? "No previous value"}
                          </span>
                        </div>
                        <div className="flex items-start gap-2 py-1 text-[12.5px] leading-[1.55]">
                          <span className="w-9 shrink-0 pt-0.5 text-[10px] font-medium uppercase tracking-[0.03em] text-[#87857C]">
                            New
                          </span>
                          <span className="min-w-0 flex-1 text-[#1B1B18]">
                            {isEditing ? (
                              <input
                                value={editingValue}
                                onChange={(event) => setEditingValue(event.target.value)}
                                onBlur={finishEditing}
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    finishEditing();
                                  }
                                  if (event.key === "Escape") {
                                    setEditingPath(null);
                                    setEditingValue("");
                                  }
                                }}
                                className="w-full rounded-[6px] border border-[#5B3FCC] bg-white px-2.5 py-1.5 text-[13px] text-[#1B1B18] shadow-[0_0_0_3px_rgba(91,63,204,0.08)] outline-none"
                              />
                            ) : (
                              <span className="rounded-[2px] bg-[#E5F1EA] px-1 text-[#1B1B18]">
                                {editedValue ?? change.proposedValue ?? "No new value"}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 border-t border-[rgba(27,27,24,0.08)] px-[14px] pb-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAcceptedChanges((current) => (
                              current.includes(change.canonicalPath)
                                ? current.filter((entry) => entry !== change.canonicalPath)
                                : [...current, change.canonicalPath]
                            ));
                          }}
                          className="inline-flex h-6 items-center gap-1 rounded-full border border-[rgba(27,27,24,0.14)] px-2.5 text-[11px] text-[#46443E] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                        >
                          <Check size={10} />
                          {isAccepted ? "Accepted" : "Accept"}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEditing(change)}
                          className="inline-flex h-6 items-center gap-1 rounded-full border border-[rgba(27,27,24,0.14)] px-2.5 text-[11px] text-[#46443E] transition hover:bg-[#F6F5F2] hover:text-[#1B1B18]"
                        >
                          Edit
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}

          {stage === "saved" ? (
            <div className="flex h-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-[18px] flex h-14 w-14 items-center justify-center rounded-full bg-[#E5F1EA] text-[#1F7A4D]">
                <Check size={26} />
              </div>
              <h3 className="mb-1 text-[18px] font-medium tracking-[-0.012em] text-[#1B1B18]">
                {savedTitle}
              </h3>
              <p className="mb-[22px] max-w-[280px] text-[13px] leading-[1.55] text-[#87857C]">
                {savedSubcopy}
              </p>

              <div className="mb-[18px] w-full max-w-[320px] rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-[14px] py-3">
                <div className="mb-1.5 text-left text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                  What changed
                </div>
                <ul className="space-y-1 text-left text-[12.5px] leading-[1.7] text-[#46443E]">
                  {savedItems.map((item) => (
                    <li key={item} className="flex items-center gap-1.5">
                      <Check size={10} className="shrink-0 text-[#1F7A4D]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    void undoSaved();
                  }}
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[12.5px] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[12.5px] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                >
                  View profile
                  <ArrowLeft className="rotate-180" size={11} />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {stage === "text" ? (
          <div className="flex items-center gap-2 border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-[18px] pb-4 pt-3">
            <div className="min-w-0 flex-1 text-[11.5px] leading-[1.5] text-[#87857C]">
              <b className="font-medium text-[#46443E]">Nothing changes yet.</b> Pathwai drafts; you confirm before save.
            </div>
            <button
              type="button"
              onClick={() => {
                void addPreview();
              }}
              disabled={!canSend}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition",
                canSend
                  ? "bg-[#5B3FCC] text-white hover:bg-[#4A31A8]"
                  : "cursor-not-allowed bg-[#F6F5F2] text-[#B6B3A8]",
              )}
              aria-label="Send founder update"
            >
              {founderEditing.aiPending ? <InlineDots className="text-white" /> : <ArrowLeft className="rotate-45" size={12} />}
              <span>Send to Pathwai</span>
            </button>
          </div>
        ) : null}

        {stage === "review" ? (
          <div className="flex items-center gap-2 border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-[18px] pb-4 pt-3">
            <div className="min-w-0 flex-1 text-[11.5px] leading-[1.5] text-[#87857C]">
              <b className="font-medium text-[#46443E]">{visibleReviewChanges.length} change{visibleReviewChanges.length === 1 ? "" : "s"}</b> · {footerHint}
            </div>
            <button
              type="button"
              onClick={() => {
                void saveAll();
              }}
              disabled={!canSave}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition",
                canSave
                  ? "bg-[#1B1B18] text-white hover:bg-black"
                  : "cursor-not-allowed bg-[#F6F5F2] text-[#B6B3A8]",
              )}
            >
              <Check size={12} />
              <span>{savedScope === "publishable_to_portal" ? "Save all" : "Save note"}</span>
            </button>
          </div>
        ) : null}
      </div>

      {founderEditing.uploadProgress ? (
        <div className="border-t border-[rgba(27,27,24,0.08)] bg-white px-[18px] py-3">
          <DeterminateProgressCard
            title="Uploading founder document"
            subtitle={founderEditing.uploadProgress.fileName}
            percent={founderEditing.uploadProgress.percent}
            status={founderEditing.uploadProgress.percent >= 100 ? "Upload complete" : "Uploading to the founder portal..."}
            metaLeft={`${Math.max(1, Math.round(founderEditing.uploadProgress.loaded / 1024))} KB of ${Math.max(1, Math.round(founderEditing.uploadProgress.total / 1024))} KB`}
            tone={founderEditing.uploadProgress.percent >= 100 ? "success" : "magic"}
          />
        </div>
      ) : null}

      {founderEditing.statusMessage ? (
        <div className="border-t border-[rgba(27,27,24,0.08)] bg-white px-[18px] py-3 text-sm leading-6 text-[#6E6A64]" aria-live="polite">
          {founderEditing.statusMessage}
        </div>
      ) : null}
    </div>
  );
}
