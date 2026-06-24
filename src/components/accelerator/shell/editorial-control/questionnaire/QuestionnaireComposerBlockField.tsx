import { useRef, useState, type ChangeEvent } from "react";
import { Check, FileText, FileUp, LoaderCircle, Sparkles, X } from "lucide-react";
import type {
  FounderQuestionnaireBlock,
  FounderQuestionnaireFieldTemplate,
  FounderQuestionnairePrimitiveAnswerValue,
  FounderQuestionnaireRequestAnswerValue,
  FounderQuestionnaireUploadBlock,
  FounderQuestionnaireUploadRef,
} from "@/lib/accelerator/portfolio/schema";
import {
  formatQuestionnaireBlockAnswerType,
  formatQuestionnaireBlockQuestionType,
  readQuestionnaireBlockAnswerType,
} from "@/lib/accelerator/questionnaire-block-metadata";
import {
  useFounderPortalEditing,
  type FounderDocumentUploadRequestContext,
} from "../../FounderPortalEditingContext";
import { cn } from "@/lib/utils";
import { normalizeFounderQuestionnaireUploadRef } from "@/lib/accelerator/questionnaires/shared";

function hasQuestionnaireValue(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  if (typeof value === "string") return value.trim().length > 0;
  if (!value || typeof value !== "object") return false;
  const record = value as { answers?: Record<string, unknown>; linkedRequestId?: string | null };
  return Boolean(record.linkedRequestId)
    || Object.values(record.answers ?? {}).some((entry) => hasQuestionnaireValue(entry));
}

function readStringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function readMultiValue(value: unknown) {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string")
    : [];
}

function readUploadRefs(value: unknown) {
  if (!Array.isArray(value)) return [] as FounderQuestionnaireUploadRef[];
  return value
    .map((entry) => normalizeFounderQuestionnaireUploadRef(entry))
    .filter((entry): entry is FounderQuestionnaireUploadRef => Boolean(entry));
}

function readRequestAnswer(
  block: Extract<FounderQuestionnaireBlock, { kind: "request" }>,
  value: unknown,
): FounderQuestionnaireRequestAnswerValue | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Partial<FounderQuestionnaireRequestAnswerValue> & { answers?: Record<string, unknown> };
  return {
    requestPurpose: "founder_help_request",
    requestTitle: typeof record.requestTitle === "string" && record.requestTitle.trim().length > 0
      ? record.requestTitle
      : block.title,
    requestDescription: typeof record.requestDescription === "string"
      ? record.requestDescription
      : block.description,
    answers: record.answers && typeof record.answers === "object" && !Array.isArray(record.answers)
      ? record.answers
      : {},
    linkedRequestId: typeof record.linkedRequestId === "string" ? record.linkedRequestId : null,
    linkedRequestEventId: typeof record.linkedRequestEventId === "string" ? record.linkedRequestEventId : null,
    status: record.status === "submitted" || record.status === "review_needed" || record.status === "done"
      ? record.status
      : null,
  };
}

function buildUploadAcceptValue(block: FounderQuestionnaireUploadBlock) {
  return block.acceptedFileTypes
    .map((value) => value.trim())
    .filter(Boolean)
    .map((value) => (value.startsWith(".") ? value : `.${value}`))
    .join(",");
}

function buildUploadAnswer(args: {
  currentUploads: readonly FounderQuestionnaireUploadRef[];
  uploaded: {
    fileRef: string;
    fileName: string;
    thumbnailUrl: string | null;
    storagePath: string | null;
    thumbnailStoragePath: string | null;
    contentType: string | null;
    documentClassification: string | null;
    documentClassificationLabel: string | null;
    savedBucket: "deck" | "documents";
    savedToDocuments: boolean;
  };
  file: File;
}) {
  return [
    ...args.currentUploads,
    {
      fileRef: args.uploaded.fileRef,
      fileName: args.uploaded.fileName,
      contentType: args.uploaded.contentType ?? (args.file.type.length > 0 ? args.file.type : null),
      sizeBytes: Number.isFinite(args.file.size) ? args.file.size : null,
      storagePath: args.uploaded.storagePath,
      thumbnailUrl: args.uploaded.thumbnailUrl,
      thumbnailStoragePath: args.uploaded.thumbnailStoragePath,
      documentClassification: args.uploaded.documentClassification,
      documentClassificationLabel: args.uploaded.documentClassificationLabel,
      savedBucket: args.uploaded.savedBucket,
      savedToDocuments: args.uploaded.savedToDocuments,
    } satisfies FounderQuestionnaireUploadRef,
  ];
}

