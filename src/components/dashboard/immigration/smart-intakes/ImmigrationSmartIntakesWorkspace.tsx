"use client";

import { Suspense, use, useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  MoreHorizontal,
  X,
} from "lucide-react";
import {
  PORTAL_WORKSPACE_TOKENS,
  WorkspaceBadge,
  WorkspaceSegmentedControl,
} from "@/components/portal-system/WorkspaceSurfacePrimitives";
import {
  SmartIntakeMappingTag,
  SmartIntakeSourceTag,
} from "@/components/immigration/smart-intakes/SmartIntakeSurfacePrimitives";
import type {
  SmartIntakeBankFormCatalogReadinessState,
  SmartIntakeBankFormCoverageItem,
  SmartIntakeBankInputType,
  SmartIntakeBankQuestionSummary,
  SmartIntakeBankFormSufficiencyStatus,
  SmartIntakeBankFormWorkflowClass,
  SmartIntakeBankWorkspaceData,
} from "@/lib/immigration/smart-intakes/types";

type DeliveryChannel = "email" | "portal" | "sms";
type DrawerState = "delivery" | "question" | null;

const PAGE_SIZE_OPTIONS = [12, 24, 48] as const;
const DEFAULT_PAGE_SIZE = PAGE_SIZE_OPTIONS[0];

function MetaPill({ children }: { children: ReactNode }) {
  return (
    <span
      className="inline-flex rounded-full border px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.04em]"
      style={{
        background: "var(--color-bfn-surface)",
        borderColor: "var(--color-bfn-line-2)",
        color: "var(--color-bfn-ink-2)",
      }}
    >
      {children}
    </span>
  );
}

function readRequired(validationJson: Record<string, unknown>) {
  return validationJson.required !== false;
}

function formSourceLabel(form: SmartIntakeBankFormCoverageItem) {
  return form.officialFormCode.startsWith("IMM") || form.officialFormCode.startsWith("Schedule")
    ? "IRCC"
    : "MAPLE";
}

function formTone(form: SmartIntakeBankFormCoverageItem) {
  if (form.slug === "imm5406") return "#356558";
  if (form.slug === "imm5707") return "#5747A4";
  if (form.slug === "pof" || form.slug === "employer") return "#684A26";
  if (form.slug === "imm5645") return "#5E564C";
  return "#7D5A23";
}

function inputTypeLabel(inputType: SmartIntakeBankInputType) {
  switch (inputType) {
    case "boolean":
      return "Boolean";
    case "date":
      return "Date";
    case "file":
      return "File upload";
    case "longtext":
      return "Long-form";
    case "multi_select":
      return "Multi-select";
    case "number":
      return "Number";
    case "repeating":
      return "Repeating";
    case "select":
      return "Select";
    case "structured":
      return "Structured";
    case "text":
    default:
      return "Short answer";
  }
}

function previewPlaceholder(inputType: SmartIntakeBankInputType) {
  switch (inputType) {
    case "date":
      return "YYYY-MM-DD";
    case "number":
      return "Number";
    case "select":
      return "Select one option";
    case "multi_select":
      return "Choose one or more options";
    case "structured":
      return "Structured answer";
    case "repeating":
      return "Repeating entries";
    case "longtext":
      return "Long-form answer";
    case "boolean":
      return "Yes / No";
    case "file":
      return "File upload";
    case "text":
    default:
      return "Short answer";
  }
}

function workflowClassLabel(workflowClass: SmartIntakeBankFormWorkflowClass) {
  switch (workflowClass) {
    case "current_pdf_target":
      return "Current PDF target";
    case "normalized_target":
      return "Normalized target";
    case "manual_supporting":
      return "Manual artifact";
    case "exception_only":
      return "Exception flow";
    default:
      return "Catalog entry";
  }
}

function sufficiencyLabel(status: SmartIntakeBankFormSufficiencyStatus) {
  switch (status) {
    case "sufficient":
      return "Bank sufficient";
    case "partial":
      return "Bank partial";
    case "insufficient":
      return "Bank insufficient";
    case "normalized_target":
      return "Normalized";
    case "manual_supporting":
      return "Manual";
    case "exception_only":
      return "Exception";
    default:
      return status;
  }
}

