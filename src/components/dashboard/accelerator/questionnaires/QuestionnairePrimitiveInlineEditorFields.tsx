"use client";

import type { MutableRefObject, ReactNode } from "react";
import { GripVertical, Plus, X } from "lucide-react";
import {
  PortalSelect,
  PortalSelectContent,
  PortalSelectItem,
  PortalSelectTrigger,
} from "@/components/portal-system/PortalDropdownPrimitives";
import type {
  AcceleratorQuestionnaireBlockAnswerType,
  AcceleratorQuestionnaireQuestion,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { cn } from "@/lib/utils";
import { InlineCardInput } from "./QuestionnairePrimitiveInlineEditorInput";
import {
  QUESTION_ANSWER_TYPE_OPTIONS,
  readQuestionPromptHelperText,
  type ChoiceEditorState,
} from "./QuestionnairePrimitiveInlineEditorUtils";

export function QuestionPromptField({
  focusTargetRef,
  onChange,
  value,
}: {
  focusTargetRef: MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  value: string;
}) {
  const displayValue = value.trim() === "Question" ? "" : value;

  return (
    <div className="space-y-2">
      <InlineCardInput
        ariaLabel="Member-facing question"
        autoFocus
        className={cn(
          "min-h-[92px] rounded-[10px] border-[rgba(27,27,24,0.10)] bg-[#FCFCFA] px-0 py-0 text-[20px] leading-[1.45] text-[#2E2B26] shadow-none focus:border-[rgba(91,63,204,0.45)] focus:bg-white",
          displayValue.length === 0 && "font-[Georgia,serif] italic text-[#C0B9AD] placeholder:font-[Georgia,serif] placeholder:italic placeholder:text-[#C0B9AD]",
        )}
        focusTargetRef={focusTargetRef}
        multiline
        onChange={onChange}
        placeholder="Type your question for founders..."
        value={displayValue}
      />
    </div>
  );
}

export function AnswerTypeField({
  answerType,
  onChange,
}: {
  answerType: AcceleratorQuestionnaireBlockAnswerType;
  onChange: (value: AcceleratorQuestionnaireBlockAnswerType) => void;
}) {
  const selectedOption = QUESTION_ANSWER_TYPE_OPTIONS.find((option) => option.value === answerType)
    ?? QUESTION_ANSWER_TYPE_OPTIONS[0];

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3">
      <PortalSelect
        value={answerType}
        onValueChange={(value) => onChange(value as AcceleratorQuestionnaireBlockAnswerType)}
      >
        <PortalSelectTrigger
          aria-label="Type"
          className="h-[34px] min-w-[172px] rounded-[10px] border-[rgba(27,27,24,0.10)] bg-white text-[13px]"
        >
          {selectedOption.label}
        </PortalSelectTrigger>
        <PortalSelectContent>
          {QUESTION_ANSWER_TYPE_OPTIONS.map((option) => (
            <PortalSelectItem key={option.value} value={option.value}>
              {option.label}
            </PortalSelectItem>
          ))}
        </PortalSelectContent>
      </PortalSelect>
      <div className="min-w-0 text-[12px] leading-[1.5] text-[#6E675B]">
        {readQuestionPromptHelperText(answerType)}
      </div>
    </div>
  );
}

