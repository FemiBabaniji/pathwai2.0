"use client";

import { ChevronDown, FileText, MessageSquareText, Upload } from "lucide-react";
import { useState } from "react";
import { SettingsBadge } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";
import {
  questionBindingLabel,
  questionIcon,
  questionTypeLabel,
} from "@/components/dashboard/accelerator/questionnaires/workspace-display";
import { flattenFounderQuestionnaireBlocks } from "@/lib/accelerator/questionnaires/definition";
import type {
  FounderQuestionnaireBlock,
  FounderQuestionnaireDefinition,
  FounderQuestionnaireQuestion,
} from "@/lib/accelerator/portfolio";

type Props = {
  automationPresetLabel: string | null;
  questionnaire: FounderQuestionnaireDefinition;
  templateSlug: string | null;
  templateTitle: string | null;
};

export default function CampaignAttachedQuestionnairePanel({
  automationPresetLabel,
  questionnaire,
  templateSlug,
  templateTitle,
}: Props) {
  const [open, setOpen] = useState(false);
  const resolvedTitle = templateTitle ?? questionnaire.title ?? "Founder questionnaire";
  const blocks = flattenFounderQuestionnaireBlocks(questionnaire);
  const questionCount = questionnaire.questions.length;
  const structureLabel = blocks.length === questionCount
    ? formatCountLabel(questionCount, "question")
    : `${formatCountLabel(blocks.length, "block")} · ${formatCountLabel(questionCount, "question")}`;

  return (
    <div
      className="relative z-30 border-b px-7 py-3"
      style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}
    >
      <div
        className={open ? "relative rounded-t-[12px] border" : "relative rounded-[12px] border"}
        style={{
          background: "var(--color-bfn-bg)",
          borderColor: open ? "var(--color-bfn-line-2)" : "var(--color-bfn-line)",
        }}
      >
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          className="w-full px-4 py-3 text-left"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div
                className="inline-flex items-center gap-2 text-[10.5px] uppercase tracking-[0.04em]"
                style={{ color: "var(--color-bfn-ink-3)" }}
              >
                <FileText size={12} strokeWidth={1.7} />
                Attached questionnaire
              </div>
              <div
                className="mt-1 text-[14px] font-medium"
                style={{ color: "var(--color-bfn-ink)" }}
              >
                {resolvedTitle}
              </div>
              <div className="mt-1 text-[12.5px]" style={{ color: "var(--color-bfn-ink-2)" }}>
                {structureLabel}
                {templateSlug ? ` · ${templateSlug}` : ""}
                {" · "}Responses land in the founder portal inbox.
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <SettingsBadge tone="warning" value="Portal inbox" />
              {automationPresetLabel ? (
                <SettingsBadge tone="neutral" value={automationPresetLabel} />
              ) : null}
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium"
                style={{
                  background: "var(--color-bfn-surface-alt)",
                  color: "var(--color-bfn-ink-2)",
                }}
              >
                {open ? "Hide preview" : "Preview questionnaire"}
                <ChevronDown
                  size={13}
                  className={open ? "rotate-180" : ""}
                  style={{ transition: "transform 160ms ease" }}
                />
              </span>
            </div>
          </div>
        </button>

        {open ? (
          <div
            className="absolute left-[-1px] right-[-1px] top-full z-30 max-h-[min(540px,calc(100vh-220px))] overflow-y-auto rounded-b-[12px] border border-t-0 px-4 py-3"
            style={{ background: "var(--color-bfn-bg)", borderColor: "var(--color-bfn-line-2)" }}
          >
            <div className="grid gap-2">
              {blocks.map((block, index) => (
                <QuestionnaireBlockRow key={block.id} index={index} block={block} />
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function QuestionnaireBlockRow({
  index,
  block,
}: {
  index: number;
  block: FounderQuestionnaireBlock;
}) {
  if (block.kind === "upload") {
    return (
      <div
        className="rounded-[10px] border px-4 py-3"
        style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
              style={{
                background: "var(--color-bfn-surface-alt)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              <Upload size={15} strokeWidth={1.7} />
            </span>
            <div className="min-w-0">
              <div
                className="text-[10.5px] uppercase tracking-[0.04em]"
                style={{ color: "var(--color-bfn-ink-3)" }}
              >
                Document block {index + 1}
              </div>
              <div className="mt-1 text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                {block.label}
              </div>
              {block.helpText ? (
                <div className="mt-1 text-[12.5px] leading-5" style={{ color: "var(--color-bfn-ink-2)" }}>
                  {block.helpText}
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <SettingsBadge tone="neutral" value="Document upload" />
            <SettingsBadge tone={block.required ? "success" : "neutral"} value={block.required ? "Required" : "Optional"} />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <span>{formatAcceptedTypes(block.acceptedFileTypes)}</span>
          <span>·</span>
          <span>Max {block.maxFiles.toLocaleString("en-US")} file{block.maxFiles === 1 ? "" : "s"}</span>
          <span>·</span>
          <span>Saved into the founder documents workspace.</span>
        </div>
      </div>
    );
  }

  if (block.kind === "request") {
    return (
      <div
        className="rounded-[10px] border px-4 py-3"
        style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span
              className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
              style={{
                background: "var(--color-bfn-surface-alt)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              <MessageSquareText size={15} strokeWidth={1.7} />
            </span>
            <div className="min-w-0">
              <div
                className="text-[10.5px] uppercase tracking-[0.04em]"
                style={{ color: "var(--color-bfn-ink-3)" }}
              >
                Request block {index + 1}
              </div>
              <div className="mt-1 text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
                {block.title}
              </div>
              {block.description ? (
                <div className="mt-1 text-[12.5px] leading-5" style={{ color: "var(--color-bfn-ink-2)" }}>
                  {block.description}
                </div>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            <SettingsBadge tone="neutral" value="Linked help request" />
            <SettingsBadge tone={block.required ? "success" : "neutral"} value={block.required ? "Required" : "Optional"} />
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
          <span>{block.fields.length.toLocaleString("en-US")} nested field{block.fields.length === 1 ? "" : "s"}</span>
          <span>·</span>
          <span>Creates a founder help request as soon as the questionnaire is submitted.</span>
        </div>
      </div>
    );
  }

  return <QuestionRow index={index} question={block.field} />;
}

function QuestionRow({
  index,
  question,
}: {
  index: number;
  question: FounderQuestionnaireQuestion;
}) {
  const Icon = questionIcon(question);
  const bindingLabel = questionBindingLabel(question);
  const showOptions = question.type === "single_select" || question.type === "multi_select";

  return (
    <div
      className="rounded-[10px] border px-4 py-3"
      style={{ background: "var(--color-bfn-surface)", borderColor: "var(--color-bfn-line)" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[8px]"
            style={{
              background: "var(--color-bfn-surface-alt)",
              color: "var(--color-bfn-ink-2)",
            }}
          >
            <Icon size={15} strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <div
              className="text-[10.5px] uppercase tracking-[0.04em]"
              style={{ color: "var(--color-bfn-ink-3)" }}
            >
              Question {index + 1}
            </div>
            <div className="mt-1 text-[14px] font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              {question.label}
            </div>
            {question.helpText ? (
              <div className="mt-1 text-[12.5px] leading-5" style={{ color: "var(--color-bfn-ink-2)" }}>
                {question.helpText}
              </div>
            ) : null}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          <SettingsBadge tone="neutral" value={questionTypeLabel(question)} />
          <SettingsBadge tone={question.required ? "success" : "neutral"} value={question.required ? "Required" : "Optional"} />
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
        <span>Saved to</span>
        <code
          className="rounded-[6px] px-1.5 py-0.5 text-[11px]"
          style={{
            background: "var(--color-bfn-surface-alt)",
            color: "var(--color-bfn-ink-2)",
          }}
        >
          {bindingLabel}
        </code>
        {showOptions ? (
          <>
            <span>·</span>
            <span>{question.options.length.toLocaleString("en-US")} options</span>
          </>
        ) : null}
      </div>

      {showOptions && question.options.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {question.options.map((option) => (
            <span
              key={option.id}
              className="rounded-full px-2.5 py-1 text-[11.5px]"
              style={{
                background: "var(--color-bfn-surface-alt)",
                color: "var(--color-bfn-ink-2)",
              }}
            >
              {option.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function formatAcceptedTypes(fileTypes: readonly string[]) {
  return fileTypes.length > 0
    ? fileTypes.map((fileType) => fileType.replace(/^\./, "").toUpperCase()).join(" · ")
    : "Any file type";
}

function formatCountLabel(count: number, singular: string) {
  return `${count.toLocaleString("en-US")} ${singular}${count === 1 ? "" : "s"}`;
}