function FormFilterChip({
  active,
  count,
  label,
  onClick,
}: {
  active: boolean;
  count?: number;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] transition"
      style={{
        background: active ? "rgba(91,63,204,0.08)" : "var(--color-bfn-surface)",
        borderColor: active ? "rgba(91,63,204,0.22)" : "var(--color-bfn-line-2)",
        color: active ? "#5B3FCC" : "var(--color-bfn-ink-2)",
      }}
    >
      <span>{label}</span>
      {typeof count === "number" ? (
        <span
          className="rounded-full px-1.5 py-0.5 text-[10px]"
          style={{
            background: active ? "rgba(91,63,204,0.12)" : "var(--color-bfn-surface-alt)",
            color: active ? "#5B3FCC" : "var(--color-bfn-ink-3)",
          }}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

function catalogReadinessStyles(state: SmartIntakeBankFormCatalogReadinessState) {
  switch (state) {
    case "ready_now":
      return {
        background: "rgba(31, 111, 76, 0.10)",
        borderColor: "rgba(31, 111, 76, 0.18)",
        color: "#1F6F4C",
      };
    case "candidate_gap":
      return {
        background: "rgba(166, 113, 34, 0.10)",
        borderColor: "rgba(166, 113, 34, 0.18)",
        color: "#8A5A13",
      };
    case "manual_supporting":
      return {
        background: "rgba(79, 84, 97, 0.10)",
        borderColor: "rgba(79, 84, 97, 0.18)",
        color: "#4F5461",
      };
    case "exception_only":
      return {
        background: "rgba(128, 84, 36, 0.10)",
        borderColor: "rgba(128, 84, 36, 0.18)",
        color: "#805424",
      };
    case "needs_correction":
    default:
      return {
        background: "rgba(152, 54, 54, 0.10)",
        borderColor: "rgba(152, 54, 54, 0.18)",
        color: "#983636",
      };
  }
}

function CatalogReadinessPill({
  label,
  state,
}: {
  label: string;
  state: SmartIntakeBankFormCatalogReadinessState;
}) {
  const styles = catalogReadinessStyles(state);
  return (
    <span
      className="inline-flex rounded-full border px-2.5 py-1 text-[10.5px] font-medium uppercase tracking-[0.04em]"
      style={styles}
    >
      {label}
    </span>
  );
}

function FormCatalogCard({
  active,
  form,
  onSelect,
}: {
  active: boolean;
  form: SmartIntakeBankFormCoverageItem;
  onSelect: () => void;
}) {
  const mappedLabel = `${form.mappedRequirementCount}/${form.questionCount} mapped`;
  const titleMismatch = form.currentIrccTitle && form.currentIrccTitle !== form.title;
  return (
    <button
      type="button"
      onClick={onSelect}
      className="w-full rounded-[18px] border p-4 text-left transition"
      style={{
        background: active ? "rgba(27,27,24,0.03)" : "var(--color-bfn-surface)",
        borderColor: active ? "var(--color-bfn-ink)" : "var(--color-bfn-line)",
        boxShadow: active ? "0 1px 2px rgba(27,27,24,0.06)" : "0 1px 2px rgba(27,27,24,0.03)",
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <WorkspaceBadge tone="neutral" value={formSourceLabel(form)} />
            <MetaPill>{form.deliveryModeLabel}</MetaPill>
          </div>
          <div className="mt-3 text-[12px] uppercase tracking-[0.05em]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {form.officialFormCode}
          </div>
          <div className="mt-1 text-[15px] font-medium leading-5" style={{ color: "var(--color-bfn-ink)" }}>
            {form.title}
          </div>
        </div>
        <CatalogReadinessPill label={form.readinessLabel} state={form.readinessState} />
      </div>

      {titleMismatch ? (
        <div className="mt-3 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          Current IRCC naming: <span style={{ color: "var(--color-bfn-ink)" }}>{form.currentIrccTitle}</span>
        </div>
      ) : null}

      {form.sufficiencyAudit.normalizedTarget ? (
        <div className="mt-3 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          Normalized current target: <span style={{ color: "var(--color-bfn-ink)" }}>{form.sufficiencyAudit.normalizedTarget}</span>
        </div>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
        <MetaPill>{form.questionCount} bank questions</MetaPill>
        <MetaPill>{mappedLabel}</MetaPill>
        <MetaPill>{workflowClassLabel(form.workflowClass)}</MetaPill>
        <MetaPill>{sufficiencyLabel(form.sufficiencyAudit.status)}</MetaPill>
        {form.hasOfficialPackage ? <MetaPill>Official package</MetaPill> : null}
        {form.hasPinnedAsset ? <MetaPill>Pinned asset</MetaPill> : null}
        {form.hasXfaCatalog ? <MetaPill>XFA catalog</MetaPill> : null}
      </div>

      <div className="mt-3 text-[13px] leading-5" style={{ color: "var(--color-bfn-ink-2)" }}>
        {form.readinessReasons[0]}
      </div>
      {form.readinessReasons[1] ? (
        <div className="mt-2 text-[12.5px] leading-5" style={{ color: "var(--color-bfn-ink-3)" }}>
          {form.readinessReasons[1]}
        </div>
      ) : null}
    </button>
  );
}

function QuestionBankRow({
  index,
  isSelected,
  onSelectQuestion,
  question,
}: {
  index: number;
  isSelected: boolean;
  onSelectQuestion: () => void;
  question: SmartIntakeBankQuestionSummary;
}) {
  return (
    <div
      className="grid cursor-pointer grid-cols-[56px_minmax(0,1.8fr)_180px_110px_120px_72px] items-start gap-4 border-b px-5 py-4 transition"
      onClick={onSelectQuestion}
      style={{
        background: isSelected ? "rgba(91,63,204,0.04)" : "var(--color-bfn-surface)",
        borderColor: "var(--color-bfn-line)",
      }}
    >
      <div className="pt-1 text-[12px]" style={{ color: "var(--color-bfn-ink-4)" }}>
        {index + 1}
      </div>

      <div className="min-w-0">
        <div
          className="text-[14.5px] font-medium leading-[1.4] tracking-[-0.01em]"
          style={{ color: "var(--color-bfn-ink)" }}
        >
          {question.prompt}
        </div>
        <div
          className="mt-1 flex flex-wrap items-center gap-2 text-[12px]"
          style={{ color: "var(--color-bfn-ink-3)" }}
        >
          <span>{inputTypeLabel(question.inputType)}</span>
          <span style={{ color: "var(--color-bfn-ink-4)" }}>·</span>
          <span>{readRequired(question.validationJson) ? "Required" : "Optional"}</span>
        </div>
      </div>

      <div className="pt-0.5">
        <SmartIntakeMappingTag active={isSelected}>{question.canonicalIdentifier}</SmartIntakeMappingTag>
      </div>

      <div className="pt-0.5">
        <div
          className="inline-flex rounded-full border px-2.5 py-1 text-[11px]"
          style={{
            background: "var(--color-bfn-surface-alt)",
            borderColor: "var(--color-bfn-line)",
            color: "var(--color-bfn-ink-2)",
          }}
        >
          {inputTypeLabel(question.inputType)}
        </div>
      </div>

      <div className="pt-0.5">
        <div className="text-[12.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
          {question.neededBy} form{question.neededBy === 1 ? "" : "s"}
        </div>
        <div className="mt-1 text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          Click to inspect mapping
        </div>
      </div>

      <div className="flex items-center justify-end gap-1 pt-0.5">
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          className="grid h-8 w-8 place-items-center rounded-[8px]"
          style={{ color: "var(--color-bfn-ink-3)" }}
          title="Duplicate"
        >
          <Copy size={15} strokeWidth={1.7} />
        </button>
        <button
          type="button"
          onClick={(event) => event.stopPropagation()}
          className="grid h-8 w-8 place-items-center rounded-[8px]"
          style={{ color: "var(--color-bfn-ink-3)" }}
          title="More"
        >
          <MoreHorizontal size={15} strokeWidth={1.7} />
        </button>
      </div>
    </div>
  );
}

function DrawerSection({
  children,
  title,
}: {
  children: ReactNode;
  title: string;
}) {
  return (
    <section
      className="border-b px-[18px] py-[18px]"
      style={{ borderColor: "var(--color-bfn-line)" }}
    >
      <div
        className="mb-3 text-[11px] uppercase tracking-[0.04em]"
        style={{ color: "var(--color-bfn-ink-3)" }}
      >
        {title}
      </div>
      {children}
    </section>
  );
}

function SmartIntakeDrawer({
  activeFormVersionId,
  deliveryChannel,
  drawer,
  forms,
  onClose,
  onDeliveryChannelChange,
  onFilterToForm,
  onOpenDelivery,
  onQuestionSelect,
  questionLookup,
  selectedQuestionId,
}: {
  activeFormVersionId: string | null;
  deliveryChannel: DeliveryChannel;
  drawer: DrawerState;
  forms: readonly SmartIntakeBankFormCoverageItem[];
  onClose: () => void;
  onDeliveryChannelChange: (value: DeliveryChannel) => void;
  onFilterToForm: (formVersionId: string | null) => void;
  onOpenDelivery: () => void;
  onQuestionSelect: (questionId: string | null) => void;
  questionLookup: Map<string, SmartIntakeBankQuestionSummary>;
  selectedQuestionId: string | null;
}) {
  if (!drawer) {
    return null;
  }

  const selectedQuestion = selectedQuestionId ? questionLookup.get(selectedQuestionId) ?? null : null;
  const questionForms = selectedQuestion
    ? forms.filter((form) => selectedQuestion.formVersionIds.includes(form.formTemplateVersionId))
    : [];

  return (
    <>
      <button
        type="button"
        aria-label="Close Smart Intake sidebar"
        onClick={onClose}
        className="fixed inset-0 z-40"
        style={{ background: "rgba(20,20,18,0.18)", backdropFilter: "blur(2px)" }}
      />
      <aside
        className="fixed inset-y-0 right-0 z-50 flex w-[min(440px,92vw)] flex-col border-l"
        style={{
          background: "var(--color-bfn-bg)",
          borderColor: "var(--color-bfn-line-2)",
          boxShadow: "-16px 0 40px rgba(0,0,0,0.06)",
        }}
      >
        <div
          className="flex items-start justify-between gap-4 border-b px-[18px] py-[18px]"
          style={{ borderColor: "var(--color-bfn-line)" }}
        >
          <div>
            <div
              className="text-[11px] uppercase tracking-[0.04em]"
              style={{ color: "var(--color-bfn-ink-3)" }}
            >
              {drawer === "question" ? "Question" : "Action"}
            </div>
            <div
              className="mt-1 text-[18px] font-medium tracking-[-0.015em]"
              style={{ color: "var(--color-bfn-ink)" }}
            >
              {drawer === "question" ? "Question mapping inspector" : "Send Smart Intake campaign"}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border"
            style={{
              background: "var(--color-bfn-surface)",
              borderColor: "var(--color-bfn-line)",
              color: "var(--color-bfn-ink-3)",
            }}
          >
            <X size={16} strokeWidth={1.8} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {drawer === "question" ? (
            selectedQuestion ? (
              <>
                <DrawerSection title="Selected question">
                  <div className="text-[16px] font-medium leading-[1.45]" style={{ color: "var(--color-bfn-ink)" }}>
                    {selectedQuestion.prompt}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <SmartIntakeMappingTag active>{selectedQuestion.canonicalIdentifier}</SmartIntakeMappingTag>
                    <WorkspaceBadge value={inputTypeLabel(selectedQuestion.inputType)} />
                    <WorkspaceBadge tone="warning" value={`Used in ${selectedQuestion.neededBy} form${selectedQuestion.neededBy === 1 ? "" : "s"}`} />
                  </div>
                  {selectedQuestion.helpText ? (
                    <p className="mt-3 text-[12.5px] leading-[1.55]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      {selectedQuestion.helpText}
                    </p>
                  ) : null}
                </DrawerSection>

                <DrawerSection title="Question preview">
                  <div
                    className="rounded-[14px] border px-4 py-4"
                    style={{
                      background: "var(--color-bfn-surface)",
                      borderColor: "var(--color-bfn-line)",
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-[8px] border"
                        style={{
                          background: "var(--color-bfn-surface-alt)",
                          borderColor: "var(--color-bfn-line)",
                          color: "var(--color-bfn-ink-3)",
                        }}
                      >
                        <FileText size={14} strokeWidth={1.8} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="text-[14px] font-medium leading-[1.4]" style={{ color: "var(--color-bfn-ink)" }}>
                            {selectedQuestion.prompt}
                          </div>
                          <SmartIntakeMappingTag>{selectedQuestion.canonicalIdentifier}</SmartIntakeMappingTag>
                        </div>
                        <div className="mt-2 text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                          {selectedQuestion.helpText ?? inputTypeLabel(selectedQuestion.inputType)}
                        </div>
                        <div
                          className="mt-3 rounded-[10px] border border-dashed px-4 py-4 text-[13px]"
                          style={{
                            borderColor: "var(--color-bfn-line-2)",
                            color: "var(--color-bfn-ink-4)",
                          }}
                        >
                          {previewPlaceholder(selectedQuestion.inputType)}
                        </div>
                      </div>
                    </div>
                  </div>
                </DrawerSection>

                <DrawerSection title="Used in forms">
                  <div
                    className="max-h-[182px] overflow-y-auto rounded-[12px] border overscroll-contain"
                    style={{ borderColor: "var(--color-bfn-line)" }}
                  >
                    {questionForms.map((form) => {
                      const active = activeFormVersionId === form.formTemplateVersionId;
                      return (
                        <button
                          key={form.formTemplateVersionId}
                          type="button"
                          onClick={() => onFilterToForm(active ? null : form.formTemplateVersionId)}
                          className="grid w-full grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-3 border-b px-3 py-2.5 text-left transition last:border-b-0"
                          style={{
                            background: active ? "rgba(91,63,204,0.04)" : "var(--color-bfn-surface)",
                            borderColor: "var(--color-bfn-line)",
                          }}
                        >
                          <div
                            className="grid h-7 w-7 shrink-0 place-items-center rounded-[7px] border text-[10.5px] font-semibold"
                            style={{
                              background: "var(--color-bfn-surface-alt)",
                              borderColor: "var(--color-bfn-line)",
                              color: formTone(form),
                            }}
                          >
                            {(form.officialFormCode.split(" ")[0] ?? "IMM").slice(0, 3)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <div className="min-w-0 truncate text-[12.5px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                                {form.title}
                              </div>
                              <SmartIntakeSourceTag label={formSourceLabel(form)} />
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                              <span>{form.questionCount} bank question{form.questionCount === 1 ? "" : "s"}</span>
                              <span style={{ color: "var(--color-bfn-ink-4)" }}>·</span>
                              <span>{form.rawFieldCount} raw fields</span>
                            </div>
                          </div>
                          <div className="pl-2 text-[11px] font-medium" style={{ color: active ? "#5B3FCC" : "var(--color-bfn-ink-4)" }}>
                            {active ? "On" : "Filter"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </DrawerSection>

                <DrawerSection title="Mapping behavior">
                  <div
                    className="rounded-[12px] border px-4 py-4"
                    style={{
                      background: "var(--color-bfn-surface)",
                      borderColor: "var(--color-bfn-line)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                          Canonical path
                        </div>
                        <div className="mt-1">
                          <SmartIntakeMappingTag active>{selectedQuestion.canonicalIdentifier}</SmartIntakeMappingTag>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[12px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                          Coverage
                        </div>
                        <div className="mt-1 text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                          {selectedQuestion.neededBy} form{selectedQuestion.neededBy === 1 ? "" : "s"}
                        </div>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3">
                      <div
                        className="rounded-[10px] border px-3 py-3"
                        style={{ borderColor: "var(--color-bfn-line)" }}
                      >
                        <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                          Input type
                        </div>
                        <div className="mt-2 text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                          {inputTypeLabel(selectedQuestion.inputType)}
                        </div>
                      </div>
                      <div
                        className="rounded-[10px] border px-3 py-3"
                        style={{ borderColor: "var(--color-bfn-line)" }}
                      >
                        <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                          Requirement
                        </div>
                        <div className="mt-2 text-[13px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                          {readRequired(selectedQuestion.validationJson) ? "Required" : "Optional"}
                        </div>
                      </div>
                    </div>
                  </div>
                </DrawerSection>
              </>
            ) : (
              <div className="px-[18px] py-10 text-center text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                Select a question from the bank to inspect its mapping and the forms that use it.
              </div>
            )
          ) : (
            <>
              <DrawerSection title="Recipients">
                <div className="grid grid-cols-2 gap-3">
                  <div
                    className="rounded-[12px] border px-4 py-4"
                    style={{
                      background: "var(--color-bfn-surface)",
                      borderColor: "var(--color-bfn-line)",
                    }}
                  >
                    <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      Recipients
                    </div>
                    <div className="mt-2 text-[16px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                      1
                    </div>
                  </div>
                  <div
                    className="rounded-[12px] border px-4 py-4"
                    style={{
                      background: "var(--color-bfn-surface)",
                      borderColor: "var(--color-bfn-line)",
                    }}
                  >
                    <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      Delivery
                    </div>
                    <div className="mt-2 text-[16px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                      Email
                    </div>
                  </div>
                </div>
              </DrawerSection>

              <DrawerSection title="Subject">
                <div
                  className="rounded-[12px] border px-4 py-3 text-[13px]"
                  style={{
                    background: "var(--color-bfn-surface)",
                    borderColor: "var(--color-bfn-line)",
                    color: "var(--color-bfn-ink)",
                  }}
                >
                  Complete your Smart Intake
                </div>
              </DrawerSection>

              <DrawerSection title="Message">
                <div
                  className="rounded-[12px] border px-4 py-4 text-[13px] leading-[1.65]"
                  style={{
                    background: "var(--color-bfn-surface)",
                    borderColor: "var(--color-bfn-line)",
                    color: "var(--color-bfn-ink)",
                  }}
                >
                  Your Smart Intake is ready to complete. We&apos;ll use these answers to populate the required immigration forms and only follow up where clarification is needed.
                </div>
              </DrawerSection>

              <DrawerSection title="Channel">
                <WorkspaceSegmentedControl
                  value={deliveryChannel}
                  onChange={(value) => onDeliveryChannelChange(value as DeliveryChannel)}
                  options={[
                    { value: "email", label: "Email" },
                    { value: "portal", label: "Portal" },
                    { value: "sms", label: "SMS" },
                  ]}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  <WorkspaceBadge value="Email" />
                  <WorkspaceBadge tone="warning" value="Campaign-ready" />
                </div>
              </DrawerSection>
            </>
          )}
        </div>

        <div
          className="flex items-center justify-between gap-3 border-t px-[18px] py-[14px]"
          style={{ borderColor: "var(--color-bfn-line)" }}
        >
          {drawer === "question" ? (
            <>
              <button
                type="button"
                onClick={() => {
                  onQuestionSelect(null);
                  onFilterToForm(null);
                }}
                className="inline-flex h-8 items-center rounded-md border px-3 text-[13px]"
                style={{
                  background: "var(--color-bfn-surface)",
                  borderColor: "var(--color-bfn-line-2)",
                  color: "var(--color-bfn-ink-2)",
                }}
              >
                Clear form filter
              </button>
              <button
                type="button"
                onClick={onOpenDelivery}
                className="inline-flex h-8 items-center rounded-md px-3 text-[13px] font-medium"
                style={{
                  background: "var(--color-bfn-ink)",
                  color: "#fff",
                }}
              >
                Send to Campaigns
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-8 items-center rounded-md border px-3 text-[13px]"
                style={{
                  background: "var(--color-bfn-surface)",
                  borderColor: "var(--color-bfn-line-2)",
                  color: "var(--color-bfn-ink-2)",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="inline-flex h-8 items-center rounded-md px-3 text-[13px] font-medium"
                style={{
                  background: "var(--color-bfn-ink)",
                  color: "#fff",
                }}
              >
                Save
              </button>
            </>
          )}
        </div>
      </aside>
    </>
  );
}

export function ImmigrationSmartIntakesWorkspace({
  bank,
  bankPromise,
}: {
  bank?: SmartIntakeBankWorkspaceData;
  bankPromise?: Promise<SmartIntakeBankWorkspaceData>;
}) {
  return (
    <Suspense fallback={<SmartIntakesWorkspaceLoading />}>
      <ImmigrationSmartIntakesWorkspaceContent bank={bank} bankPromise={bankPromise} />
    </Suspense>
  );
}

function ImmigrationSmartIntakesWorkspaceContent({
  bank,
  bankPromise,
}: {
  bank?: SmartIntakeBankWorkspaceData;
  bankPromise?: Promise<SmartIntakeBankWorkspaceData>;
}) {
  const resolvedBank = bankPromise ? use(bankPromise) : bank;
  if (!resolvedBank) {
    throw new Error("ImmigrationSmartIntakesWorkspace requires bank or bankPromise.");
  }
  const [deliveryChannel, setDeliveryChannel] = useState<DeliveryChannel>("email");
  const [drawer, setDrawer] = useState<DrawerState>(null);
  const [activeFormVersionId, setActiveFormVersionId] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
  const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(null);

  const questionLookup = useMemo(
    () => new Map(resolvedBank.questions.map((question) => [question.id, question])),
    [resolvedBank.questions],
  );
  const hasPublishedQuestions = resolvedBank.questions.length > 0;

  const selectedForm = activeFormVersionId
    ? resolvedBank.forms.find((form) => form.formTemplateVersionId === activeFormVersionId) ?? null
    : null;
  const selectedQuestion = selectedQuestionId ? questionLookup.get(selectedQuestionId) ?? null : null;
  const filteredQuestions = useMemo(
    () => activeFormVersionId
      ? resolvedBank.questions.filter((question) => question.formVersionIds.includes(activeFormVersionId))
      : resolvedBank.questions,
    [activeFormVersionId, resolvedBank.questions],
  );

  const estimatedMinutes = hasPublishedQuestions ? Math.max(18, Math.round(resolvedBank.questions.length * 0.9)) : 0;
  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / pageSize));
  const resolvedCurrentPage = Math.min(currentPage, totalPages);
  const pagedQuestions = useMemo(() => {
    const start = (resolvedCurrentPage - 1) * pageSize;
    return filteredQuestions.slice(start, start + pageSize);
  }, [filteredQuestions, pageSize, resolvedCurrentPage]);

  const uniqueFields = resolvedBank.questions.length;
  const rawFieldCount = resolvedBank.forms.reduce((sum, form) => sum + form.rawFieldCount, 0);
  const duplicateSavings = rawFieldCount - uniqueFields;
  const visibleRangeStart = filteredQuestions.length === 0 ? 0 : (resolvedCurrentPage - 1) * pageSize + 1;
  const visibleRangeEnd = Math.min(filteredQuestions.length, resolvedCurrentPage * pageSize);
  const readinessCounts = useMemo(() => (
    resolvedBank.forms.reduce<Record<SmartIntakeBankFormCatalogReadinessState, number>>((counts, form) => {
      counts[form.readinessState] += 1;
      return counts;
    }, {
      ready_now: 0,
      candidate_gap: 0,
      manual_supporting: 0,
      exception_only: 0,
      needs_correction: 0,
    })
  ), [resolvedBank.forms]);

  const applyFormFilter = (formVersionId: string | null) => {
    setActiveFormVersionId(formVersionId);
    setCurrentPage(1);
  };

  const openQuestionDrawer = (questionId: string) => {
    setSelectedQuestionId(questionId);
    setDrawer("question");
  };

  const openDeliveryDrawer = () => {
    if (!hasPublishedQuestions) {
      return;
    }

    if (!selectedQuestionId && filteredQuestions[0]) {
      setSelectedQuestionId(filteredQuestions[0].id);
    }
    setDrawer("delivery");
  };

  return (
    <div className="h-full min-h-0 overflow-auto bg-[#FBFBFA]" style={PORTAL_WORKSPACE_TOKENS}>
      <div className="mx-auto w-full max-w-[1280px] px-6 py-10 pb-16">
        <div className="mx-auto w-full max-w-[1160px]">
          <div
            className="flex flex-wrap items-center justify-between gap-4 border-b pb-6"
            style={{ borderColor: "var(--color-bfn-line)" }}
          >
            <div>
              <div
                className="flex flex-wrap items-center gap-3 text-[15px]"
                style={{ color: "var(--color-bfn-ink-3)" }}
              >
                <span>{resolvedBank.questions.length} questions</span>
                <span>·</span>
                <span>
                  Estimated <b style={{ color: "var(--color-bfn-ink)", fontWeight: 600 }}>{estimatedMinutes} min</b>
                </span>
                <span>·</span>
                <span>{resolvedBank.forms.length} forms in bank</span>
              </div>
              <h1
                className="mt-2 text-[18px] font-medium tracking-[-0.012em]"
                style={{ color: "var(--color-bfn-ink)" }}
              >
                Smart Intake question bank
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <MetaPill>{resolvedBank.bankVersionLabel}</MetaPill>
              <button
                type="button"
                onClick={openDeliveryDrawer}
                disabled={!hasPublishedQuestions}
                className="inline-flex h-9 items-center gap-2 rounded-md px-3 text-[13px] font-medium"
                style={{
                  background: hasPublishedQuestions ? "var(--color-bfn-ink)" : "var(--color-bfn-surface-alt)",
                  color: hasPublishedQuestions ? "#fff" : "var(--color-bfn-ink-4)",
                }}
              >
                Send to Campaigns
                <ArrowRight size={14} strokeWidth={1.8} />
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px]">
            <span style={{ color: "var(--color-bfn-ink-3)" }}>
              {hasPublishedQuestions ? (
                <>
                  Field union ready: <b style={{ color: "var(--color-bfn-ink)", fontWeight: 600 }}>{uniqueFields}</b> unique
                  fields, saves <b style={{ color: "var(--color-bfn-ink)", fontWeight: 600 }}>{duplicateSavings}</b> redundant asks.
                </>
              ) : (
                <>This workspace is now reading from the tenant&apos;s SQL-backed question bank only.</>
              )}
            </span>
            {selectedForm ? (
              <SmartIntakeMappingTag tone="warning">
                Filtering {selectedForm.officialFormCode} · {filteredQuestions.length} question{filteredQuestions.length === 1 ? "" : "s"}
              </SmartIntakeMappingTag>
            ) : null}
          </div>

          {resolvedBank.forms.length > 0 ? (
            <div className="mt-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-[0.05em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    Live IRCC form catalog
                  </div>
                  <div className="mt-1 text-[14px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                    All banked forms stay visible here, with research-backed readiness states instead of implied autofill support.
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  {readinessCounts.ready_now > 0 ? <MetaPill>{readinessCounts.ready_now} ready now</MetaPill> : null}
                  {readinessCounts.candidate_gap > 0 ? <MetaPill>{readinessCounts.candidate_gap} onboarding gaps</MetaPill> : null}
                  {readinessCounts.manual_supporting > 0 ? <MetaPill>{readinessCounts.manual_supporting} supporting/manual</MetaPill> : null}
                  {readinessCounts.exception_only > 0 ? <MetaPill>{readinessCounts.exception_only} exception-only</MetaPill> : null}
                  {readinessCounts.needs_correction > 0 ? <MetaPill>{readinessCounts.needs_correction} corrections needed</MetaPill> : null}
                </div>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {resolvedBank.forms.map((form) => (
                  <FormCatalogCard
                    key={form.formTemplateVersionId}
                    active={activeFormVersionId === form.formTemplateVersionId}
                    form={form}
                    onSelect={() => applyFormFilter(activeFormVersionId === form.formTemplateVersionId ? null : form.formTemplateVersionId)}
                  />
                ))}
              </div>
            </div>
          ) : null}

          {hasPublishedQuestions ? (
            <div
              className="mt-8 overflow-hidden rounded-[20px] border"
              style={{
                background: "var(--color-bfn-surface)",
                borderColor: "var(--color-bfn-line)",
                boxShadow: "0 1px 2px rgba(27,27,24,0.04)",
              }}
            >
              <div
                className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"
                style={{
                  background: "var(--color-bfn-surface)",
                  borderColor: "var(--color-bfn-line)",
                }}
              >
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-[0.04em]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    Filter by form
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <FormFilterChip
                      active={activeFormVersionId === null}
                      count={resolvedBank.questions.length}
                      label="All forms"
                      onClick={() => applyFormFilter(null)}
                    />
                    {resolvedBank.forms.map((form) => (
                      <FormFilterChip
                        key={form.formTemplateVersionId}
                        active={activeFormVersionId === form.formTemplateVersionId}
                        count={form.questionCount}
                        label={form.officialFormCode}
                        onClick={() => applyFormFilter(form.formTemplateVersionId)}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  {selectedQuestion
                    ? "Click another question to inspect a different mapping"
                    : "Click a question row to inspect its mapping"}
                </div>
              </div>

              <div
                className="grid grid-cols-[56px_minmax(0,1.8fr)_180px_110px_120px_72px] gap-4 border-b px-5 py-3 text-[10.5px] font-medium uppercase tracking-[0.06em]"
                style={{
                  background: "var(--color-bfn-surface-alt)",
                  borderColor: "var(--color-bfn-line)",
                  color: "var(--color-bfn-ink-3)",
                }}
              >
                <span>#</span>
                <span>Question</span>
                <span>Mapping</span>
                <span>Type</span>
                <span>Coverage</span>
                <span className="text-right">Actions</span>
              </div>

              {pagedQuestions.map((question, index) => (
                <QuestionBankRow
                  key={question.id}
                  index={(resolvedCurrentPage - 1) * pageSize + index}
                  isSelected={selectedQuestionId === question.id && drawer === "question"}
                  onSelectQuestion={() => openQuestionDrawer(question.id)}
                  question={question}
                />
              ))}

              {filteredQuestions.length === 0 ? (
                <div className="px-6 py-12 text-center text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  No questions match the current form filter.
                </div>
              ) : null}

              <div
                className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-4"
                style={{ borderColor: "var(--color-bfn-line)" }}
              >
                <div className="text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                  Showing {visibleRangeStart}-{visibleRangeEnd} of {filteredQuestions.length} questions
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                    <span>Per page</span>
                    <select
                      className="rounded-md border px-2 py-1 text-[12px]"
                      value={pageSize}
                      onChange={(event) => {
                        setPageSize(Number(event.target.value));
                        setCurrentPage(1);
                      }}
                      style={{
                        background: "var(--color-bfn-surface)",
                        borderColor: "var(--color-bfn-line-2)",
                        color: "var(--color-bfn-ink)",
                      }}
                    >
                      {PAGE_SIZE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                      disabled={resolvedCurrentPage <= 1}
                      className="grid h-8 w-8 place-items-center rounded-md border disabled:opacity-40"
                      style={{
                        background: "var(--color-bfn-surface)",
                        borderColor: "var(--color-bfn-line-2)",
                        color: "var(--color-bfn-ink-2)",
                      }}
                    >
                      <ChevronLeft size={14} strokeWidth={1.8} />
                    </button>
                    <div className="px-2 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
                      Page {resolvedCurrentPage} of {totalPages}
                    </div>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                      disabled={resolvedCurrentPage >= totalPages}
                      className="grid h-8 w-8 place-items-center rounded-md border disabled:opacity-40"
                      style={{
                        background: "var(--color-bfn-surface)",
                        borderColor: "var(--color-bfn-line-2)",
                        color: "var(--color-bfn-ink-2)",
                      }}
                    >
                      <ChevronRight size={14} strokeWidth={1.8} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div
              className="mt-8 rounded-[20px] border px-6 py-8"
              style={{
                background: "var(--color-bfn-surface)",
                borderColor: "var(--color-bfn-line)",
                boxShadow: "0 1px 2px rgba(27,27,24,0.04)",
              }}
            >
              <div className="max-w-[720px]">
                <div
                  className="text-[11px] uppercase tracking-[0.04em]"
                  style={{ color: "var(--color-bfn-ink-3)" }}
                >
                  Published bank
                </div>
                <div
                  className="mt-2 text-[18px] font-medium tracking-[-0.015em]"
                  style={{ color: "var(--color-bfn-ink)" }}
                >
                  No published Smart Intake questions yet
                </div>
                <p
                  className="mt-3 text-[13.5px] leading-[1.65]"
                  style={{ color: "var(--color-bfn-ink-3)" }}
                >
                  The mock starter bank has been removed. This page now reads only from the tenant&apos;s SQL-backed
                  canonical immigration question bank. If this workspace is not the immigration client tenant, it will
                  stay empty until that tenant owns published questions, form requirements, and mappings.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <SmartIntakeDrawer
        activeFormVersionId={activeFormVersionId}
        deliveryChannel={deliveryChannel}
        drawer={drawer}
        forms={resolvedBank.forms}
        onClose={() => setDrawer(null)}
        onDeliveryChannelChange={setDeliveryChannel}
        onFilterToForm={applyFormFilter}
        onOpenDelivery={openDeliveryDrawer}
        onQuestionSelect={setSelectedQuestionId}
        questionLookup={questionLookup}
        selectedQuestionId={selectedQuestionId}
      />
    </div>
  );
}

function SmartIntakesWorkspaceLoading() {
  return (
    <div className="h-full min-h-0 overflow-auto bg-[#FBFBFA]" style={PORTAL_WORKSPACE_TOKENS}>
      <div className="mx-auto w-full max-w-[1280px] px-6 py-10 pb-16">
        <div className="mx-auto w-full max-w-[1160px] space-y-6">
          <div className="rounded-[20px] border border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] px-6 py-6 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
            <div className="space-y-3">
              <div className="h-3 w-28 animate-pulse rounded-full bg-[var(--color-bfn-surface-alt)]" />
              <div className="h-8 w-64 animate-pulse rounded-full bg-[var(--color-bfn-surface-alt)]" />
              <div className="h-3 w-full animate-pulse rounded-full bg-[var(--color-bfn-surface-alt)]" />
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[340px_minmax(0,1fr)]">
            <div className="rounded-[20px] border border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] p-5 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div key={index} className="h-16 animate-pulse rounded-[16px] bg-[var(--color-bfn-surface-alt)]" />
                ))}
              </div>
            </div>
            <div className="rounded-[20px] border border-[var(--color-bfn-line)] bg-[var(--color-bfn-surface)] p-5 shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
              <div className="space-y-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div key={index} className="h-12 animate-pulse rounded-[14px] bg-[var(--color-bfn-surface-alt)]" />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
