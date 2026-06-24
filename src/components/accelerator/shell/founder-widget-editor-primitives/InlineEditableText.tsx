"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  InlineEditableActions,
  useUnsavedNavigationGuard,
} from "./InlineEditableShared";

export function InlineEditableText({
  canEdit,
  multiline = false,
  onSave,
  placeholder,
  rows = 3,
  saving = false,
  showEditBadge = true,
  value,
  viewClassName = "",
  inputClassName = "",
  buttonClassName = "",
  cancelButtonClassName = "",
  editorClassName = "",
  actionsClassName = "",
  saveButtonClassName = "",
  saveTone = "primary",
  savedBadgeClassName = "",
  editBadgeClassName = "",
  editBadgeLabel = "Edit",
}: {
  canEdit: boolean;
  multiline?: boolean;
  onSave: (value: string) => Promise<void> | void;
  placeholder: string;
  rows?: number;
  saving?: boolean;
  showEditBadge?: boolean;
  value: string;
  viewClassName?: string;
  inputClassName?: string;
  buttonClassName?: string;
  cancelButtonClassName?: string;
  editorClassName?: string;
  actionsClassName?: string;
  saveButtonClassName?: string;
  saveTone?: "primary" | "ink";
  savedBadgeClassName?: string;
  editBadgeClassName?: string;
  editBadgeLabel?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(false);
  const fieldId = useId();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const dirty = draft !== value;

  useUnsavedNavigationGuard(editing && dirty);

  useEffect(() => {
    if (!editing) {
      const syncTimer = window.setTimeout(() => {
        setDraft(value);
      }, 0);
      return () => window.clearTimeout(syncTimer);
    }
  }, [editing, value]);

  useEffect(() => {
    if (!saved) {
      return undefined;
    }

    const timer = window.setTimeout(() => setSaved(false), 1400);
    return () => window.clearTimeout(timer);
  }, [saved]);

  useLayoutEffect(() => {
    if (!editing || !multiline || !textareaRef.current) {
      return;
    }

    textareaRef.current.style.height = "0px";
    textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
  }, [draft, editing, multiline]);

  async function handleSave() {
    await onSave(draft);
    setEditing(false);
    setSaved(true);
  }

  function handleCancel() {
    setDraft(value);
    setEditing(false);
  }

  if (editing) {
    return (
      <div data-inline-editable={fieldId} className={editorClassName}>
        {multiline ? (
          <textarea
            ref={textareaRef}
            value={draft}
            rows={rows}
            className={`min-h-[92px] w-full rounded-[18px] border border-[#d6c8b7] bg-white/94 px-3.5 py-3 text-sm leading-6 text-[#171b22] outline-none transition focus:border-[#173f8a] focus:ring-2 focus:ring-[#173f8a]/10 ${inputClassName}`}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                handleCancel();
              }

              if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                event.preventDefault();
                void handleSave();
              }
            }}
            placeholder={placeholder}
            autoFocus
          />
        ) : (
          <input
            value={draft}
            className={`w-full rounded-[18px] border border-[#d6c8b7] bg-white/94 px-3.5 py-2.5 text-sm text-[#171b22] outline-none transition focus:border-[#173f8a] focus:ring-2 focus:ring-[#173f8a]/10 ${inputClassName}`}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                handleCancel();
              }

              if (event.key === "Enter") {
                event.preventDefault();
                void handleSave();
              }
            }}
            placeholder={placeholder}
            autoFocus
          />
        )}
        <InlineEditableActions
          dirty={dirty}
          editing={editing}
          onCancel={handleCancel}
          onSave={() => {
            void handleSave();
          }}
          saving={saving}
          cancelButtonClassName={cancelButtonClassName}
          className={actionsClassName}
          saveButtonClassName={saveButtonClassName}
          saveTone={saveTone}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      data-inline-editable={fieldId}
      disabled={!canEdit}
      onClick={() => {
        if (canEdit) {
          setEditing(true);
        }
      }}
      className={`group inline-flex w-full items-start gap-2 text-left ${canEdit ? "cursor-text" : "cursor-default"} ${buttonClassName}`}
    >
      <span className={`min-w-0 flex-1 ${viewClassName}`}>
        {value || (
          <span className="text-[#8c95a4]">
            {placeholder}
          </span>
        )}
      </span>
      {saved ? (
        <span className={`rounded-full bg-[#e6f0ff] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#173f8a] ${savedBadgeClassName}`}>
          Saved
        </span>
      ) : canEdit && showEditBadge ? (
        <span className={`rounded-full border border-[#d6dfef] bg-white/92 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#173f8a] opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 ${editBadgeClassName}`}>
          {editBadgeLabel}
        </span>
      ) : null}
    </button>
  );
}