function formatUploadMeta(upload: FounderQuestionnaireUploadRef) {
  const sizeLabel = typeof upload.sizeBytes === "number" && Number.isFinite(upload.sizeBytes)
    ? `${Math.max(1, Math.round(upload.sizeBytes / 1024))} KB`
    : null;
  const typeLabel = upload.contentType ?? null;
  return [typeLabel, sizeLabel].filter((value): value is string => Boolean(value)).join(" · ");
}

function QuestionnairePrimitiveField(props: {
  badgeLabel?: string | null;
  field: FounderQuestionnaireFieldTemplate;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const { badgeLabel = null, field, value, onChange } = props;
  const stringValue = readStringValue(value);
  const multiValue = readMultiValue(value);
  const answered = hasQuestionnaireValue(value);

  return (
    <div className="mb-6 scroll-mt-20">
      {badgeLabel ? (
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-[#F6F5F2] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.03em] text-[#87857C]">
          <Sparkles size={11} />
          {badgeLabel}
        </div>
      ) : null}
      <div className="mb-[6px] flex items-baseline gap-2">
        <span className="text-[14.5px] font-medium leading-[1.4] text-[#1B1B18]">{field.label}</span>
        {field.required ? (
          <span className={cn(
            "rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[10.5px] font-medium leading-none text-[#87857C]",
            answered && "border-[rgba(31,122,77,0.18)] bg-[#E5F1EA] text-[#1F7A4D]",
          )}>
            Required
          </span>
        ) : null}
      </div>
      {field.helpText ? (
        <p className="m-0 mb-[10px] text-[12.5px] leading-[1.55] text-[#87857C]">{field.helpText}</p>
      ) : null}

      {(field.type === "text" || field.type === "number" || field.type === "date") ? (
        <input
          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          value={field.type === "number" && typeof value === "number" ? String(value) : stringValue}
          onChange={(event) => onChange(field.type === "number" ? event.target.value : event.target.value)}
          placeholder={field.type === "number" ? "0" : "Write your answer..."}
          className="w-full rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-3 text-[14px] leading-[1.6] text-[#1B1B18] outline-none transition placeholder:text-[#B6B3A8] focus:border-[#87857C] focus:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]"
        />
      ) : null}

      {field.type === "textarea" ? (
        <textarea
          value={stringValue}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Write your answer..."
          className="min-h-[100px] w-full resize-y rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-3 text-[14px] leading-[1.6] text-[#1B1B18] outline-none transition placeholder:text-[#B6B3A8] focus:border-[#87857C] focus:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]"
        />
      ) : null}

      {field.type === "single_select" ? (
        <div className="flex flex-col gap-[6px]">
          {field.options.map((option) => {
            const selected = value === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange(option.id)}
                className={cn(
                  "flex w-full items-center gap-[10px] rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-[10px] text-left text-[14px] transition hover:border-[rgba(27,27,24,0.22)]",
                  selected && "border-[#1B1B18]",
                )}
              >
                <span className={cn(
                  "relative grid h-4 w-4 shrink-0 place-items-center rounded-full border border-[rgba(27,27,24,0.22)] bg-white",
                  selected && "border-[#1B1B18] bg-[#1B1B18]",
                )}>
                  <span className={cn(
                    "h-[6px] w-[6px] rounded-full bg-white transition-opacity",
                    selected ? "opacity-100" : "opacity-0",
                  )} />
                </span>
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      {field.type === "multi_select" ? (
        <div className="flex flex-col gap-[6px]">
          {field.options.map((option) => {
            const selected = multiValue.includes(option.id);
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onChange(
                  selected
                    ? multiValue.filter((entry) => entry !== option.id)
                    : [...multiValue, option.id],
                )}
                className={cn(
                  "flex w-full items-center gap-[10px] rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-[10px] text-left text-[14px] transition hover:border-[rgba(27,27,24,0.22)]",
                  selected && "border-[#1B1B18]",
                )}
              >
                <span className={cn(
                  "relative grid h-4 w-4 shrink-0 place-items-center rounded-[4px] border border-[rgba(27,27,24,0.22)] bg-white",
                  selected && "border-[#1B1B18] bg-[#1B1B18]",
                )}>
                  {selected ? <Check size={12} strokeWidth={2.2} className="text-white" /> : null}
                </span>
                <span>{option.label}</span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function QuestionnaireUploadField(props: {
  block: FounderQuestionnaireUploadBlock;
  requestContext?: FounderDocumentUploadRequestContext | null;
  value: unknown;
  onAnswerChange: (value: readonly FounderQuestionnaireUploadRef[] | null) => void;
}) {
  const founderEditing = useFounderPortalEditing();
  const uploads = readUploadRefs(props.value);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    const remainingSlots = Math.max(0, props.block.maxFiles - uploads.length);
    if (remainingSlots <= 0) return;

    setIsUploading(true);
    let nextUploads = [...uploads];
    for (const file of files.slice(0, remainingSlots)) {
      const uploaded = await founderEditing.uploadContextDocument({
        file,
        requestContext: props.requestContext,
        saveToDocuments: true,
      });
      if (!uploaded) continue;
      nextUploads = buildUploadAnswer({
        currentUploads: nextUploads,
        uploaded,
        file,
      });
    }
    props.onAnswerChange(nextUploads.length > 0 ? nextUploads : null);
    setIsUploading(false);
  }

  return (
    <div className="mb-6 scroll-mt-20 rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white p-4">
      <div className="mb-2 flex items-baseline gap-2">
        <span className="text-[14.5px] font-medium leading-[1.4] text-[#1B1B18]">{props.block.label}</span>
        {props.block.required ? (
          <span className={cn(
            "rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[10.5px] font-medium leading-none text-[#87857C]",
            uploads.length > 0 && "border-[rgba(31,122,77,0.18)] bg-[#E5F1EA] text-[#1F7A4D]",
          )}>
            Required
          </span>
        ) : null}
      </div>
      <p className="m-0 mb-3 text-[12.5px] leading-[1.55] text-[#87857C]">
        {props.block.helpText ?? "Upload supporting material. Files are also saved into your portal documents workspace."}
      </p>

      <input
        ref={fileInputRef}
        hidden
        accept={buildUploadAcceptValue(props.block)}
        multiple={props.block.maxFiles > 1}
        type="file"
        onChange={handleFileChange}
      />

      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading || uploads.length >= props.block.maxFiles}
        className="flex w-full items-center justify-center gap-2 rounded-[8px] border border-dashed border-[rgba(27,27,24,0.18)] bg-[#FBFBFA] px-4 py-4 text-[13px] text-[#46443E] transition hover:border-[rgba(27,27,24,0.28)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isUploading ? <LoaderCircle size={15} className="animate-spin" /> : <FileUp size={15} />}
        <span>{isUploading ? "Uploading…" : "Add document"}</span>
      </button>

      <div className="mt-2 text-[11.5px] text-[#87857C]">
        Accepts {props.block.acceptedFileTypes.join(", ").toUpperCase()} · up to {props.block.maxFiles} file{props.block.maxFiles === 1 ? "" : "s"}
      </div>

      {isUploading && founderEditing.uploadProgress ? (
        <div className="mt-3 rounded-[8px] bg-[#F6F5F2] px-3 py-2 text-[12px] text-[#46443E]">
          Uploading {founderEditing.uploadProgress.fileName} · {founderEditing.uploadProgress.percent}%
        </div>
      ) : null}

      {uploads.length > 0 ? (
        <div className="mt-4 space-y-2">
          {uploads.map((upload, index) => (
            <div key={`${upload.fileRef}:${index}`} className="flex items-center gap-3 rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] p-3">
              <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-[8px] bg-white">
                {upload.thumbnailUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt={upload.fileName ?? "Uploaded document"} src={upload.thumbnailUrl} className="h-full w-full object-cover" />
                ) : (
                  <FileText size={18} className="text-[#87857C]" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-[#1B1B18]">{upload.fileName ?? "Uploaded document"}</div>
                <div className="truncate text-[11.5px] text-[#87857C]">{formatUploadMeta(upload) || "Saved to documents workspace"}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const nextUploads = uploads.filter((_, uploadIndex) => uploadIndex !== index);
                  props.onAnswerChange(nextUploads.length > 0 ? nextUploads : null);
                }}
                className="grid h-8 w-8 place-items-center rounded-full border border-[rgba(27,27,24,0.1)] bg-white text-[#87857C] transition hover:border-[rgba(27,27,24,0.2)] hover:text-[#1B1B18]"
                aria-label={`Remove ${upload.fileName ?? "uploaded document"}`}
              >
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function QuestionnaireComposerBlockField(props: {
  block: FounderQuestionnaireBlock;
  requestContext?: FounderDocumentUploadRequestContext | null;
  value: unknown;
  onAnswerChange: (blockId: string, value: unknown) => void;
}) {
  if (props.block.kind === "question") {
    const answerType = readQuestionnaireBlockAnswerType(props.block);
    return (
      <QuestionnairePrimitiveField
        badgeLabel={answerType
          ? formatQuestionnaireBlockAnswerType(answerType)
          : props.block.metadata?.questionType
            ? formatQuestionnaireBlockQuestionType(props.block.metadata.questionType)
            : null}
        field={props.block.field}
        value={props.value}
        onChange={(value) => props.onAnswerChange(props.block.id, value)}
      />
    );
  }

  if (props.block.kind === "upload") {
    return (
      <QuestionnaireUploadField
        block={props.block}
        requestContext={props.requestContext}
        value={props.value}
        onAnswerChange={(value) => props.onAnswerChange(props.block.id, value)}
      />
    );
  }

  const requestBlock = props.block;
  const requestAnswer = readRequestAnswer(requestBlock, props.value);

  return (
    <div className="mb-6 scroll-mt-20 rounded-[10px] border border-[rgba(27,27,24,0.08)] bg-white p-4">
      <div className="mb-1 flex items-baseline gap-2">
        <span className="text-[14.5px] font-medium leading-[1.4] text-[#1B1B18]">{requestBlock.title}</span>
        {requestBlock.required ? (
          <span className={cn(
            "rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[10.5px] font-medium leading-none text-[#87857C]",
            hasQuestionnaireValue(requestAnswer?.answers) && "border-[rgba(31,122,77,0.18)] bg-[#E5F1EA] text-[#1F7A4D]",
          )}>
            Required
          </span>
        ) : null}
      </div>
      {requestBlock.description ? (
        <p className="m-0 mb-3 text-[12.5px] leading-[1.55] text-[#87857C]">{requestBlock.description}</p>
      ) : null}
      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-[#F6F5F2] px-2.5 py-1 text-[11px] font-medium uppercase tracking-[0.03em] text-[#87857C]">
        <Sparkles size={11} />
        Help request
      </div>
      {requestBlock.fields.map((field) => (
        <QuestionnairePrimitiveField
          key={field.id}
          field={field}
          value={requestAnswer?.answers?.[field.id]}
          onChange={(value) => {
            const nextAnswers: Record<string, FounderQuestionnairePrimitiveAnswerValue> = {
              ...(requestAnswer?.answers ?? {}),
              [field.id]: value as FounderQuestionnairePrimitiveAnswerValue,
            };
            const hasAnyAnswer = Object.values(nextAnswers).some((entry) => hasQuestionnaireValue(entry));
            props.onAnswerChange(
              requestBlock.id,
              hasAnyAnswer
                ? {
                    requestPurpose: "founder_help_request",
                    requestTitle: requestBlock.title,
                    requestDescription: requestBlock.description,
                    linkedRequestId: requestAnswer?.linkedRequestId ?? null,
                    linkedRequestEventId: requestAnswer?.linkedRequestEventId ?? null,
                    status: requestAnswer?.status ?? null,
                    answers: nextAnswers,
                  } satisfies FounderQuestionnaireRequestAnswerValue
                : null,
            );
          }}
        />
      ))}
    </div>
  );
}
