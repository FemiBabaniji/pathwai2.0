import type {
  AcceleratorFormFieldTemplate,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireRequestBlock,
  AcceleratorQuestionnaireUploadBlock,
} from "@/lib/accelerator/questionnaire-templates-shared";
import {
  addRequestFieldToBlock,
  removeRequestFieldFromBlock,
  setRequestFieldOptions,
  setRequestFieldType,
} from "@/lib/accelerator/questionnaire-request-field-primitives";
import type { UpdateActiveQuestionnaireTemplate } from "./workspace-shared";
import {
  QUESTION_TYPE_OPTIONS,
  updateBlockInSections,
} from "./workspace-shared";
import {
  buildRequestFieldDraft,
  updateRequestField,
} from "./questionnaire-controller-request-field-helpers";

export function createQuestionnaireBlockEditActions(args: {
  showToast: (message: string) => void;
  updateActiveTemplate: UpdateActiveQuestionnaireTemplate;
}) {
  const { showToast, updateActiveTemplate } = args;

  function setUploadBlockLabel(block: AcceleratorQuestionnaireUploadBlock, nextLabel: string) {
    const normalizedLabel = nextLabel.trim();
    if (normalizedLabel.length === 0) {
      showToast("Document block label cannot be empty");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "upload"
            ? { ...currentBlock, label: normalizedLabel }
            : currentBlock
        )),
      },
    }));
  }

  function setUploadBlockHelpText(block: AcceleratorQuestionnaireUploadBlock, nextHelpText: string) {
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "upload"
            ? { ...currentBlock, helpText: nextHelpText.trim() || null }
            : currentBlock
        )),
      },
    }));
  }

  function renameUploadBlock(block: AcceleratorQuestionnaireUploadBlock) {
    const nextLabel = window.prompt("Document block label", block.label);
    if (nextLabel === null) return;
    setUploadBlockLabel(block, nextLabel);
  }

  function editUploadHelpText(block: AcceleratorQuestionnaireUploadBlock) {
    const nextHelpText = window.prompt("Document block help text", block.helpText ?? "");
    if (nextHelpText === null) return;
    setUploadBlockHelpText(block, nextHelpText);
  }

  function editUploadAcceptedFileTypes(block: AcceleratorQuestionnaireUploadBlock) {
    const nextValue = window.prompt("Accepted file types, comma separated", block.acceptedFileTypes.join(", "));
    if (nextValue === null) return;
    const fileTypes = nextValue
      .split(",")
      .map((entry) => entry.trim().toLowerCase().replace(/^\./, ""))
      .filter(Boolean);
    if (fileTypes.length === 0) {
      showToast("Add at least one file type");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "upload"
            ? { ...currentBlock, acceptedFileTypes: fileTypes }
            : currentBlock
        )),
      },
    }));
  }

  function editUploadMaxFiles(block: AcceleratorQuestionnaireUploadBlock) {
    const nextValue = window.prompt("Maximum file count", String(block.maxFiles));
    if (nextValue === null) return;
    const parsed = Number(nextValue.trim());
    if (!Number.isFinite(parsed) || parsed < 1) {
      showToast("Enter a file count of 1 or more");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "upload"
            ? { ...currentBlock, maxFiles: Math.max(1, Math.round(parsed)) }
            : currentBlock
        )),
      },
    }));
  }

  function renameRequestBlock(block: AcceleratorQuestionnaireRequestBlock) {
    const nextTitle = window.prompt("Request block title", block.title);
    if (nextTitle === null) return;
    if (nextTitle.trim().length === 0) {
      showToast("Request block title cannot be empty");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? { ...currentBlock, title: nextTitle.trim() }
            : currentBlock
        )),
      },
    }));
  }

  function editRequestDescription(block: AcceleratorQuestionnaireRequestBlock) {
    const nextDescription = window.prompt("Request block description", block.description ?? "");
    if (nextDescription === null) return;
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? { ...currentBlock, description: nextDescription.trim() || null }
            : currentBlock
        )),
      },
    }));
  }

  function addRequestField(block: AcceleratorQuestionnaireRequestBlock) {
    const nextLabel = window.prompt("New request field label", "Support detail");
    if (nextLabel === null) return;
    if (nextLabel.trim().length === 0) {
      showToast("Request field label cannot be empty");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? addRequestFieldToBlock(currentBlock, buildRequestFieldDraft(nextLabel.trim(), "text", currentBlock))
            : currentBlock
        )),
      },
    }));
  }

  function renameRequestField(block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) {
    const nextLabel = window.prompt("Request field label", field.label);
    if (nextLabel === null) return;
    if (nextLabel.trim().length === 0) {
      showToast("Request field label cannot be empty");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? updateRequestField(currentBlock, field.id, (currentField) => ({
                ...currentField,
                label: nextLabel.trim(),
              }))
            : currentBlock
        )),
      },
    }));
  }

  function editRequestFieldHelpText(block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) {
    const nextHelpText = window.prompt("Request field help text", field.helpText ?? "");
    if (nextHelpText === null) return;
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? updateRequestField(currentBlock, field.id, (currentField) => ({
                ...currentField,
                helpText: nextHelpText.trim() || null,
              }))
            : currentBlock
        )),
      },
    }));
  }

  function editRequestFieldType(block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) {
    const nextType = window.prompt(
      `Request field type: ${QUESTION_TYPE_OPTIONS.join(", ")}`,
      field.type,
    )?.trim() as AcceleratorQuestionnaireQuestion["type"] | undefined;
    if (!nextType) return;
    if (!QUESTION_TYPE_OPTIONS.includes(nextType)) {
      showToast("Unsupported request field type");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? setRequestFieldType(currentBlock, { fieldId: field.id, type: nextType })
            : currentBlock
        )),
      },
    }));
  }

  function editRequestFieldOptions(block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) {
    if (field.type !== "single_select" && field.type !== "multi_select") {
      showToast("Switch the request field to single_select or multi_select first");
      return;
    }
    const nextOptions = window.prompt("Options, one per line", field.options.map((option) => option.label).join("\n"));
    if (nextOptions === null) return;
    const labels = nextOptions.split("\n").map((value) => value.trim()).filter(Boolean);
    if (labels.length === 0) {
      showToast("Add at least one option");
      return;
    }
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? setRequestFieldOptions(currentBlock, { fieldId: field.id, labels })
            : currentBlock
        )),
      },
    }));
  }

  function toggleBlockRequired(block: AcceleratorQuestionnaireUploadBlock | AcceleratorQuestionnaireRequestBlock) {
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === block.kind
            ? { ...currentBlock, required: !currentBlock.required }
            : currentBlock
        )),
      },
    }));
  }

  function toggleRequestFieldRequired(block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) {
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? updateRequestField(currentBlock, field.id, (currentField) => ({
                ...currentField,
                required: !currentField.required,
              }))
            : currentBlock
        )),
      },
    }));
  }

  function deleteRequestField(block: AcceleratorQuestionnaireRequestBlock, field: AcceleratorFormFieldTemplate) {
    if (block.fields.length <= 1) {
      showToast("Keep at least one field on each request block");
      return;
    }
    if (!window.confirm(`Delete "${field.label}"?`)) return;
    updateActiveTemplate((entry) => ({
      ...entry,
      template: {
        ...entry.template,
        sections: updateBlockInSections(entry.template.sections, block.id, (currentBlock) => (
          currentBlock.kind === "request"
            ? removeRequestFieldFromBlock(currentBlock, field.id).value
            : currentBlock
        )),
      },
    }));
  }

  return {
    addRequestField,
    deleteRequestField,
    editRequestDescription,
    editRequestFieldHelpText,
    editRequestFieldOptions,
    editRequestFieldType,
    editUploadAcceptedFileTypes,
    editUploadHelpText,
    editUploadMaxFiles,
    renameRequestBlock,
    renameRequestField,
    renameUploadBlock,
    setUploadBlockHelpText,
    setUploadBlockLabel,
    toggleBlockRequired,
    toggleRequestFieldRequired,
  };
}
