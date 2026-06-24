"use client";

import { useEffect, useState } from "react";
import {
  InlineEditableActions,
  useUnsavedNavigationGuard,
} from "./InlineEditableShared";
import { WidgetEditorMultiSelect } from "./WidgetEditorControls";

function InlineEditableStatusBadge({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`rounded-full border border-[#d6dfef] bg-white/92 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#173f8a] ${className}`}>
      {children}
    </span>
  );
}

export function InlineEditableSelect({
  canEdit,
  onSave,
  options,
  placeholder,
  saving = false,
  showEditBadge = true,
  value,
  buttonClassName = "",
  viewClassName = "",
  editorClassName = "",
  actionsClassName = "",
  savedBadgeClassName = "",
  editBadgeClassName = "",
  editBadgeLabel = "Edit",
}: {
  canEdit: boolean;
  onSave: (value: string) => Promise<void> | void;
  options: readonly string[];
  placeholder: string;
  saving?: boolean;
  showEditBadge?: boolean;
  value: string;
  buttonClassName?: string;
  viewClassName?: string;
  editorClassName?: string;
  actionsClassName?: string;
  savedBadgeClassName?: string;
  editBadgeClassName?: string;
  editBadgeLabel?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const [saved, setSaved] = useState(false);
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
      <div className={editorClassName}>
        <select
          value={draft}
          className="w-full rounded-[18px] border border-[#d6c8b7] bg-white/94 px-3.5 py-2.5 text-sm text-[#171b22] outline-none transition focus:border-[#173f8a] focus:ring-2 focus:ring-[#173f8a]/10"
          onChange={(event) => setDraft(event.target.value)}
          autoFocus
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
        <InlineEditableActions
          dirty={dirty}
          editing={editing}
          onCancel={handleCancel}
          onSave={() => {
            void handleSave();
          }}
          saving={saving}
          className={actionsClassName}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={!canEdit}
      onClick={() => {
        if (canEdit) {
          setEditing(true);
        }
      }}
      className={`group inline-flex w-full items-center gap-2 text-left ${canEdit ? "cursor-pointer" : "cursor-default"} ${buttonClassName}`}
    >
      <span className={`min-w-0 flex-1 ${viewClassName}`}>
        {value || <span className="text-[#8c95a4]">{placeholder}</span>}
      </span>
      {saved ? (
        <InlineEditableStatusBadge className={savedBadgeClassName}>
          Saved
        </InlineEditableStatusBadge>
      ) : canEdit && showEditBadge ? (
        <InlineEditableStatusBadge className={`opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 ${editBadgeClassName}`}>
          {editBadgeLabel}
        </InlineEditableStatusBadge>
      ) : null}
    </button>
  );
}

export function InlineEditableMultiSelect({
  canEdit,
  onSave,
  options,
  saving = false,
  value,
  buttonClassName = "",
}: {
  canEdit: boolean;
  onSave: (value: string[]) => Promise<void> | void;
  options: readonly string[];
  saving?: boolean;
  value: string[];
  buttonClassName?: string;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string[]>(value);
  const [saved, setSaved] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(value);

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
      <div>
        <WidgetEditorMultiSelect
          value={draft}
          options={options}
          onChange={setDraft}
        />
        <InlineEditableActions
          dirty={dirty}
          editing={editing}
          onCancel={handleCancel}
          onSave={() => {
            void handleSave();
          }}
          saving={saving}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={!canEdit}
      onClick={() => {
        if (canEdit) {
          setEditing(true);
        }
      }}
      className={`group inline-flex items-center gap-2 text-left ${canEdit ? "cursor-pointer" : "cursor-default"} ${buttonClassName}`}
    >
      {saved ? (
        <InlineEditableStatusBadge>
          Saved
        </InlineEditableStatusBadge>
      ) : canEdit ? (
        <InlineEditableStatusBadge className="opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
          Edit selections
        </InlineEditableStatusBadge>
      ) : null}
    </button>
  );
}
