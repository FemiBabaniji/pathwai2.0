"use client";

import { Plus, X } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import {
  InlineEditableActions,
  useUnsavedNavigationGuard,
} from "@/components/accelerator/shell/founder-widget-editor-primitives/InlineEditableShared";

type FounderPillListFieldProps = {
  canEdit: boolean;
  label: string;
  placeholder: string;
  saving: boolean;
  value: string;
  onSave: (value: string) => Promise<void>;
};

function normalizeItems(value: string) {
  return value
    .split(/\r?\n|[,;]+/g)
    .map((item) => item.trim())
    .filter(Boolean);
}

function serializeItems(items: string[]) {
  return items
    .map((item) => item.trim())
    .filter(Boolean)
    .join("\n");
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#8F8B81]">
      <span>{children}</span>
    </label>
  );
}

export function FounderPillListField({
  canEdit,
  label,
  placeholder,
  saving,
  value,
  onSave,
}: FounderPillListFieldProps) {
  const normalizedValue = useMemo(() => normalizeItems(value), [value]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string[]>(normalizedValue);
  const normalizedDraft = useMemo(
    () => draft.map((item) => item.trim()).filter(Boolean),
    [draft],
  );
  const dirty = JSON.stringify(normalizedDraft) !== JSON.stringify(normalizedValue);

  useUnsavedNavigationGuard(editing && dirty);

  async function handleSave() {
    await onSave(serializeItems(normalizedDraft));
    setEditing(false);
  }

  function openEditor() {
    setDraft(normalizedValue.length > 0 ? normalizedValue : [""]);
    setEditing(true);
  }

  function updateItem(index: number, nextValue: string) {
    setDraft((current) => current.map((item, itemIndex) => (
      itemIndex === index ? nextValue : item
    )));
  }

  function removeItem(index: number) {
    setDraft((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8F8B81]">
          {label}
        </div>
        {canEdit ? (
          <button
            type="button"
            onClick={() => {
              if (editing) {
                setDraft((current) => [...current, ""]);
                return;
              }

              openEditor();
            }}
            className="inline-flex items-center gap-1.5 text-[13px] text-[#8F8B81] transition hover:text-[#1B1B18]"
          >
            {editing ? <Plus size={14} /> : null}
            {editing ? "Add strength" : "Edit"}
          </button>
        ) : null}
      </div>

      {editing ? (
        <div className="grid gap-3">
          {draft.map((item, index) => (
            <div key={`${index}:${item}`} className="grid gap-2 border-t border-[rgba(27,27,24,0.08)] pt-3">
              <FieldLabel>
                Strength
                <div className="flex items-center gap-2">
                  <input
                    value={item}
                    onChange={(event) => updateItem(index, event.target.value)}
                    placeholder="Strength"
                    className="w-full rounded-[12px] border border-[rgba(27,27,24,0.1)] bg-white px-3 py-2 text-[14px] text-[#1B1B18] outline-none transition focus:border-[rgba(27,27,24,0.22)] focus:ring-0"
                  />
                  {draft.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-[12px] border border-[rgba(27,27,24,0.08)] text-[#8F8B81] transition hover:text-[#1B1B18]"
                    >
                      <X size={14} />
                    </button>
                  ) : null}
                </div>
              </FieldLabel>
            </div>
          ))}
        </div>
      ) : normalizedValue.length > 0 ? (
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => {
            if (canEdit) {
              openEditor();
            }
          }}
          className={`flex flex-wrap gap-2 text-left ${canEdit ? "cursor-text" : "cursor-default"}`}
        >
          {normalizedValue.map((item) => (
            <span
              key={item}
              className="rounded-full border border-[rgba(27,27,24,0.08)] bg-[#FCFBF7] px-3 py-1.5 text-[12px] text-[#3F3D37]"
            >
              {item}
            </span>
          ))}
        </button>
      ) : (
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => {
            if (canEdit) {
              openEditor();
            }
          }}
          className={`border-t border-[rgba(27,27,24,0.08)] pt-3 text-left text-[14px] leading-6 text-[#8F8B81] ${canEdit ? "cursor-text" : "cursor-default"}`}
        >
          {placeholder}
        </button>
      )}

      <InlineEditableActions
        cancelButtonClassName="border-[rgba(27,27,24,0.1)] text-[#5F5547] hover:border-[rgba(27,27,24,0.2)] hover:text-[#1B1B18]"
        dirty={dirty}
        editing={editing}
        onCancel={() => {
          setDraft(normalizedValue);
          setEditing(false);
        }}
        onSave={() => {
          void handleSave();
        }}
        saveTone="ink"
        saving={saving}
      />
    </div>
  );
}
