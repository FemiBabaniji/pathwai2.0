import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates";

type LegacyTemplateSection = AcceleratorQuestionnaireTemplateRecord["sections"][number] & {
  blocks?: AcceleratorQuestionnaireBlock[];
  questions?: AcceleratorQuestionnaireQuestion[];
};

export function readTemplateBlocks(
  template: Pick<AcceleratorQuestionnaireTemplateRecord, "sections">,
) {
  return template.sections.flatMap(readTemplateSectionBlocks);
}

function readTemplateSectionBlocks(section: LegacyTemplateSection): AcceleratorQuestionnaireBlock[] {
  if (Array.isArray(section.blocks)) {
    return section.blocks;
  }

  if (!Array.isArray(section.questions)) {
    return [] as AcceleratorQuestionnaireBlock[];
  }

  return section.questions.map((question) => ({
    id: question.id,
    kind: "question" as const,
    field: question,
  }));
}
