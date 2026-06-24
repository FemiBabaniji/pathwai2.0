"use client";

import { createElement, type CSSProperties, type ReactNode } from "react";
import { FileUp, Sparkles, Table2 } from "lucide-react";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
} from "@/lib/accelerator/questionnaire-templates-shared";
import {
  formatQuestionnaireBlockAnswerType,
  formatQuestionnaireBlockQuestionType,
  readQuestionnaireBlockAnswerType,
} from "@/lib/accelerator/questionnaire-block-metadata";
import { QuestionnaireInstantiationLogicPreview } from "./QuestionnaireInstantiationLogicPreview";
import { questionBindingLabel, questionIcon } from "./workspace-display";

export function QuestionnaireBlockPrimitive({
  actions,
  block,
  className,
  helpTextContent,
  inputContent,
  labelContent,
  metaContent,
  onEditHelpText,
  onEditLabel,
  onEditOptions,
  onSelect,
  showSyncPill = true,
  selected = false,
}: {
  actions?: ReactNode;
  block: AcceleratorQuestionnaireBlock;
  className?: string;
  helpTextContent?: ReactNode | null;
  inputContent?: ReactNode;
  labelContent?: ReactNode;
  metaContent?: ReactNode | null;
  onEditHelpText?: (() => void) | null;
  onEditLabel?: (() => void) | null;
  onEditOptions?: (() => void) | null;
  onSelect?: (() => void) | null;
  showSyncPill?: boolean;
  selected?: boolean;
}) {
  const cardClassName = `block ${selected ? "selected" : ""}${className ? ` ${className}` : ""}`;
  const body = block.kind === "question"
    ? (
      <QuestionnaireQuestionBlockBody
        actions={actions}
        block={block}
        helpTextContent={helpTextContent}
        inputContent={inputContent}
        labelContent={labelContent}
        metaContent={metaContent}
        onEditHelpText={onEditHelpText}
        onEditLabel={onEditLabel}
        onEditOptions={onEditOptions}
        question={block.field}
        showSyncPill={showSyncPill}
      />
    )
    : (
      <QuestionnaireNonQuestionBlockBody
        actions={actions}
        block={block}
        helpTextContent={helpTextContent}
        inputContent={inputContent}
        labelContent={labelContent}
        metaContent={metaContent}
        showSyncPill={showSyncPill}
      />
    );

  return <div className={cardClassName} onClick={onSelect ?? undefined}>{body}</div>;
}

function QuestionnaireQuestionBlockBody({
  actions,
  block,
  helpTextContent,
  inputContent,
  labelContent,
  metaContent,
  onEditHelpText,
  onEditLabel,
  onEditOptions,
  question,
  showSyncPill,
}: {
  actions?: ReactNode;
  block: Extract<AcceleratorQuestionnaireBlock, { kind: "question" }>;
  helpTextContent?: ReactNode | null;
  inputContent?: ReactNode;
  labelContent?: ReactNode;
  metaContent?: ReactNode | null;
  onEditHelpText?: (() => void) | null;
  onEditLabel?: (() => void) | null;
  onEditOptions?: (() => void) | null;
  question: AcceleratorQuestionnaireQuestion;
  showSyncPill: boolean;
}) {
  const iconClassName = question.saveTarget.kind === "mapped_field"
    ? "block-type-icon bfn"
    : question.saveTarget.kind === "intake_field"
      ? "block-type-icon airtable"
      : "block-type-icon";
  const explicitQuestionType = block.metadata?.questionType ?? null;
  const explicitAnswerType = readQuestionnaireBlockAnswerType(block);
  const helpText = helpTextContent ?? question.helpText;
  const label = labelContent ?? question.label;
  const defaultMetaContent = (
    <>
      {explicitAnswerType ? (
        <span className="sync-pill">
          <code>{formatQuestionnaireBlockAnswerType(explicitAnswerType)}</code>
        </span>
      ) : explicitQuestionType ? (
        <span className="sync-pill">
          <code>{formatQuestionnaireBlockQuestionType(explicitQuestionType)}</code>
        </span>
      ) : null}
      {showSyncPill ? (
        <span className="sync-pill">
          <Table2 size={9} />
          <code>{questionBindingLabel(question)}</code>
        </span>
      ) : null}
    </>
  );
  const resolvedMetaContent = metaContent === undefined ? defaultMetaContent : metaContent;

  return (
    <>
      <div className="block-head">
        <span className={iconClassName}>
          {createElement(questionIcon(question), { size: 13 })}
        </span>
        <div className="block-head-content">
          <div
            className="block-label"
            onDoubleClick={stopAndRun(onEditLabel)}
            title={onEditLabel ? "Double-click to edit this question label." : undefined}
          >
            <span className="block-label-main">{label}</span>
          </div>
          {helpTextContent === null || !helpText ? null : (
            <div
              className="block-help"
              onDoubleClick={stopAndRun(onEditHelpText)}
              title={onEditHelpText ? "Double-click to edit this help text." : undefined}
            >
              {helpText}
            </div>
          )}
          {resolvedMetaContent ? <div className="block-meta-row">{resolvedMetaContent}</div> : null}
        </div>
        {actions ?? null}
      </div>
      <div className="block-input">{inputContent ?? (
        <QuestionnaireQuestionInput
          onEditOptions={onEditOptions}
          question={question}
        />
      )}</div>
    </>
  );
}

