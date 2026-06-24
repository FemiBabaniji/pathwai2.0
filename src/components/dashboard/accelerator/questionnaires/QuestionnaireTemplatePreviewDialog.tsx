"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, FileText } from "lucide-react";
import { QuestionnaireComposerPanel } from "@/components/accelerator/shell/editorial-control/questionnaire/QuestionnaireComposerPanel";
import {
  canSubmitQuestionnaire,
  countAnsweredQuestionnaireFields,
  countQuestionnaireBlocks,
  countRequiredQuestionnaireBlocksRemaining,
} from "@/components/accelerator/shell/editorial-control/utils";
import type { AcceleratorQuestionnaireTemplateRecord } from "@/lib/accelerator/questionnaire-templates-shared";
import { buildFounderQuestionnaireDefinitionFromTemplate } from "@/lib/accelerator/questionnaire-templates-utils";

export function QuestionnaireTemplatePreviewDialog({
  onClose,
  template,
}: {
  onClose: () => void;
  template: AcceleratorQuestionnaireTemplateRecord;
}) {
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const questionnaire = useMemo(() => buildFounderQuestionnaireDefinitionFromTemplate(template), [template]);

  if (!questionnaire) {
    return (
      <div className="fixed inset-0 z-[160] flex flex-col overflow-hidden bg-[#FBFBFA]">
        <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] px-6 py-[14px]">
          <div className="flex min-w-0 items-center gap-3">
            <button
              aria-label="Close preview"
              className="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border border-[rgba(27,27,24,0.14)] bg-white text-[#87857C] transition hover:border-[rgba(27,27,24,0.22)] hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
              onClick={onClose}
              type="button"
            >
              <ArrowLeft size={14} strokeWidth={1.8} />
            </button>
            <div className="flex min-w-0 flex-col">
              <div className="mb-px inline-flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                <FileText size={11} strokeWidth={1.8} className="text-[#5B3FCC]" />
                <span>Questionnaire</span>
              </div>
              <div className="max-w-[480px] truncate text-[13px] font-medium text-[#1B1B18]">
                {template.title}
              </div>
            </div>
          </div>
          <button
            className="inline-flex h-[30px] items-center rounded-[6px] px-3 text-[13px] font-[450] text-[#46443E] transition hover:bg-[#F1F0EC]"
            onClick={onClose}
            type="button"
          >
            Close preview
          </button>
        </div>
        <div className="flex flex-1 items-center justify-center px-6 text-center">
          <div>
            <h2 className="m-0 font-['Source_Serif_4',Georgia,serif] text-[28px] font-medium tracking-[-0.014em] text-[#1B1B18]">
              Nothing founder-facing to preview yet.
            </h2>
            <p className="m-0 mt-2 max-w-[420px] text-[13.5px] leading-[1.6] text-[#46443E]">
              Add a questionnaire, document, or request block to see the founder portal preview.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const totalCount = countQuestionnaireBlocks(questionnaire);
  const answeredCount = countAnsweredQuestionnaireFields({ answers, questionnaire });
  const requiredRemaining = countRequiredQuestionnaireBlocksRemaining({ answers, questionnaire });
  const progressPercent = totalCount > 0 ? Math.round((answeredCount / totalCount) * 100) : 0;

  return (
    <QuestionnaireComposerPanel
      aiPending={false}
      canSubmitQuestionnaire={canSubmitQuestionnaire({ answers, questionnaire })}
      founderLabel="Founder preview"
      onBackToInbox={onClose}
      onBackToRequestsAfterReceipt={onClose}
      onOpenSubmissionLog={() => undefined}
      onSubmit={() => undefined}
      onUpdateQuestionnaireAnswer={(blockId, value) => {
        setAnswers((current) => ({
          ...current,
          [blockId]: value,
        }));
      }}
      questionnaireAnswers={answers}
      questionnaireReceipt={null}
      questionnaireSaveState="saved"
      selectedQuestionnaire={questionnaire}
      selectedQuestionnaireAnsweredCount={answeredCount}
      selectedQuestionnaireProgressPercent={progressPercent}
      selectedQuestionnaireRequiredRemaining={requiredRemaining}
      selectedQuestionnaireTotalCount={totalCount}
      selectedRequest={null}
    />
  );
}
