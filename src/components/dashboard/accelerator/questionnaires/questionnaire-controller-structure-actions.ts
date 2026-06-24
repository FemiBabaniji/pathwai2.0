import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import { cloneAcceleratorQuestionnaireBlock } from "@/lib/accelerator/questionnaire-block-primitives";
import {
  findQuestionnaireQuestionSequenceItem,
  insertBlockInQuestionnaireSequence,
  removeBlockFromQuestionnaireSequence,
} from "@/lib/accelerator/questionnaire-block-sequence";
import type { AcceleratorQuestionnaireWorkspaceTemplate } from "@/lib/accelerator/questionnaire-workspace-types";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import {
  buildDraftQuestionBlock,
  buildDraftRequestBlock,
  buildDraftSection,
  buildDraftUploadBlock,
  STATUS_OPTIONS,
  updateSectionInSections,
} from "./workspace-shared";

export function createQuestionnaireStructureActions(args: {
  activeTemplateEntry: AcceleratorQuestionnaireWorkspaceTemplate | null;
  editQuestionHelpText: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionOptions: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionTarget: (question: AcceleratorQuestionnaireQuestion) => void;
  editQuestionType: (question: AcceleratorQuestionnaireQuestion) => void;
  setSelectedQuestionId: (questionId: string | null) => void;
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const {
    activeTemplateEntry,
    editQuestionHelpText,
    editQuestionOptions,
    editQuestionTarget,
    editQuestionType,
    setSelectedQuestionId,
    showToast,
    updateActiveTemplate,
  } = args;

  function addQuestionAfter(args: { afterQuestionId: string | null; sectionId: string }) {
    const newQuestion = buildDraftQuestionBlock();
    setSelectedQuestionId(newQuestion.id);
    insertBuiltBlock({ ...args, block: newQuestion });
  }

  function addDocumentAfter(args: { afterQuestionId: string | null; sectionId: string }) {
    const newBlock = buildDraftUploadBlock();
    setSelectedQuestionId(newBlock.id);
    insertBuiltBlock({ ...args, block: newBlock });
  }

  function addRequestAfter(args: { afterQuestionId: string | null; sectionId: string }) {
    const newBlock = buildDraftRequestBlock();
    setSelectedQuestionId(newBlock.id);
    insertBuiltBlock({ ...args, block: newBlock });
  }

  function insertBuiltBlock(args: {
    afterQuestionId: string | null;
    block: AcceleratorQuestionnaireBlock;
    sectionId: string;
  }) {
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: insertBlockInQuestionnaireSequence(entry.template.sections, {
          afterBlockId: args.afterQuestionId,
          block: args.block,
          fallbackSectionId: args.sectionId,
        }).value,
        ui: { ...entry.template.ui, builderVisibleQuestionCount: null },
      },
    }));
  }

  function addSectionAfter(sectionId: string) {
    const sectionCount = activeTemplateEntry?.template.sections.length ?? 0;
    const newSection = buildDraftSection(`Section ${sectionCount + 1}`);
    setSelectedQuestionId(newSection.blocks[0]?.id ?? null);
    updateActiveTemplate((entry) => {
      const sectionIndex = entry.template.sections.findIndex((section) => section.id === sectionId);
      const visibleSectionIds = entry.template.ui.builderVisibleSectionIds.length > 0
        ? [...entry.template.ui.builderVisibleSectionIds, newSection.id]
        : entry.template.ui.builderVisibleSectionIds;
      return {
        ...entry,
        template: {
          ...entry.template,
          sections: [...entry.template.sections.slice(0, sectionIndex + 1), newSection, ...entry.template.sections.slice(sectionIndex + 1)],
          ui: { ...entry.template.ui, builderVisibleSectionIds: visibleSectionIds, builderVisibleQuestionCount: null },
        },
      };
    });
  }

  function insertBlock(args: {
    afterQuestionId: string | null;
    sectionId: string;
    type: "question" | "document" | "request" | "section";
  }) {
    if (args.type === "question") return void addQuestionAfter(args);
    if (args.type === "document") return void addDocumentAfter(args);
    if (args.type === "request") return void addRequestAfter(args);
    return void addSectionAfter(args.sectionId);
  }

  function promptForAdd(args: { afterQuestionId: string | null; sectionId: string }) {
    const action = window.prompt("Add what? question, document, request, or section", "question")?.trim().toLowerCase();
    if (!action) return;
    if (action === "question" || action === "document" || action === "request" || action === "section") {
      return void insertBlock({ ...args, type: action });
    }
    showToast("Use question, document, request, or section");
  }

  function duplicateQuestion(question: AcceleratorQuestionnaireQuestion, sectionId: string) {
    const sourceBlock = findQuestionnaireQuestionSequenceItem(
      activeTemplateEntry?.template.sections ?? [],
      question.id,
    )?.block ?? null;
    if (!sourceBlock) return;
    const duplicate = cloneAcceleratorQuestionnaireBlock(sourceBlock, { preserveId: false });
    if (duplicate.kind !== "question") return;

    setSelectedQuestionId(duplicate.field.id);
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: insertBlockInQuestionnaireSequence(entry.template.sections, {
          afterBlockId: question.id,
          block: duplicate,
          fallbackSectionId: sectionId,
        }).value,
        ui: { ...entry.template.ui, builderVisibleQuestionCount: null },
      },
    }));
  }

  function duplicateUploadBlock(block: AcceleratorQuestionnaireUploadBlock, sectionId: string) {
    const duplicate = cloneAcceleratorQuestionnaireBlock(block, { preserveId: false });

    setSelectedQuestionId(duplicate.id);

    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: insertBlockInQuestionnaireSequence(entry.template.sections, {
          afterBlockId: block.id,
          block: duplicate,
          fallbackSectionId: sectionId,
        }).value,
      },
    }));
  }

  function duplicateRequestBlock(block: AcceleratorQuestionnaireRequestBlock, sectionId: string) {
    const duplicate = cloneAcceleratorQuestionnaireBlock(block, { preserveId: false });

    setSelectedQuestionId(duplicate.id);

    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: insertBlockInQuestionnaireSequence(entry.template.sections, {
          afterBlockId: block.id,
          block: duplicate,
          fallbackSectionId: sectionId,
        }).value,
      },
    }));
  }

  function deleteQuestion(question: AcceleratorQuestionnaireQuestion, sectionId: string) {
    const section = activeTemplateEntry?.template.sections.find((currentSection) => currentSection.id === sectionId) ?? null;
    if (section && section.blocks.length <= 1) {
      showToast("Delete the section instead of removing its last block");
      return;
    }
    if (!window.confirm(`Delete "${question.label}"?`)) return;
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: removeBlockFromQuestionnaireSequence(entry.template.sections, {
          blockId: question.id,
        }).value,
      },
    }));
    setSelectedQuestionId(null);
  }

  function deleteBlock(args: { blockId: string; label: string; sectionId: string }) {
    const section = activeTemplateEntry?.template.sections.find((currentSection) => currentSection.id === args.sectionId) ?? null;
    if (section && section.blocks.length <= 1) {
      showToast("Delete the section instead of removing its last block");
      return;
    }
    if (!window.confirm(`Delete "${args.label}"?`)) return;
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: removeBlockFromQuestionnaireSequence(entry.template.sections, {
          blockId: args.blockId,
        }).value,
      },
    }));
    setSelectedQuestionId(null);
  }

  function openQuestionActions(args: { question: AcceleratorQuestionnaireQuestion; sectionId: string }) {
    const action = window.prompt(
      "Question action: help, type, target, options, delete",
      args.question.type === "single_select" || args.question.type === "multi_select" ? "options" : "type",
    )?.trim().toLowerCase();
    if (!action) return;
    if (action === "help") return void editQuestionHelpText(args.question);
    if (action === "type") return void editQuestionType(args.question);
    if (action === "target") return void editQuestionTarget(args.question);
    if (action === "options") return void editQuestionOptions(args.question);
    if (action === "delete") return void deleteQuestion(args.question, args.sectionId);
    showToast("Use help, type, target, options, or delete");
  }

  function cycleQuestionnaireStatus() {
    if (!activeTemplateEntry) return;
    const currentIndex = STATUS_OPTIONS.indexOf(activeTemplateEntry.template.status);
    const nextStatus = STATUS_OPTIONS[(currentIndex + 1) % STATUS_OPTIONS.length] ?? "draft";
    updateActiveTemplate((entry) => ({
      ...entry,
      template: { ...entry.template, status: nextStatus },
    }));
  }

  return {
    cycleQuestionnaireStatus,
    deleteBlock,
    duplicateQuestion,
    duplicateRequestBlock,
    duplicateUploadBlock,
    insertBlock,
    openQuestionActions,
    promptForAdd,
  };
}
