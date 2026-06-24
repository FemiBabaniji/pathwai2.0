import { useMemo, type RefObject } from "react";
import { ArrowLeft, ArrowUp, Check, FileText, X } from "lucide-react";
import { DeterminateProgressCard, InlineDots } from "@/components/accelerator/loading";
import { summarizeFounderWidgetLabel, type FounderEditableWidgetId } from "@/lib/accelerator/founder-profile-draft";
import {
  FOUNDER_UPDATE_TEMPLATES,
  type FounderUpdateTemplate,
  type FounderUpdateTemplateKey,
} from "@/lib/accelerator/founder-update-templates";
import type {
  FounderContextDraftPreview,
} from "@/lib/accelerator/founder-context-draft";
import type {
  PortfolioContextSubmissionKind,
  PortfolioContextVisibilityScope,
  PortfolioFounderRequest,
} from "@/lib/accelerator/portfolio";
import { cn } from "@/lib/utils";
import {
  CAPTURE_PREVIEW_DIRECTIVES,
  FOUNDER_CONTENT_ACTION_BUTTON,
  FOUNDER_CONTENT_CARD,
  FOUNDER_CONTENT_CHIP,
  FOUNDER_CONTENT_CHIP_SELECTED,
  FOUNDER_CONTENT_CHIP_UNSELECTED,
  FOUNDER_CONTENT_ICON_BUTTON,
  FOUNDER_CONTENT_INPUT,
  FOUNDER_CONTENT_KICKER,
  FOUNDER_CONTENT_PRIMARY_BUTTON,
  FOUNDER_CONTENT_SCROLL_AREA,
  FOUNDER_CONTENT_SEGMENT_TRACK,
  FOUNDER_CONTENT_TEXTAREA,
  VISIBILITY_SCOPE_OPTIONS,
} from "./constants";
import type {
  CaptureFlowStage,
  CapturePreviewDirective,
  ComposerChoiceOption,
  DocumentTargetWidgetValue,
  QuestionnaireReceipt,
} from "./types";
import {
  buildCaptureConfidenceLabel,
  buildCaptureLead,
  buildCapturePlaceholder,
  buildChangeFieldLabel,
  buildDigestLead,
  buildDocumentTargetHelper,
  buildFinalizeActionLabel,
  buildHelper,
  buildPlaceholder,
  buildRefineLead,
  buildScopeHelper,
  buildTitle,
  formatQuestionnaireSubmissionDate,
  formatRequestDate,
  formatUploadSize,
  hasQuestionnaireAnswer,
  readQuestionnaireMultiValue,
  readQuestionnaireStringValue,
} from "./utils";

type UploadProgress = {
  fileName: string;
  loaded: number;
  percent: number;
  total: number;
} | null;

type QuestionnaireModeProps = {
  mode: "questionnaire";
  aiPending: boolean;
  canSubmitQuestionnaire: boolean;
  founderLabel: string;
  onBackToInbox: () => void;
  onBackToRequestsAfterReceipt: () => void;
  onOpenSubmissionLog: () => void;
  onSubmit: () => void;
  onUpdateQuestionnaireAnswer: (questionId: string, value: unknown) => void;
  questionnaireAnswers: Record<string, unknown>;
  questionnaireReceipt: QuestionnaireReceipt | null;
  questionnaireSaveState: "saved" | "saving";
  selectedQuestionnaire: NonNullable<PortfolioFounderRequest["questionnaire"]>;
  selectedQuestionnaireAnsweredCount: number;
  selectedQuestionnaireProgressPercent: number;
  selectedQuestionnaireRequiredRemaining: number;
  selectedQuestionnaireTotalCount: number;
  selectedRequest: PortfolioFounderRequest | null;
};

type ComposeModeProps = {
  mode: "compose";
  aiPending: boolean;
  allowsPortalPublishing: boolean;
  canSubmit: boolean;
  capturePreviewDirective: CapturePreviewDirective;
  captureStage: CaptureFlowStage;
  documentTargetOptions: readonly ComposerChoiceOption<DocumentTargetWidgetValue>[];
  documentTargetWidgetId: DocumentTargetWidgetValue;
  draftPreview: FounderContextDraftPreview | null;
  fileInputRef: RefObject<HTMLInputElement | null>;
  fileRef: string;
  isCaptureFirstFlow: boolean;
  kind: PortfolioContextSubmissionKind;
  onApplyUpdateTemplate: (key: FounderUpdateTemplateKey) => void;
  onBack: () => void;
  onClose: () => void;
  onDocumentTargetWidgetIdChange: (value: DocumentTargetWidgetValue) => void;
  onFileRefChange: (value: string) => void;
  onRequestCapturePreview: (directive: Exclude<CapturePreviewDirective, null>) => void;
  onResetCaptureFlowState: () => void;
  onResetUpdateTemplateCopy: () => void;
  onSelectedFileChange: (file: File | null) => void;
  onSetSaveDocumentToPortal: (value: boolean | ((current: boolean) => boolean)) => void;
  onSetShowSecondaryTargets: (value: boolean | ((current: boolean) => boolean)) => void;
  onSubmit: () => void;
  onTextChange: (value: string) => void;
  onVisibilityScopeChange: (scope: PortfolioContextVisibilityScope) => void;
  requestInboxCount: number;
  saveDocumentToPortal: boolean;
  selectedFile: File | null;
  selectedRequest: PortfolioFounderRequest | null;
  selectedUpdateTemplate: FounderUpdateTemplate | null;
  showSecondaryTargets: boolean;
  statusMessage: string | null;
  submittedDraftText: string;
  text: string;
  updateTemplateKey: FounderUpdateTemplateKey | null;
  uploadProgress: UploadProgress;
  visibilityOptions: readonly ComposerChoiceOption<PortfolioContextVisibilityScope>[];
  visibilityScope: PortfolioContextVisibilityScope;
};