function QuestionnaireQuestionInput({
  onEditOptions,
  question,
}: {
  onEditOptions?: (() => void) | null;
  question: AcceleratorQuestionnaireQuestion;
}) {
  if (question.type === "textarea") {
    return (
      <div className="input-ghost long">
        Long-form answer{question.validation?.maxLength ? ` · max ${question.validation.maxLength} words` : ""}
      </div>
    );
  }

  if (question.type === "single_select" || question.type === "multi_select") {
    return (
      <div className="options-list">
        {question.options.map((option) => (
          <div
            key={option.id}
            className="option-row"
            onClick={onEditOptions ? stopAndRun(onEditOptions) : undefined}
            style={onEditOptions ? ({ cursor: "pointer" } satisfies CSSProperties) : undefined}
            title={onEditOptions ? "Click to edit this question's option list." : undefined}
          >
            <span className={`option-marker ${question.type === "multi_select" ? "square" : ""}`} />
            {option.label}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="input-ghost">
      {question.validation?.format === "email" ? "name@example.com" : "Short answer"}
    </div>
  );
}

function QuestionnaireNonQuestionBlockBody({
  actions,
  block,
  helpTextContent,
  inputContent,
  labelContent,
  metaContent,
  showSyncPill,
}: {
  actions?: ReactNode;
  block: Exclude<AcceleratorQuestionnaireBlock, { kind: "question" }>;
  helpTextContent?: ReactNode | null;
  inputContent?: ReactNode;
  labelContent?: ReactNode;
  metaContent?: ReactNode | null;
  showSyncPill: boolean;
}) {
  const instantiationLogic = block.kind === "request"
    ? <QuestionnaireInstantiationLogicPreview block={block} />
    : null;
  const defaultMetaContent = showSyncPill ? (
    <span className="sync-pill">
      <Table2 size={9} />
      <code>{block.kind === "upload" ? "portal.documents" : block.requestPurpose}</code>
    </span>
  ) : null;
  const resolvedMetaContent = metaContent === undefined ? defaultMetaContent : metaContent;

  return (
    <>
      <div className="block-head">
        <span className="block-type-icon">
          {block.kind === "upload" ? <FileUp size={13} /> : <Sparkles size={13} />}
        </span>
        <div className="block-head-content">
          <div className="block-label">
            <span className="block-label-main">
              {labelContent ?? (block.kind === "upload" ? block.label : block.title)}
            </span>
          </div>
          {helpTextContent === null ? null : (
            <div className="block-help">
              {helpTextContent ?? (
                block.kind === "upload"
                  ? block.helpText ?? `${block.acceptedFileTypes.join(", ").toUpperCase()} · up to ${block.maxFiles} file${block.maxFiles === 1 ? "" : "s"}`
                  : block.description ?? `${block.fields.length} nested field${block.fields.length === 1 ? "" : "s"}`
              )}
            </div>
          )}
          {resolvedMetaContent ? <div className="block-meta-row">{resolvedMetaContent}</div> : null}
        </div>
        {actions ?? null}
      </div>
      <div className="block-input">
        {inputContent ?? instantiationLogic ?? (block.kind === "upload" ? (
          <div className="input-ghost">
            Uploads sync to the associated portal documents workspace automatically.
          </div>
        ) : (
          <div className="input-ghost long">
            Embedded request mini-form · {block.fields.length} field{block.fields.length === 1 ? "" : "s"}
          </div>
        ))}
      </div>
    </>
  );
}

function stopAndRun(callback?: (() => void) | null) {
  return callback
    ? (event: { stopPropagation: () => void }) => {
      event.stopPropagation();
      callback();
    }
    : undefined;
}
