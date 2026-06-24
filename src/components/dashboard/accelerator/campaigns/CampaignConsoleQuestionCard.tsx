"use client";

import { PathwaiButton, PathwaiFrame } from "@/components/pathwai";
import {
  PathwaiDashboardInput,
  PathwaiDashboardSelect,
  PathwaiDashboardTextarea,
} from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import type { FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import type {
  FounderQuestionnaireDefinition,
  FounderQuestionnaireQuestion,
  FounderQuestionnaireQuestionType,
  FounderQuestionnaireSaveTarget,
} from "@/lib/accelerator/portfolio";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import {
  buildOptionsTextarea,
  buildQuestionnaireBaseline,
  CampaignField,
  humanizeDraftKey,
  MAPPED_FIELD_OPTIONS,
  parseOptionsTextarea,
  QUESTION_TYPE_OPTIONS,
} from "./campaign-console-composer-shared";

export default function CampaignConsoleQuestionCard(args: {
  index: number;
  isMobile: boolean;
  onQuestionnaireChange: (value: FounderQuestionnaireDefinition | null) => void;
  question: FounderQuestionnaireQuestion;
  questionnaire: FounderQuestionnaireDefinition | null;
  updateQuestionnaire: (updater: (current: FounderQuestionnaireDefinition) => FounderQuestionnaireDefinition) => void;
}) {
  const isSelectQuestion = args.question.type === "single_select" || args.question.type === "multi_select";
  const mappedTarget = args.question.saveTarget.kind === "mapped_field"
    ? args.question.saveTarget
    : null;

  return (
    <PathwaiFrame
      tone="soft"
      style={{
        padding: "14px",
        display: "grid",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 16 }}>
          Question {args.index + 1}
        </div>
        <PathwaiButton
          colorway="surface"
          size="compact"
          onClick={() => args.onQuestionnaireChange({
            ...buildQuestionnaireBaseline(args.questionnaire),
            questions: buildQuestionnaireBaseline(args.questionnaire).questions.filter((entry) => entry.id !== args.question.id),
          })}
        >
          Remove
        </PathwaiButton>
      </div>

      <div
        style={{
          display: "grid",
          gap: 12,
          gridTemplateColumns: args.isMobile ? "1fr" : "minmax(0, 1.3fr) repeat(2, minmax(0, 0.7fr))",
        }}
      >
        <CampaignField label="Label">
          <PathwaiDashboardInput
            value={args.question.label}
            onChange={(event) => args.updateQuestionnaire((current) => ({
              ...current,
              questions: current.questions.map((entry) => entry.id === args.question.id
                ? { ...entry, label: event.target.value }
                : entry),
            }))}
          />
        </CampaignField>

        <CampaignField label="Type">
          <PathwaiDashboardSelect
            value={args.question.type}
            onChange={(event) => args.updateQuestionnaire((current) => ({
              ...current,
              questions: current.questions.map((entry) => entry.id === args.question.id
                ? {
                    ...entry,
                    type: event.target.value as FounderQuestionnaireQuestionType,
                    options:
                      event.target.value === "single_select" || event.target.value === "multi_select"
                        ? entry.options
                        : [],
                  }
                : entry),
            }))}
          >
            {QUESTION_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </PathwaiDashboardSelect>
        </CampaignField>

        <CampaignField label="Required">
          <PathwaiDashboardSelect
            value={args.question.required ? "required" : "optional"}
            onChange={(event) => args.updateQuestionnaire((current) => ({
              ...current,
              questions: current.questions.map((entry) => entry.id === args.question.id
                ? { ...entry, required: event.target.value === "required" }
                : entry),
            }))}
          >
            <option value="optional">Optional</option>
            <option value="required">Required</option>
          </PathwaiDashboardSelect>
        </CampaignField>
      </div>

      <CampaignField label="Help text">
        <PathwaiDashboardTextarea
          value={args.question.helpText ?? ""}
          onChange={(event) => args.updateQuestionnaire((current) => ({
            ...current,
            questions: current.questions.map((entry) => entry.id === args.question.id
              ? { ...entry, helpText: event.target.value }
              : entry),
          }))}
          style={{ minHeight: 72 }}
        />
      </CampaignField>

      <div
        style={{
          display: "grid",
          gap: 12,
          gridTemplateColumns: args.isMobile ? "1fr" : "repeat(2, minmax(0, 1fr))",
        }}
      >
        <CampaignField label="Save target">
          <PathwaiDashboardSelect
            value={args.question.saveTarget.kind}
            onChange={(event) => args.updateQuestionnaire((current) => ({
              ...current,
              questions: current.questions.map((entry) => entry.id === args.question.id
                ? {
                    ...entry,
                    saveTarget: event.target.value === "mapped_field"
                      ? { kind: "mapped_field", draftKey: "startupOneLiner" }
                      : { kind: "custom_questionnaire_field", fieldKey: null },
                  }
                : entry),
            }))}
          >
            <option value="custom_questionnaire_field">Custom questionnaire field</option>
            <option value="mapped_field">Mapped founder field</option>
          </PathwaiDashboardSelect>
        </CampaignField>

        {args.question.saveTarget.kind === "mapped_field" ? (
          <CampaignField label="Mapped field">
            <PathwaiDashboardSelect
              value={mappedTarget?.draftKey ?? "startupOneLiner"}
              onChange={(event) => args.updateQuestionnaire((current) => ({
                ...current,
                questions: current.questions.map((entry) => entry.id === args.question.id
                  ? {
                      ...entry,
                      saveTarget: {
                        kind: "mapped_field",
                        draftKey: event.target.value as keyof FounderProfileDraft,
                      } as FounderQuestionnaireSaveTarget,
                    }
                  : entry),
              }))}
            >
              {MAPPED_FIELD_OPTIONS.map((option) => (
                <option key={option} value={option}>{humanizeDraftKey(option)}</option>
              ))}
            </PathwaiDashboardSelect>
          </CampaignField>
        ) : (
          <CampaignField label="Custom field key">
            <PathwaiDashboardInput
              value={args.question.saveTarget.fieldKey ?? ""}
              placeholder="leave blank to store by question id"
              onChange={(event) => args.updateQuestionnaire((current) => ({
                ...current,
                questions: current.questions.map((entry) => entry.id === args.question.id
                  ? {
                      ...entry,
                      saveTarget: {
                        kind: "custom_questionnaire_field",
                        fieldKey: event.target.value,
                      },
                    }
                  : entry),
              }))}
            />
          </CampaignField>
        )}
      </div>

      {isSelectQuestion ? (
        <CampaignField label="Options">
          <PathwaiDashboardTextarea
            value={buildOptionsTextarea(args.question)}
            onChange={(event) => args.updateQuestionnaire((current) => ({
              ...current,
              questions: current.questions.map((entry) => entry.id === args.question.id
                ? { ...entry, options: parseOptionsTextarea(event.target.value) }
                : entry),
            }))}
            style={{ minHeight: 88 }}
          />
        </CampaignField>
      ) : null}
    </PathwaiFrame>
  );
}
