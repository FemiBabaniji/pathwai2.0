"use client";

import { InlineEditableText } from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import {
  DOCUMENT_ACTIONS_CLASS,
  DOCUMENT_BUTTON_CLASS,
  DOCUMENT_EDITOR_CLASS,
} from "./founder-note-drawer-styles";
import type { TextFieldController } from "./founder-note-view-types";

export function FounderNoteEditableField({
  canEdit,
  controller,
  inputClassName = "",
  viewClassName = "",
}: {
  canEdit: boolean;
  controller: TextFieldController;
  inputClassName?: string;
  viewClassName?: string;
}) {
  return (
    <InlineEditableText
      canEdit={canEdit}
      multiline={controller.multiline}
      onSave={controller.save}
      placeholder={controller.placeholder}
      rows={controller.rows}
      saving={controller.saving}
      showEditBadge={false}
      value={controller.value}
      actionsClassName={DOCUMENT_ACTIONS_CLASS}
      buttonClassName={DOCUMENT_BUTTON_CLASS}
      cancelButtonClassName="border-[rgba(27,27,24,0.1)] text-[#5F5547] hover:border-[rgba(27,27,24,0.2)] hover:text-[#1B1B18]"
      editorClassName={DOCUMENT_EDITOR_CLASS}
      inputClassName={inputClassName}
      saveTone="ink"
      viewClassName={viewClassName}
    />
  );
}

export function triggerInlineEditable(node: HTMLDivElement | null) {
  node?.querySelector<HTMLButtonElement>("button[data-inline-editable]")?.click();
}
