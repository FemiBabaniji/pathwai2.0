import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireSection,
} from "./questionnaire-templates-shared";

export type AcceleratorQuestionnaireIdFactory = (prefix: string) => string;

export type AcceleratorQuestionnaireBlockInsertPosition =
  | { type: "start" }
  | { type: "end" }
  | { blockId: string; type: "after_block" };

export type AcceleratorQuestionnaireBlockLocation = {
  block: AcceleratorQuestionnaireBlock;
  blockIndex: number;
  section: AcceleratorQuestionnaireSection;
  sectionIndex: number;
};

export type AcceleratorQuestionnairePrimitiveResult<T> =
  | { ok: true; value: T }
  | { ok: false; reason: string; value: T };

const DEFAULT_BLOCK_POSITION: AcceleratorQuestionnaireBlockInsertPosition = { type: "end" };

export function createAcceleratorQuestionnaireId(prefix: string) {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }

  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function cloneAcceleratorQuestionnaireQuestion(
  question: AcceleratorQuestionnaireQuestion,
  options: {
    createId?: AcceleratorQuestionnaireIdFactory;
    preserveId?: boolean;
  } = {},
): AcceleratorQuestionnaireQuestion {
  const createId = options.createId ?? createAcceleratorQuestionnaireId;
  const nextId = options.preserveId === false ? createId("question") : question.id;
  return {
    ...question,
    id: nextId,
    options: question.options.map((option) => ({
      ...option,
      id: options.preserveId === false ? createId("option") : option.id,
    })),
    saveTarget: { ...question.saveTarget },
    validation: question.validation ? { ...question.validation } : null,
  };
}

export function cloneAcceleratorQuestionnaireBlock(
  block: AcceleratorQuestionnaireBlock,
  options: {
    createId?: AcceleratorQuestionnaireIdFactory;
    preserveId?: boolean;
  } = {},
): AcceleratorQuestionnaireBlock {
  const createId = options.createId ?? createAcceleratorQuestionnaireId;
  const preserveId = options.preserveId !== false;

  if (block.kind === "question") {
    const field = cloneAcceleratorQuestionnaireQuestion(block.field, { createId, preserveId });
    return {
      ...block,
      id: preserveId ? block.id : field.id,
      field,
      metadata: block.metadata ? { ...block.metadata } : null,
    };
  }

  if (block.kind === "upload") {
    return {
      ...block,
      id: preserveId ? block.id : createId("upload"),
      acceptedFileTypes: [...block.acceptedFileTypes],
      metadata: block.metadata ? { ...block.metadata } : null,
    };
  }

  return {
    ...block,
    id: preserveId ? block.id : createId("request"),
    fields: block.fields.map((field) => ({
      ...field,
      id: preserveId ? field.id : createId("request-field"),
      options: field.options.map((option) => ({
        ...option,
        id: preserveId ? option.id : createId("option"),
      })),
      validation: field.validation ? { ...field.validation } : null,
    })),
    metadata: block.metadata ? { ...block.metadata } : null,
  };
}

export function cloneAcceleratorQuestionnaireSections(
  sections: readonly AcceleratorQuestionnaireSection[],
) {
  return sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => cloneAcceleratorQuestionnaireBlock(block)),
  }));
}

export function findAcceleratorQuestionnaireBlockLocation(
  sections: readonly AcceleratorQuestionnaireSection[],
  blockId: string | null,
): AcceleratorQuestionnaireBlockLocation | null {
  if (!blockId) return null;

  for (const [sectionIndex, section] of sections.entries()) {
    const blockIndex = section.blocks.findIndex((block) => block.id === blockId);
    const block = section.blocks[blockIndex];
    if (block) return { block, blockIndex, section, sectionIndex };
  }

  return null;
}

export function findAcceleratorQuestionnaireQuestionLocation(
  sections: readonly AcceleratorQuestionnaireSection[],
  questionId: string | null,
) {
  if (!questionId) return null;

  for (const [sectionIndex, section] of sections.entries()) {
    const blockIndex = section.blocks.findIndex((block) => (
      block.kind === "question" && block.field.id === questionId
    ));
    const block = section.blocks[blockIndex];
    if (block?.kind === "question") {
      return { block, blockIndex, question: block.field, section, sectionIndex };
    }
  }

  return null;
}

