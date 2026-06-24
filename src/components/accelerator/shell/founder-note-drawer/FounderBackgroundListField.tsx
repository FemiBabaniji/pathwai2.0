"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  useMemo,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import {
  createFounderBackgroundEntry,
  founderBackgroundDateRange,
  founderBackgroundEntryInitials,
  type FounderBackgroundEntry,
  type FounderBackgroundKind,
} from "@/lib/accelerator/founder-background";
import {
  InlineEditableActions,
  useUnsavedNavigationGuard,
} from "@/components/accelerator/shell/founder-widget-editor-primitives/InlineEditableShared";

type FounderBackgroundListFieldProps = {
  canEdit: boolean;
  kind: FounderBackgroundKind;
  label: string;
  placeholder: string;
  saving: boolean;
  value: FounderBackgroundEntry[];
  variant: "sidebar" | "workspace";
  onSave: (value: FounderBackgroundEntry[]) => Promise<void>;
};

function normalizeEntries(entries: FounderBackgroundEntry[]) {
  return entries.map((entry) => ({
    ...entry,
    title: entry.title.trim(),
    organization: entry.organization.trim(),
    location: entry.location.trim(),
    startDate: entry.startDate.trim(),
    endDate: entry.endDate.trim(),
    summary: entry.summary.trim(),
  }));
}

function entryIsEmpty(entry: FounderBackgroundEntry) {
  return !entry.title.trim()
    && !entry.organization.trim()
    && !entry.location.trim()
    && !entry.startDate.trim()
    && !entry.endDate.trim()
    && !entry.summary.trim();
}

function buildEntryCopy(kind: FounderBackgroundKind) {
  return kind === "experience"
    ? { addLabel: "Add role", orgLabel: "Company", summaryLabel: "Scope", titleLabel: "Role" }
    : { addLabel: "Add school", orgLabel: "School", summaryLabel: "Focus", titleLabel: "Program" };
}

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <label className="grid gap-1.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[#8F8B81]">
      <span>{children}</span>
    </label>
  );
}

function Input({
  className = "",
  ...props
}: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-[12px] border border-[rgba(27,27,24,0.1)] bg-white px-3 py-2 text-[14px] text-[#1B1B18] outline-none transition focus:border-[rgba(27,27,24,0.22)] focus:ring-0 ${className}`}
    />
  );
}

function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="min-h-[88px] w-full rounded-[12px] border border-[rgba(27,27,24,0.1)] bg-white px-3 py-2.5 text-[14px] leading-6 text-[#1B1B18] outline-none transition focus:border-[rgba(27,27,24,0.22)] focus:ring-0"
    />
  );
}

