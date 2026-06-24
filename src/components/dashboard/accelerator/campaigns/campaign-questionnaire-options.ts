import type { AcceleratorQuestionnaireTemplateStatus } from "@/lib/accelerator/questionnaire-templates";

export type CampaignQuestionnaireOption = {
  id: string;
  questionnaireSlug: string;
  title: string;
  description: string | null;
  status: AcceleratorQuestionnaireTemplateStatus;
  questionCount: number;
  responseSummaryLabel: string | null;
};