export function updateSectionInSections(
  sections: readonly AcceleratorQuestionnaireSection[],
  sectionId: string,
  updater: (section: AcceleratorQuestionnaireSection) => AcceleratorQuestionnaireSection,
) {
  return sections.map((section) => (
    section.id === sectionId ? updater(section) : section
  ));
}

export function updateBlockInSections(
  sections: readonly AcceleratorQuestionnaireSection[],
  blockId: string,
  updater: (block: AcceleratorQuestionnaireBlock) => AcceleratorQuestionnaireBlock,
) {
  return sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => (
      block.id === blockId ? updater(block) : block
    )),
  }));
}

export function updateQuestionInSections(
  sections: readonly AcceleratorQuestionnaireSection[],
  questionId: string,
  updater: (question: AcceleratorQuestionnaireQuestion) => AcceleratorQuestionnaireQuestion,
) {
  return sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => (
      block.kind === "question" && block.field.id === questionId
        ? { ...block, field: updater(block.field) }
        : block
    )),
  }));
}

export function insertBlockInSections(
  sections: readonly AcceleratorQuestionnaireSection[],
  args: {
    block: AcceleratorQuestionnaireBlock;
    position?: AcceleratorQuestionnaireBlockInsertPosition;
    sectionId: string;
  },
): AcceleratorQuestionnairePrimitiveResult<readonly AcceleratorQuestionnaireSection[]> {
  let inserted = false;
  const position = args.position ?? DEFAULT_BLOCK_POSITION;
  const nextSections = updateSectionInSections(sections, args.sectionId, (section) => {
    const index = resolveInsertIndex(section.blocks, position);
    if (index === null) return section;
    inserted = true;
    return {
      ...section,
      blocks: [
        ...section.blocks.slice(0, index),
        args.block,
        ...section.blocks.slice(index),
      ],
    };
  });

  return inserted
    ? { ok: true, value: nextSections }
    : { ok: false, reason: "section_or_position_not_found", value: sections };
}

export function duplicateBlockInSections(
  sections: readonly AcceleratorQuestionnaireSection[],
  blockId: string,
  createId: AcceleratorQuestionnaireIdFactory = createAcceleratorQuestionnaireId,
) {
  const location = findAcceleratorQuestionnaireBlockLocation(sections, blockId);
  if (!location) {
    return { ok: false, reason: "block_not_found", value: sections };
  }

  const duplicate = cloneAcceleratorQuestionnaireBlock(location.block, {
    createId,
    preserveId: false,
  });
  const result = insertBlockInSections(sections, {
    block: duplicate,
    sectionId: location.section.id,
    position: { blockId, type: "after_block" },
  });

  return result.ok
    ? { ok: true, value: result.value, block: duplicate }
    : { ok: false, reason: result.reason, value: sections };
}

export function removeBlockFromSections(
  sections: readonly AcceleratorQuestionnaireSection[],
  args: { allowEmptySection?: boolean; blockId: string; sectionId?: string },
): AcceleratorQuestionnairePrimitiveResult<readonly AcceleratorQuestionnaireSection[]> {
  let removed = false;
  const nextSections = sections.map((section) => {
    if (args.sectionId && section.id !== args.sectionId) return section;
    const hasBlock = section.blocks.some((block) => block.id === args.blockId);
    if (!hasBlock) return section;
    if (!args.allowEmptySection && section.blocks.length <= 1) return section;
    removed = true;
    return {
      ...section,
      blocks: section.blocks.filter((block) => block.id !== args.blockId),
    };
  });

  return removed
    ? { ok: true, value: nextSections }
    : { ok: false, reason: "block_not_removed", value: sections };
}

function resolveInsertIndex(
  blocks: readonly AcceleratorQuestionnaireBlock[],
  position: AcceleratorQuestionnaireBlockInsertPosition,
) {
  if (position.type === "start") return 0;
  if (position.type === "end") return blocks.length;

  const index = blocks.findIndex((block) => block.id === position.blockId);
  return index >= 0 ? index + 1 : null;
}