export function FounderBackgroundListField({
  canEdit,
  kind,
  label,
  placeholder,
  saving,
  value,
  variant,
  onSave,
}: FounderBackgroundListFieldProps) {
  const copy = useMemo(() => buildEntryCopy(kind), [kind]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<FounderBackgroundEntry[]>(value);
  const normalizedValue = useMemo(() => normalizeEntries(value), [value]);
  const normalizedDraft = useMemo(() => normalizeEntries(draft), [draft]);
  const dirty = JSON.stringify(normalizedDraft) !== JSON.stringify(normalizedValue);

  useUnsavedNavigationGuard(editing && dirty);

  async function handleSave() {
    await onSave(normalizedDraft.filter((entry) => !entryIsEmpty(entry)));
    setEditing(false);
  }

  function updateEntry(entryId: string, patch: Partial<FounderBackgroundEntry>) {
    setDraft((current) => current.map((entry) => (
      entry.id === entryId ? { ...entry, ...patch } : entry
    )));
  }

  function removeEntry(entryId: string) {
    setDraft((current) => current.filter((entry) => entry.id !== entryId));
  }

  function addEntry() {
    setDraft((current) => [...current, createFounderBackgroundEntry(kind)]);
    setEditing(true);
  }

  function openEditor() {
    setDraft(value);
    setEditing(true);
  }

  const entries = editing ? draft : value;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[24px] font-medium tracking-[-0.02em] text-[#1B1B18]">
          {label}
        </h2>
        {canEdit ? (
          <button
            type="button"
            onClick={() => {
              if (editing || entries.length === 0 || variant === "workspace") {
                addEntry();
                return;
              }

              openEditor();
            }}
            className="inline-flex items-center gap-1.5 text-[13px] text-[#8F8B81] transition hover:text-[#1B1B18]"
          >
            {editing || variant === "workspace" ? <Plus size={14} /> : null}
            {editing || variant === "workspace" ? copy.addLabel : "Edit"}
          </button>
        ) : null}
      </div>

      {entries.length === 0 && !editing ? (
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => {
            if (canEdit) {
              addEntry();
            }
          }}
          className={`border-t border-[rgba(27,27,24,0.08)] pt-4 text-left text-[14px] leading-6 text-[#8F8B81] ${canEdit ? "cursor-text" : "cursor-default"}`}
        >
          {placeholder}
        </button>
      ) : null}

      {entries.map((entry) => (
        editing ? (
          <div key={entry.id} className="grid gap-4 border-t border-[rgba(27,27,24,0.08)] pt-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <FieldLabel>
                {copy.titleLabel}
                <Input
                  value={entry.title}
                  onChange={(event) => updateEntry(entry.id, { title: event.target.value })}
                  placeholder={copy.titleLabel}
                />
              </FieldLabel>
              <FieldLabel>
                {copy.orgLabel}
                <Input
                  value={entry.organization}
                  onChange={(event) => updateEntry(entry.id, { organization: event.target.value })}
                  placeholder={copy.orgLabel}
                />
              </FieldLabel>
              <FieldLabel>
                Location
                <Input
                  value={entry.location}
                  onChange={(event) => updateEntry(entry.id, { location: event.target.value })}
                  placeholder="Location"
                />
              </FieldLabel>
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldLabel>
                  Start
                  <Input
                    value={entry.startDate}
                    onChange={(event) => updateEntry(entry.id, { startDate: event.target.value })}
                    placeholder="2023"
                  />
                </FieldLabel>
                <FieldLabel>
                  End
                  <Input
                    value={entry.endDate}
                    onChange={(event) => updateEntry(entry.id, { endDate: event.target.value })}
                    placeholder={kind === "experience" ? "Now" : "2016"}
                  />
                </FieldLabel>
              </div>
              <div className="sm:col-span-2">
                <FieldLabel>
                  {copy.summaryLabel}
                  <Textarea
                    value={entry.summary}
                    onChange={(event) => updateEntry(entry.id, { summary: event.target.value })}
                    placeholder={copy.summaryLabel}
                  />
                </FieldLabel>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => removeEntry(entry.id)}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#8F8B81] transition hover:text-[#1B1B18]"
              >
                <Trash2 size={13} />
                Remove
              </button>
            </div>
          </div>
        ) : (
          <button
            key={entry.id}
            type="button"
            disabled={!canEdit}
            onClick={() => {
              if (canEdit) {
                openEditor();
              }
            }}
            className={`grid gap-3 border-t border-[rgba(27,27,24,0.08)] pt-4 text-left ${variant === "workspace" ? "sm:grid-cols-[64px_minmax(0,1fr)_108px]" : "sm:grid-cols-[56px_minmax(0,1fr)]"} ${canEdit ? "cursor-text" : "cursor-default"}`}
          >
            <div className="grid h-[56px] w-[56px] place-items-center rounded-[14px] border border-[rgba(27,27,24,0.08)] bg-[#FCFBF7] text-[14px] font-semibold text-[#5F5547]">
              {founderBackgroundEntryInitials(entry)}
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold tracking-[-0.012em] text-[#1B1B18] sm:text-[16px]">
                {entry.title || copy.titleLabel}
              </div>
              <div className="mt-1 text-[14px] leading-6 text-[#3F3D37]">
                {[entry.organization, entry.location].filter(Boolean).join(" · ")}
              </div>
              {entry.summary ? (
                <div className="mt-2 max-w-[60ch] text-[14px] leading-6 text-[#8F8B81]">
                  {entry.summary}
                </div>
              ) : null}
            </div>
            {variant === "workspace" ? (
              <div className="text-left font-mono text-[12px] text-[#8F8B81] sm:text-right">
                {founderBackgroundDateRange(entry)}
              </div>
            ) : null}
          </button>
        )
      ))}

      <InlineEditableActions
        cancelButtonClassName="border-[rgba(27,27,24,0.1)] text-[#5F5547] hover:border-[rgba(27,27,24,0.2)] hover:text-[#1B1B18]"
        dirty={dirty}
        editing={editing}
        onCancel={() => {
          setDraft(value);
          setEditing(false);
        }}
        onSave={() => {
          void handleSave();
        }}
        saveTone="ink"
        saving={saving}
        className="pt-2"
      />
    </div>
  );
}
