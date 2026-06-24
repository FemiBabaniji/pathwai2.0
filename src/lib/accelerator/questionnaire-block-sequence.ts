import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestionBlock,
  AcceleratorQuestionnaireSection,
} from "./questionnaire-templates-shared";
import {
  insertBlockInSections,
  removeBlockFromSections,
  type AcceleratorQuestionnaireBlockInsertPosition,
  type AcceleratorQuestionnairePrimitiveResult,
} from "./questionnaire-block-primitives";
import {
  isQuestionnaireQuestionBlock,
  readQuestionnaireBlockContractForBlock,
  readQuestionnaireBlockId,
} from "./questionnaire-block-contracts";

export type AcceleratorQuestionnaireBlockSequenceItem = {
  block: AcceleratorQuestionnaireBlock;
  blockIndex: number;
  id: string;
  kind: AcceleratorQuestionnaireBlock["kind"];
  label: string;
  nextBlockId: string | null;
  previousBlockId: string | null;
  required: boolean;
  section: AcceleratorQuestionnaireSection;
  sectionBlockCount: number;
  sectionId: string;
  sectionIndex: number;
  sequenceIndex: number;
};

export function buildQuestionnaireBlockSequence(
  sections: readonly AcceleratorQuestionnaireSection[],
): AcceleratorQuestionnaireBlockSequenceItem[] {
  const rawItems = sections.flatMap((section, sectionIndex) => (
    section.blocks.map((block, blockIndex) => {
      const contract = readQuestionnaireBlockContractForBlock(block);
      return {
        block,
        blockIndex,
        id: readQuestionnaireBlockId(block),
        kind: block.kind,
        label: contract.readLabel(block),
        nextBlockId: null,
        previousBlockId: null,
        required: contract.readRequired(block),
        section,
        sectionBlockCount: section.blocks.length,
        sectionId: section.id,
        sectionIndex,
        sequenceIndex: -1,
      };
    })
  ));

  return rawItems.map((item, sequenceIndex) => ({
    ...item,
    nextBlockId: rawItems[sequenceIndex + 1]?.id ?? null,
    previousBlockId: rawItems[sequenceIndex - 1]?.id ?? null,
    sequenceIndex,
  }));
}

export function buildQuestionnaireQuestionSequence(
  sections: readonly AcceleratorQuestionnaireSection[],
) {
  return buildQuestionnaireBlockSequence(sections).filter((item): item is AcceleratorQuestionnaireBlockSequenceItem & {
    block: AcceleratorQuestionnaireQuestionBlock;
  } => isQuestionnaireQuestionBlock(item.block));
}

export function findQuestionnaireBlockSequenceItem(
  sections: readonly AcceleratorQuestionnaireSection[],
  blockId: string | null,
) {
  if (!blockId) return null;
  return buildQuestionnaireBlockSequence(sections).find((item) => item.id === blockId || item.block.id === blockId) ?? null;
}

export function findQuestionnaireQuestionSequenceItem(
  sections: readonly AcceleratorQuestionnaireSection[],
  questionId: string | null,
) {
  if (!questionId) return null;
  return buildQuestionnaireQuestionSequence(sections).find((item) => item.block.field.id === questionId) ?? null;
}

export function readQuestionnaireBlockSequenceIds(
  sections: readonly AcceleratorQuestionnaireSection[],
) {
  return buildQuestionnaireBlockSequence(sections).map((item) => item.id);
}

export function insertBlockInQuestionnaireSequence(
  sections: readonly AcceleratorQuestionnaireSection[],
  args: {
    afterBlockId?: string | null;
    block: AcceleratorQuestionnaireBlock;
    fallbackSectionId?: string | null;
    position?: AcceleratorQuestionnaireBlockInsertPosition;
  },
): AcceleratorQuestionnairePrimitiveResult<readonly AcceleratorQuestionnaireSection[]> {
  const afterItem = findQuestionnaireBlockSequenceItem(sections, args.afterBlockId ?? null);
  if (afterItem) {
    return insertBlockInSections(sections, {
      block: args.block,
      sectionId: afterItem.sectionId,
      position: { blockId: afterItem.block.id, type: "after_block" },
    });
  }

  const sectionId = args.fallbackSectionId ?? sections[0]?.id ?? null;
  if (!sectionId) {
    return { ok: false, reason: "section_not_found", value: sections };
  }

  return insertBlockInSections(sections, {
    block: args.block,
    sectionId,
    position: args.position ?? { type: "end" },
  });
}

export function removeBlockFromQuestionnaireSequence(
  sections: readonly AcceleratorQuestionnaireSection[],
  args: { allowEmptySection?: boolean; blockId: string },
) {
  const item = findQuestionnaireBlockSequenceItem(sections, args.blockId);
  if (!item) {
    return { ok: false, reason: "block_not_found", value: sections };
  }

  return removeBlockFromSections(sections, {
    allowEmptySection: args.allowEmptySection,
    blockId: item.block.id,
    sectionId: item.sectionId,
  });
}