type Props = QuestionnaireModeProps | ComposeModeProps;

type ChoiceFieldProps<T extends string> = {
  ariaLabel: string;
  helper?: string;
  label: string;
  onChange: (next: T) => void;
  options: readonly ComposerChoiceOption<T>[];
  value: T;
};

function ComposerChoiceField<T extends string>({
  label,
  ariaLabel,
  value,
  options,
  onChange,
  helper,
}: ChoiceFieldProps<T>) {
  return (
    <div className="space-y-1.5">
      <div className={FOUNDER_CONTENT_KICKER}>{label}</div>
      <select
        hidden
        aria-label={ariaLabel}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <div className={FOUNDER_CONTENT_SEGMENT_TRACK}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={cn(
                FOUNDER_CONTENT_CHIP,
                selected
                  ? FOUNDER_CONTENT_CHIP_SELECTED
                  : FOUNDER_CONTENT_CHIP_UNSELECTED,
              )}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {helper ? (
        <div className="text-sm leading-6 text-[#6E6A64]">
          {helper}
        </div>
      ) : null}
    </div>
  );
}

export function ComposerPanel(props: Props) {
  if (props.mode === "questionnaire") {
    return (
      <div className="fixed inset-0 z-[160] flex flex-col overflow-hidden bg-[#FBFBFA]">
        <div className="relative h-[1.5px] bg-[#F6F5F2]">
          <div
            className={cn(
              "h-full rounded-r-full bg-[#5B3FCC] transition-[width,background-color] duration-300",
              props.selectedQuestionnaireProgressPercent === 100 && "bg-[#1F7A4D]",
            )}
            style={{ width: `${props.selectedQuestionnaireProgressPercent}%` }}
          />
        </div>

        <div className="relative flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-6 py-[14px]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={props.onBackToInbox}
              className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-[rgba(27,27,24,0.14)] bg-white text-[#87857C] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
              aria-label="Back to inbox"
            >
              <ArrowLeft size={14} strokeWidth={1.8} />
            </button>
            <div className="flex min-w-0 flex-col">
              <div className="mb-px inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                <FileText size={11} strokeWidth={1.8} className="text-[#5B3FCC]" />
                <span>Questionnaire</span>
              </div>
              <div className="max-w-[480px] truncate text-[13px] font-medium text-[#1B1B18]">
                {props.selectedRequest?.title ?? props.selectedQuestionnaire.title ?? "Questionnaire"}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-[10px]">
            <span className={cn(
              "inline-flex items-center gap-1.5 pr-1 text-[11.5px]",
              props.questionnaireSaveState === "saving" ? "text-[#5B3FCC]" : "text-[#87857C]",
            )}>
              <span className={cn(
                "h-[5px] w-[5px] rounded-full",
                props.questionnaireSaveState === "saving" ? "bg-[#5B3FCC]" : "bg-[#1F7A4D]",
              )} />
              <span>{props.questionnaireSaveState === "saving" ? "Saving…" : "Saved as draft"}</span>
            </span>
            <button
              type="button"
              onClick={props.onBackToInbox}
              className="inline-flex h-[30px] items-center rounded-[6px] px-3 text-[13px] font-[450] text-[#46443E] transition hover:bg-[#F1F0EC]"
            >
              Save &amp; close
            </button>
          </div>
        </div>

        <div className="flex flex-1 justify-center overflow-y-auto">
          {!props.questionnaireReceipt ? (
            <div className="w-full max-w-[680px] px-8 pb-[60px] pt-9">
              <div className="mb-7 border-b border-[rgba(27,27,24,0.08)] pb-[22px]">
                <div className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                  <FileText size={11} strokeWidth={1.6} />
                  <span>BFN · founder questionnaire</span>
                </div>
                <h1 className="m-0 font-['Source_Serif_4',Georgia,serif] text-[30px] font-medium leading-[1.2] tracking-[-0.014em] text-[#1B1B18]">
                  {props.selectedQuestionnaire.title ?? props.selectedRequest?.title ?? "Founder questionnaire"}
                </h1>
                {props.selectedQuestionnaire.description ? (
                  <p className="m-0 mb-4 mt-2 text-[14px] leading-[1.6] text-[#46443E]">
                    {props.selectedQuestionnaire.description}
                  </p>
                ) : null}
                <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#87857C]">
                  <span className="inline-flex items-center gap-[5px]"><b className="font-medium text-[#46443E]">{props.selectedQuestionnaire.questions.length}</b> questions</span>
                  <span className="text-[#B6B3A8]">·</span>
                  <span className="inline-flex items-center gap-[5px]">Estimated <b className="font-medium text-[#46443E]">{Math.max(1, Math.ceil(props.selectedQuestionnaire.questions.length * 1.2))} min</b></span>
                  {props.selectedRequest?.dueAt ? (
                    <>
                      <span className="text-[#B6B3A8]">·</span>
                      <span className="inline-flex items-center gap-[5px]">Due <b className="font-medium text-[#46443E]">{formatRequestDate(props.selectedRequest.dueAt)}</b></span>
                    </>
                  ) : null}
                </div>
              </div>

              <div>
                {props.selectedQuestionnaire.questions.map((question) => {
                  const value = props.questionnaireAnswers[question.id];
                  const stringValue = readQuestionnaireStringValue(value);
                  const multiValue = readQuestionnaireMultiValue(value);
                  const answered = hasQuestionnaireAnswer(value);

                  return (
                    <div key={question.id} className="mb-6 scroll-mt-20">
                      <div className="mb-[6px] flex items-baseline gap-2">
                        <span className="text-[14.5px] font-medium leading-[1.4] text-[#1B1B18]">
                          {question.label}
                        </span>
                        {question.required ? (
                          <span className={cn(
                            "rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2] px-[7px] py-[2px] text-[10.5px] font-medium leading-none text-[#87857C]",
                            answered && "border-[rgba(31,122,77,0.18)] bg-[#E5F1EA] text-[#1F7A4D]",
                          )}>
                            Required
                          </span>
                        ) : null}
                      </div>
                      {question.helpText ? (
                        <p className="m-0 mb-[10px] text-[12.5px] leading-[1.55] text-[#87857C]">
                          {question.helpText}
                        </p>
                      ) : null}

                      {(question.type === "text" || question.type === "number" || question.type === "date") ? (
                        <input
                          type={question.type === "number" ? "number" : question.type === "date" ? "date" : "text"}
                          value={question.type === "number" && typeof value === "number" ? String(value) : stringValue}
                          onChange={(event) => props.onUpdateQuestionnaireAnswer(question.id, event.target.value)}
                          placeholder={question.type === "number" ? "0" : "Write your answer..."}
                          className="w-full rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-3 text-[14px] leading-[1.6] text-[#1B1B18] outline-none transition placeholder:text-[#B6B3A8] focus:border-[#87857C] focus:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]"
                        />
                      ) : null}

                      {question.type === "textarea" ? (
                        <textarea
                          value={stringValue}
                          onChange={(event) => props.onUpdateQuestionnaireAnswer(question.id, event.target.value)}
                          placeholder="Write your answer..."
                          className="min-h-[100px] w-full resize-y rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 py-3 text-[14px] leading-[1.6] text-[#1B1B18] outline-none transition placeholder:text-[#B6B3A8] focus:border-[#87857C] focus:shadow-[0_0_0_3px_rgba(27,27,24,0.05)]"
                        />
                      ) : null}

                      {question.type === "single_select" ? (
                        <div className="flex flex-col gap-[6px]">
                          {question.options.map((option) => {
                            const selected = value === option.id;
                            return (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => props.onUpdateQuestionnaireAnswer(question.id, option.id)}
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

                      {question.type === "multi_select" ? (
                        <div className="flex flex-col gap-[6px]">
                          {question.options.map((option) => {
                            const selected = multiValue.includes(option.id);
                            return (
                              <button
                                key={option.id}
                                type="button"
                                onClick={() => props.onUpdateQuestionnaireAnswer(
                                  question.id,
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
                                  {selected ? (
                                    <Check size={12} strokeWidth={2.2} className="text-white" />
                                  ) : null}
                                </span>
                                <span>{option.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
              <div className="mb-[18px] grid h-14 w-14 place-items-center rounded-full bg-[#E5F1EA] text-[#1F7A4D]">
                <Check size={26} strokeWidth={2.4} />
              </div>
              <h2 className="m-0 mb-2 font-['Source_Serif_4',Georgia,serif] text-[24px] font-medium tracking-[-0.012em] text-[#1B1B18]">
                Thanks — your check-in is in.
              </h2>
              <p className="m-0 mb-[22px] max-w-[360px] text-[13.5px] leading-[1.55] text-[#46443E]">
                The BFN team has been notified. Your latest answers are now the current saved version. You can edit and re-submit anytime before the next quarterly cycle.
              </p>

              <div className="mb-[22px] w-full max-w-[420px] rounded-[8px] border border-[rgba(27,27,24,0.08)] bg-white px-4 py-[14px] text-left">
                <div className="mb-2 flex items-center justify-between text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                  <span>Submission receipt</span>
                  <span className="font-['JetBrains_Mono',monospace] text-[10px] text-[#87857C]">
                    {props.questionnaireReceipt.responseId}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-b border-[rgba(27,27,24,0.08)] py-[5px] text-[12.5px]">
                  <span className="text-[#87857C]">Questionnaire</span>
                  <span className="font-medium text-[#1B1B18]">{props.questionnaireReceipt.requestTitle}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-[rgba(27,27,24,0.08)] py-[5px] text-[12.5px]">
                  <span className="text-[#87857C]">Submitted by</span>
                  <span className="font-medium text-[#1B1B18]">{props.founderLabel}</span>
                </div>
                <div className="flex items-baseline justify-between border-b border-[rgba(27,27,24,0.08)] py-[5px] text-[12.5px]">
                  <span className="text-[#87857C]">Submitted at</span>
                  <span className="font-medium text-[#1B1B18]">{formatQuestionnaireSubmissionDate(props.questionnaireReceipt.submittedAt)}</span>
                </div>
                <div className="flex items-baseline justify-between py-[5px] text-[12.5px]">
                  <span className="text-[#87857C]">Questions answered</span>
                  <span className="font-medium text-[#1B1B18]">{props.questionnaireReceipt.answeredCount} of {props.questionnaireReceipt.totalCount}</span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={props.onOpenSubmissionLog}
                  className="inline-flex h-[30px] items-center gap-1.5 rounded-[6px] border border-[rgba(27,27,24,0.14)] bg-white px-3 text-[13px] font-[450] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                >
                  <FileText size={14} strokeWidth={1.6} />
                  <span>View in submission log</span>
                </button>
                <button
                  type="button"
                  onClick={props.onBackToRequestsAfterReceipt}
                  className="inline-flex h-[30px] items-center rounded-[6px] bg-[#1B1B18] px-3 text-[13px] font-[450] text-white transition hover:bg-black"
                >
                  Back to inbox
                </button>
              </div>
            </div>
          )}
        </div>

        {!props.questionnaireReceipt ? (
          <div className="flex shrink-0 items-center gap-3 border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-6 py-[14px]">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <div className="inline-flex items-center gap-2">
                <span className="whitespace-nowrap text-[12px] tabular-nums text-[#46443E]">
                  <b className="font-medium text-[#1B1B18]">{props.selectedQuestionnaireAnsweredCount}</b> of <b className="font-medium text-[#1B1B18]">{props.selectedQuestionnaireTotalCount}</b> answered
                </span>
                <span className="h-1 w-[100px] overflow-hidden rounded-full bg-[#F6F5F2]">
                  <span
                    className={cn(
                      "block h-full rounded-full bg-[#5B3FCC] transition-[width,background-color] duration-300",
                      props.selectedQuestionnaireProgressPercent === 100 && "bg-[#1F7A4D]",
                    )}
                    style={{ width: `${props.selectedQuestionnaireProgressPercent}%` }}
                  />
                </span>
              </div>
              <span className={cn(
                "ml-2 text-[11.5px]",
                props.selectedQuestionnaireRequiredRemaining === 0 ? "text-[#1F7A4D]" : "text-[#87857C]",
              )}>
                {props.selectedQuestionnaireRequiredRemaining === 0
                  ? "All required answered"
                  : `${props.selectedQuestionnaireRequiredRemaining} required remaining`}
              </span>
            </div>
            <button
              type="button"
              onClick={props.onSubmit}
              disabled={!props.canSubmitQuestionnaire || props.aiPending}
              className="inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-full bg-[#1B1B18] px-[18px] text-[13px] font-medium text-white transition hover:-translate-y-px hover:bg-black disabled:cursor-not-allowed disabled:bg-[#F6F5F2] disabled:text-[#B6B3A8]"
            >
              {props.aiPending ? (
                <InlineDots className="text-white" />
              ) : (
                <>
                  <Check size={12} strokeWidth={2} />
                  <span>Submit</span>
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  const previewConfidenceLabel = buildCaptureConfidenceLabel(props.draftPreview?.confidence ?? null);
  const previewPrimaryTarget = props.draftPreview?.targetWidgetCandidates[0] ?? null;
  const previewSecondaryTargets = props.draftPreview?.targetWidgetCandidates.slice(1) ?? [];
  const visibilityHelper = useMemo(() => (
    VISIBILITY_SCOPE_OPTIONS.find((option) => option.value === props.visibilityScope)?.description
  ), [props.visibilityScope]);

  return (
    <div className="flex h-[min(78vh,760px)] flex-col bg-[#FBFBFA] p-5">
      <div className="flex items-start justify-between gap-4 border-b border-[rgba(27,27,24,0.08)] pb-4">
        <div className="flex items-start gap-2">
          {props.isCaptureFirstFlow && props.captureStage === "digesting" ? (
            <div className="h-7 w-7 shrink-0" />
          ) : (
            <button
              type="button"
              onClick={() => {
                if (props.isCaptureFirstFlow && props.captureStage === "refine") {
                  props.onResetCaptureFlowState();
                  return;
                }

                props.onBack();
              }}
              className={FOUNDER_CONTENT_ICON_BUTTON}
              aria-label={
                props.isCaptureFirstFlow && props.captureStage === "refine"
                  ? "Back to note"
                  : props.selectedRequest || props.requestInboxCount > 0
                    ? "Back to founder inbox"
                    : "Back to content types"
              }
            >
              <ArrowLeft size={13} />
            </button>
          )}
          <div className="pt-1">
            <div className={FOUNDER_CONTENT_KICKER}>
              {buildTitle(props.kind)}
            </div>
            {props.selectedRequest ? (
              <div className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-[#111215]">
                {props.selectedRequest.title}
              </div>
            ) : null}
            <div className="mt-1 max-w-[312px] text-[15px] leading-7 text-[#6E6A64]">
              {props.isCaptureFirstFlow
                ? (
                    props.captureStage === "capture"
                      ? buildCaptureLead(props.kind as Extract<PortfolioContextSubmissionKind, "text" | "context">)
                      : props.captureStage === "digesting"
                        ? buildDigestLead(props.kind as Extract<PortfolioContextSubmissionKind, "text" | "context">)
                        : buildRefineLead(props.kind as Extract<PortfolioContextSubmissionKind, "text" | "context">)
                  )
                : buildHelper(props.kind, props.selectedUpdateTemplate)}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={props.onClose}
          className={FOUNDER_CONTENT_ICON_BUTTON}
          aria-label="Close composer"
        >
          <X size={13} />
        </button>
      </div>

      {props.isCaptureFirstFlow ? (
        <>
          <div className="mt-4 flex min-h-0 flex-1 flex-col">
            {props.captureStage === "capture" ? (
              <div className={cn(FOUNDER_CONTENT_CARD, "flex min-h-0 flex-1 flex-col rounded-[22px] px-4 py-4")}>
                <textarea
                  value={props.text}
                  onChange={(event) => props.onTextChange(event.target.value)}
                  placeholder={buildCapturePlaceholder(props.kind as Extract<PortfolioContextSubmissionKind, "text" | "context">)}
                  className={cn(FOUNDER_CONTENT_TEXTAREA, "min-h-0 flex-1 text-[16px] leading-8")}
                />
              </div>
            ) : null}

            {props.captureStage === "digesting" ? (
              <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="rounded-[18px] border border-[#ECEDE8] bg-[#FAFAF8] px-4 py-4">
                  <div className={FOUNDER_CONTENT_KICKER}>
                    You said
                  </div>
                  <div className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-[#181714]">
                    {props.submittedDraftText}
                  </div>
                </div>

                <div className={cn(FOUNDER_CONTENT_CARD, "flex min-h-0 flex-1 flex-col justify-between rounded-[22px] px-4 py-4")}>
                  <div>
                    <div className="flex items-center gap-2 text-[13px] font-medium text-[#181714]">
                      <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[#181714]" />
                      AI and system are digesting the note
                    </div>
                    <div className="mt-4 space-y-2 text-sm leading-6 text-[#6E6A64]">
                      <div>Reading note</div>
                      <div>Understanding context</div>
                      <div>Preparing suggested update</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {props.captureStage === "refine" ? (
              <div className={FOUNDER_CONTENT_SCROLL_AREA}>
                <div className="space-y-3 pb-1 pr-1">
                  <div className="rounded-[18px] border border-[#ECEDE8] bg-[#FAFAF8] px-4 py-4">
                    <div className={FOUNDER_CONTENT_KICKER}>
                      You said
                    </div>
                    <div className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-[#181714]">
                      {props.submittedDraftText}
                    </div>
                  </div>

                  <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                    <div className="flex items-center justify-between gap-3">
                      <div className={FOUNDER_CONTENT_KICKER}>
                        Pathwai understood
                      </div>
                      {previewConfidenceLabel ? (
                        <div className="rounded-full border border-[#E8E9E3] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-semibold text-[#6E6A64]">
                          {previewConfidenceLabel}
                        </div>
                      ) : null}
                    </div>
                    <div className="mt-2 text-[15px] leading-7 text-[#181714]">
                      {props.draftPreview?.digestSummary}
                    </div>
                    {props.draftPreview?.extractedFacts.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {props.draftPreview.extractedFacts.map((fact) => (
                          <div
                            key={fact}
                            className="rounded-full border border-[#E8E9E3] bg-[#FAFAF8] px-3 py-1.5 text-[12px] font-medium text-[#4F4A43]"
                          >
                            {fact}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>

                  <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                    <div className={FOUNDER_CONTENT_KICKER}>
                      This may affect
                    </div>
                    {previewPrimaryTarget ? (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <div className="rounded-full border border-[#DADBD5] bg-[#FAFAF8] px-3 py-1.5 text-[12px] font-semibold text-[#181714]">
                          {previewPrimaryTarget.label}
                        </div>
                        {previewSecondaryTargets.length > 0 ? (
                          <button
                            type="button"
                            onClick={() => props.onSetShowSecondaryTargets((current) => !current)}
                            className="rounded-full border border-[#E8E9E3] bg-white px-3 py-1.5 text-[12px] font-medium text-[#6E6A64] transition hover:bg-[#F6F6F3]"
                          >
                            {props.showSecondaryTargets
                              ? "Hide other surfaces"
                              : `Show ${previewSecondaryTargets.length} more surface${previewSecondaryTargets.length === 1 ? "" : "s"}`}
                          </button>
                        ) : null}
                      </div>
                    ) : (
                      <div className="mt-3 rounded-full border border-[#E8E9E3] bg-[#FAFAF8] px-3 py-1.5 text-[12px] font-semibold text-[#181714]">
                        General founder context
                      </div>
                    )}
                    {props.showSecondaryTargets && previewSecondaryTargets.length > 0 ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {previewSecondaryTargets.map((target) => (
                          <div
                            key={target.widgetId}
                            className="rounded-full border border-[#E8E9E3] bg-white px-3 py-1.5 text-[12px] font-medium text-[#6E6A64]"
                          >
                            {target.label}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {props.draftPreview?.targetWidgetRationale ? (
                      <div className="mt-3 text-sm leading-6 text-[#6E6A64]">
                        {props.draftPreview.targetWidgetRationale}
                      </div>
                    ) : null}
                  </div>

                  <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                    <div className={FOUNDER_CONTENT_KICKER}>
                      What changes
                    </div>
                    {props.draftPreview?.proposal.changes.length ? (
                      <div className="mt-3 space-y-3">
                        {props.draftPreview.proposal.changes.map((change) => (
                          <div
                            key={`${change.draftKey}:${change.canonicalPath}`}
                            className="rounded-[16px] border border-[#ECEDE8] bg-[#FAFAF8] px-4 py-4"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              {change.widgetId ? (
                                <div className="rounded-full border border-[#E1E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#181714]">
                                  {summarizeFounderWidgetLabel(change.widgetId)}
                                </div>
                              ) : null}
                              <div className="text-[12px] font-semibold text-[#6E6A64]">
                                {buildChangeFieldLabel(change.canonicalPath)}
                              </div>
                            </div>
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                              <div className="rounded-[14px] border border-[#E8E9E3] bg-white px-3 py-3">
                                <div className={FOUNDER_CONTENT_KICKER}>
                                  Before
                                </div>
                                <div className="mt-2 text-sm leading-6 text-[#6E6A64]">
                                  {change.previousValue || "No published value yet."}
                                </div>
                              </div>
                              <div className="rounded-[14px] border border-[#DADBD5] bg-white px-3 py-3">
                                <div className={FOUNDER_CONTENT_KICKER}>
                                  After
                                </div>
                                <div className="mt-2 text-sm leading-6 text-[#181714]">
                                  {change.proposedValue || "Pathwai recommends clearing this value."}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="mt-3 text-sm leading-6 text-[#6E6A64]">
                        Pathwai understood the note, but it is treating it as context instead of proposing a founder-visible change yet.
                      </div>
                    )}
                  </div>

                  {props.draftPreview?.sourceAnchors.length ? (
                    <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                      <div className={FOUNDER_CONTENT_KICKER}>
                        Why
                      </div>
                      <div className="mt-3 space-y-3">
                        {props.draftPreview.sourceAnchors.map((anchor, index) => (
                          <div
                            key={`${anchor.label}:${anchor.title ?? "anchor"}:${index}`}
                            className="rounded-[16px] border border-[#ECEDE8] bg-[#FAFAF8] px-4 py-4"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="rounded-full border border-[#E1E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#181714]">
                                {anchor.label}
                              </div>
                              {anchor.documentClassificationLabel ? (
                                <div className="rounded-full border border-[#E1E2DC] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#8E5A12]">
                                  {anchor.documentClassificationLabel}
                                </div>
                              ) : null}
                              {anchor.fileRef ? (
                                <a
                                  href={anchor.fileRef}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-[11px] font-semibold text-[#181714] underline-offset-2 hover:underline"
                                >
                                  Open source
                                </a>
                              ) : null}
                            </div>
                            {anchor.title ? (
                              <div className="mt-3 text-sm font-semibold text-[#181714]">
                                {anchor.title}
                              </div>
                            ) : null}
                            {anchor.excerpt ? (
                              <div className="mt-2 text-sm leading-6 text-[#6E6A64]">
                                {anchor.excerpt}
                              </div>
                            ) : null}
                            {anchor.supportingNote ? (
                              <div className="mt-2 text-xs leading-5 text-[#8A847C]">
                                Founder note: {anchor.supportingNote}
                              </div>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                    <div className={FOUNDER_CONTENT_KICKER}>
                      Try a different read
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {CAPTURE_PREVIEW_DIRECTIVES.map((directive) => {
                        const selected = props.capturePreviewDirective === directive.value;
                        return (
                          <button
                            key={directive.value}
                            type="button"
                            disabled={props.aiPending}
                            onClick={() => props.onRequestCapturePreview(directive.value)}
                            className={cn(
                              FOUNDER_CONTENT_CHIP,
                              selected ? FOUNDER_CONTENT_CHIP_SELECTED : FOUNDER_CONTENT_CHIP_UNSELECTED,
                            )}
                          >
                            {directive.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <ComposerChoiceField
                    label="Use this as"
                    ariaLabel="Visibility scope"
                    value={props.visibilityScope}
                    options={props.visibilityOptions}
                    onChange={props.onVisibilityScopeChange}
                    helper={visibilityHelper}
                  />
                </div>
              </div>
            ) : null}
          </div>

          {props.captureStage === "digesting" ? (
            <div className="mt-4 border-t border-[rgba(27,27,24,0.08)] pt-4 text-[11.5px] leading-5 text-[#87857C]">
              Pathwai will surface the usage decision as soon as it has enough signal.
            </div>
          ) : (
            <div className="mt-4 flex items-end justify-between gap-4 border-t border-[rgba(27,27,24,0.08)] pt-4">
              <div className="max-w-[280px] text-[11.5px] leading-5 text-[#87857C]">
                {props.captureStage === "capture"
                  ? "Start with the note. Pathwai will handle the specifics after it understands what you mean."
                  : "Nothing publishes until you finalize where Pathwai should use this."}
              </div>
              {props.captureStage === "refine" ? (
                <button
                  type="button"
                  onClick={props.onSubmit}
                  disabled={!props.canSubmit || props.aiPending}
                  className={FOUNDER_CONTENT_PRIMARY_BUTTON}
                  aria-label={buildFinalizeActionLabel(props.visibilityScope)}
                >
                  {buildFinalizeActionLabel(props.visibilityScope)}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={props.onSubmit}
                  disabled={!props.canSubmit || props.aiPending}
                  className={cn(FOUNDER_CONTENT_PRIMARY_BUTTON, "gap-2 px-3")}
                  aria-label="Send founder update"
                >
                  {props.aiPending ? (
                    <InlineDots className="text-white" />
                  ) : (
                    <>
                      <ArrowUp size={14} />
                      <span>Send</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="mt-4 flex min-h-0 flex-1 flex-col gap-3">
            <div className={FOUNDER_CONTENT_SCROLL_AREA}>
              <div className="space-y-3 pb-1">
                <ComposerChoiceField
                  label="Visibility"
                  ariaLabel="Visibility scope"
                  value={props.visibilityScope}
                  options={props.visibilityOptions}
                  onChange={props.onVisibilityScopeChange}
                  helper={visibilityHelper}
                />

                {props.kind === "update" ? (
                  <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className={FOUNDER_CONTENT_KICKER}>
                          Update template
                        </div>
                        <div className="mt-2 max-w-[292px] text-sm leading-6 text-[#6E6A64]">
                          Start from a structured prompt so Pathwai can update your portal and matchmaking more accurately.
                        </div>
                      </div>
                      {props.selectedUpdateTemplate ? (
                        <button
                          type="button"
                          onClick={props.onResetUpdateTemplateCopy}
                          className={cn(FOUNDER_CONTENT_ACTION_BUTTON, "shrink-0")}
                        >
                          Reset copy
                        </button>
                      ) : null}
                    </div>

                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {FOUNDER_UPDATE_TEMPLATES.map((template) => {
                        const selected = template.key === props.updateTemplateKey;
                        return (
                          <button
                            key={template.key}
                            type="button"
                            onClick={() => props.onApplyUpdateTemplate(template.key)}
                            className={cn(
                              "flex h-full flex-col rounded-[18px] border px-4 py-3 text-left transition",
                              selected
                                ? "border-[#DDD9D1] bg-[#F6F5F1] text-[#181714] shadow-[0_10px_24px_rgba(34,31,25,0.08)]"
                                : "border-[#E3E4DE] bg-white text-[#111215] hover:bg-[#F6F6F3]",
                            )}
                          >
                            <div className="text-[15px] font-semibold tracking-[-0.02em]">
                              {template.label}
                            </div>
                            <div
                              className="mt-2 text-[14px] leading-6"
                              style={{
                                color: selected ? "#5F5A52" : "#6E6A64",
                              }}
                            >
                              {template.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {props.selectedUpdateTemplate ? (
                      <div className="mt-4 rounded-[18px] border border-[#ECEDE8] bg-[#FAFAF8] px-4 py-3">
                        <div className={FOUNDER_CONTENT_KICKER}>
                          Prompt guide
                        </div>
                        <div className="mt-2 space-y-1 text-sm leading-6 text-[#6E6A64]">
                          {props.selectedUpdateTemplate.prompts.map((prompt) => (
                            <div key={prompt}>{prompt}</div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                {props.kind === "document" ? (
                  <>
                    <div className="space-y-2 border-b border-[#EFEEE9] pb-3">
                      <select
                        hidden
                        aria-label="Document target widget"
                        value={props.documentTargetWidgetId}
                        onChange={(event) => props.onDocumentTargetWidgetIdChange(event.target.value as FounderEditableWidgetId | "")}
                      >
                        {props.documentTargetOptions.map((option) => (
                          <option key={option.value || "auto"} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                      <div>
                        <div className={FOUNDER_CONTENT_KICKER}>
                          Focus widget
                        </div>
                      </div>
                      <div className={FOUNDER_CONTENT_SEGMENT_TRACK}>
                        {props.documentTargetOptions.map((option) => {
                          const selected = option.value === props.documentTargetWidgetId;
                          return (
                            <button
                              key={option.value || "auto"}
                              type="button"
                              onClick={() => props.onDocumentTargetWidgetIdChange(option.value)}
                              className={cn(
                                FOUNDER_CONTENT_CHIP,
                                selected
                                  ? FOUNDER_CONTENT_CHIP_SELECTED
                                  : FOUNDER_CONTENT_CHIP_UNSELECTED,
                              )}
                            >
                              {option.label}
                            </button>
                          );
                        })}
                      </div>
                      <div className="text-sm leading-6 text-[#6E6A64]">
                        {buildDocumentTargetHelper(props.documentTargetWidgetId)}
                      </div>

                      {props.allowsPortalPublishing ? (
                        <>
                          <input
                            hidden
                            type="checkbox"
                            checked={props.saveDocumentToPortal}
                            onChange={(event) => props.onSetSaveDocumentToPortal(event.target.checked)}
                          />
                          <div className="flex items-center justify-between gap-3 border-t border-[#EFEEE9] pt-3">
                            <div className="min-w-0">
                              <div className={FOUNDER_CONTENT_KICKER}>
                                Also save to portal
                              </div>
                              <div className="mt-1 max-w-[250px] text-sm leading-6 text-[#6E6A64]">
                                Add the uploaded file to the Documents widget.
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => props.onSetSaveDocumentToPortal((current) => !current)}
                              className={cn(
                                FOUNDER_CONTENT_CHIP,
                                props.saveDocumentToPortal
                                  ? FOUNDER_CONTENT_CHIP_SELECTED
                                  : "border-[#E1DED7] bg-white text-[#6E6A64] hover:bg-[#F6F6F3]",
                              )}
                            >
                              {props.saveDocumentToPortal ? <Check size={14} /> : null}
                              <span>{props.saveDocumentToPortal ? "On" : "Off"}</span>
                            </button>
                          </div>
                        </>
                      ) : (
                        <div className="rounded-[16px] border border-dashed border-[#E0E1DB] px-4 py-3 text-sm leading-6 text-[#6E6A64]">
                          Direct file upload is only available when the document is publishable to the portal.
                        </div>
                      )}
                    </div>

                    {props.allowsPortalPublishing ? (
                      <>
                        <input
                          ref={props.fileInputRef}
                          type="file"
                          accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
                          className="hidden"
                          onChange={(event) => {
                            const nextFile = event.target.files?.[0] ?? null;
                            props.onSelectedFileChange(nextFile);
                          }}
                        />

                        <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className={FOUNDER_CONTENT_KICKER}>
                                Upload file
                              </div>
                              <div className="mt-2 text-sm leading-6 text-[#6E6A64]">
                                {props.selectedFile ? props.selectedFile.name : "PDF, deck, spreadsheet, or supporting document"}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => props.fileInputRef.current?.click()}
                              className={cn(FOUNDER_CONTENT_ACTION_BUTTON, "shrink-0")}
                            >
                              {props.selectedFile ? "Replace" : "Choose file"}
                            </button>
                          </div>
                        </div>
                      </>
                    ) : null}

                    <div className={cn(FOUNDER_CONTENT_CARD, "px-4 py-4")}>
                      <label className={FOUNDER_CONTENT_KICKER}>
                        Document link
                      </label>
                      <input
                        value={props.fileRef}
                        onChange={(event) => props.onFileRefChange(event.target.value)}
                        placeholder="https://drive.google.com/... or a public PDF link"
                        className={cn(FOUNDER_CONTENT_INPUT, "mt-3 border-[#ECEDE8]")}
                      />
                    </div>
                  </>
                ) : null}

                <div className={cn(FOUNDER_CONTENT_CARD, "rounded-[22px] px-4 py-4")}>
                  <textarea
                    value={props.text}
                    onChange={(event) => props.onTextChange(event.target.value)}
                    placeholder={buildPlaceholder(props.kind, props.selectedUpdateTemplate)}
                    className={FOUNDER_CONTENT_TEXTAREA}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-end justify-between gap-4 border-t border-[rgba(27,27,24,0.08)] pt-4">
            <div className="max-w-[280px] text-[11.5px] leading-5 text-[#87857C]">
              {props.kind === "document" && props.allowsPortalPublishing
                ? "Use notes, a file, a link, or all three. The file can also be attached to the Documents widget."
                : buildScopeHelper(props.visibilityScope)}
            </div>
            <button
              type="button"
              onClick={props.onSubmit}
              disabled={!props.canSubmit || props.aiPending}
              className={cn(FOUNDER_CONTENT_PRIMARY_BUTTON, "gap-2 px-3")}
              aria-label="Send founder update"
            >
              {props.aiPending ? (
                <InlineDots className="text-white" />
              ) : (
                <>
                  <ArrowUp size={14} />
                  <span>Send</span>
                </>
              )}
            </button>
          </div>
        </>
      )}

      {props.uploadProgress ? (
        <div className="mt-3">
          <DeterminateProgressCard
            title="Uploading founder document"
            subtitle={props.uploadProgress.fileName}
            percent={props.uploadProgress.percent}
            status={props.uploadProgress.percent >= 100 ? "Upload complete" : "Uploading to the founder portal…"}
            metaLeft={`${formatUploadSize(props.uploadProgress.loaded)} of ${formatUploadSize(props.uploadProgress.total)}`}
            tone={props.uploadProgress.percent >= 100 ? "success" : "magic"}
          />
        </div>
      ) : null}

      {props.statusMessage ? (
        <div className="mt-3 text-sm leading-6 text-[#6E6A64]" aria-live="polite">
          {props.statusMessage}
        </div>
      ) : null}
    </div>
  );
}