export function ChoiceOptionsField({
  answerType,
  choiceEditor,
  choiceInputRef,
  onAddOption,
  onCancelOrRemoveOption,
  onChoiceEditorBlur,
  onChoiceEditorChange,
  onChoiceEditorCommit,
  onEditOption,
  options,
}: {
  answerType: AcceleratorQuestionnaireBlockAnswerType;
  choiceEditor: ChoiceEditorState | null;
  choiceInputRef: MutableRefObject<HTMLInputElement | null>;
  onAddOption: () => void;
  onCancelOrRemoveOption: () => void;
  onChoiceEditorBlur: (value?: string) => void;
  onChoiceEditorChange: (value: string) => void;
  onChoiceEditorCommit: (value?: string) => void;
  onEditOption: (option: AcceleratorQuestionnaireQuestion["options"][number]) => void;
  options: readonly AcceleratorQuestionnaireQuestion["options"][number][];
}) {
  return (
    <div className="space-y-1">
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className="flex w-full items-center gap-3 rounded-[12px] border border-transparent bg-[#FAF9F6] px-3 py-2.5 text-left text-[15px] text-[#2F2C27] transition hover:border-[rgba(27,27,24,0.08)] hover:bg-white"
          onClick={(event) => {
            event.stopPropagation();
            onEditOption(option);
          }}
        >
          <span
            className={`shrink-0 border border-[rgba(27,27,24,0.18)] bg-white ${
              answerType === "multi" ? "h-3.5 w-3.5 rounded-[4px]" : "h-3.5 w-3.5 rounded-full"
            }`}
          />
          <span className="min-w-0 truncate">{option.label}</span>
        </button>
      ))}

      {choiceEditor ? (
        <div className="flex items-center gap-2 rounded-[12px] border border-[rgba(27,27,24,0.08)] bg-[#FCFCFA] px-3 py-2">
          <GripVertical className="h-4 w-4 shrink-0 text-[#B7B1A5]" strokeWidth={1.8} />
          <input
            ref={choiceInputRef}
            aria-label="Option label"
            className="h-11 min-w-0 flex-1 border-0 bg-transparent px-0 text-[14px] text-[#1B1B18] outline-none placeholder:text-[#B6B0A4]"
            onBlur={(event) => onChoiceEditorBlur(event.target.value)}
            onChange={(event) => onChoiceEditorChange(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                onChoiceEditorCommit(event.currentTarget.value);
              }
              if (event.key === "Escape") {
                event.preventDefault();
                onCancelOrRemoveOption();
              }
            }}
            placeholder="Option label"
            value={choiceEditor.value}
          />
          <button
            type="button"
            aria-label={choiceEditor.mode === "edit" ? "Remove option" : "Cancel option"}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#9C9588] transition hover:bg-white hover:text-[#1B1B18]"
            onMouseDown={(event) => event.preventDefault()}
            onClick={(event) => {
              event.stopPropagation();
              onCancelOrRemoveOption();
            }}
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </div>
      ) : null}

      <button
        type="button"
        className="inline-flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] font-medium text-[#8F887A] transition hover:bg-[#FCFCFA] hover:text-[#2F2C27]"
        onClick={(event) => {
          event.stopPropagation();
          onAddOption();
        }}
      >
        <Plus className="h-4 w-4" strokeWidth={1.8} />
        Add option
      </button>
    </div>
  );
}

export function DocumentPromptField({
  focusTargetRef,
  onChange,
  value,
}: {
  focusTargetRef: MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <InlineCardInput
      ariaLabel="Member-facing document request"
      autoFocus
      focusTargetRef={focusTargetRef}
      onChange={onChange}
      placeholder="What document or file should founders upload?"
      value={value}
    />
  );
}

export function RequestPromptFields({
  fieldLabel,
  focusTargetRef,
  onFieldLabelChange,
  onTitleChange,
  title,
}: {
  fieldLabel: string;
  focusTargetRef: MutableRefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  onFieldLabelChange: (value: string) => void;
  onTitleChange: (value: string) => void;
  title: string;
}) {
  return (
    <div className="space-y-4">
      <InlineCardInput
        ariaLabel="Member-facing request title"
        autoFocus
        focusTargetRef={focusTargetRef}
        onChange={onTitleChange}
        placeholder="What do you need founders to send?"
        value={title}
      />
      <div className="space-y-2">
        <FieldLabel>Response field</FieldLabel>
        <InlineCardInput
          ariaLabel="Requested response field"
          onChange={onFieldLabelChange}
          placeholder="What detail should founders provide?"
          value={fieldLabel}
        />
        <FieldHelperText>This becomes the field label founders fill in.</FieldHelperText>
      </div>
    </div>
  );
}

export function InlineComposerSection({
  children,
  description,
  label,
}: {
  children: ReactNode;
  description?: string;
  label: string;
}) {
  return (
    <section className="border-t border-[rgba(27,27,24,0.06)] py-5 first:border-t-0">
      <FieldLabel>{label}</FieldLabel>
      {description ? <FieldHelperText className="mt-1">{description}</FieldHelperText> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function FieldLabel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${className} text-[11px] font-semibold uppercase tracking-[0.04em] text-[#87857C]`}>
      {children}
    </div>
  );
}

function FieldHelperText({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`${className} text-[11.5px] text-[#87857C]`}>
      {children}
    </div>
  );
}
