"use client";

import { PathwaiButton, PathwaiFrame } from "@/components/pathwai";
import {
  PathwaiDashboardInput,
  PathwaiDashboardTextarea,
} from "@/components/dashboard/accelerator/PathwaiAcceleratorDashboardPrimitives";
import { pathwaiStyle } from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import CampaignConsoleQuestionCard from "./CampaignConsoleQuestionCard";
import {
  buildQuestionnaireBaseline,
  buildQuestionTemplate,
  CampaignField,
} from "./campaign-console-composer-shared";

export default function CampaignConsoleQuestionnaireBuilder(args: {
  isMobile: boolean;
  questionnaire: import("@/lib/accelerator/portfolio").FounderQuestionnaireDefinition | null;
  onQuestionnaireChange: (value: import("@/lib/accelerator/portfolio").FounderQuestionnaireDefinition | null) => void;
}) {
  const updateQuestionnaire = (
    updater: (current: import("@/lib/accelerator/portfolio").FounderQuestionnaireDefinition) =>
      import("@/lib/accelerator/portfolio").FounderQuestionnaireDefinition,
  ) => {
    args.onQuestionnaireChange(updater(buildQuestionnaireBaseline(args.questionnaire)));
  };

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <PathwaiFrame
        tone="soft"
        style={{
          padding: "14px",
          display: "grid",
          gap: 6,
        }}
      >
        <div style={{ color: pathwaiStyle.palette.text, ...T.cardTitle, fontSize: 18 }}>
          Founder questionnaire
        </div>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          Add structured questions founders can answer in the portal. Email will link them into the existing request flow, and Discord can mirror the same questionnaire.
        </div>
      </PathwaiFrame>

      <CampaignField label="Questionnaire title">
        <PathwaiDashboardInput
          value={args.questionnaire?.title ?? ""}
          placeholder="Founder questionnaire"
          onChange={(event) => updateQuestionnaire((current) => ({
            ...current,
            title: event.target.value,
          }))}
        />
      </CampaignField>

      <CampaignField label="Questionnaire description">
        <PathwaiDashboardTextarea
          value={args.questionnaire?.description ?? ""}
          onChange={(event) => updateQuestionnaire((current) => ({
            ...current,
            description: event.target.value,
          }))}
          style={{ minHeight: 88 }}
        />
      </CampaignField>

      {(args.questionnaire?.questions ?? []).map((question, index) => (
        <CampaignConsoleQuestionCard
          key={question.id}
          index={index}
          isMobile={args.isMobile}
          onQuestionnaireChange={args.onQuestionnaireChange}
          question={question}
          questionnaire={args.questionnaire}
          updateQuestionnaire={updateQuestionnaire}
        />
      ))}

      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ color: pathwaiStyle.palette.textMuted, ...T.cardBody }}>
          {(args.questionnaire?.questions.length ?? 0) === 0
            ? "No structured questions yet. Add at least one if this update request should be answered as a questionnaire."
            : `${args.questionnaire?.questions.length ?? 0} question${(args.questionnaire?.questions.length ?? 0) === 1 ? "" : "s"} configured.`}
        </div>
        <PathwaiButton
          colorway="surface"
          size="compact"
          onClick={() => updateQuestionnaire((current) => ({
            ...current,
            questions: [...current.questions, buildQuestionTemplate(current.questions.length)],
          }))}
        >
          Add question
        </PathwaiButton>
      </div>
    </div>
  );
}
