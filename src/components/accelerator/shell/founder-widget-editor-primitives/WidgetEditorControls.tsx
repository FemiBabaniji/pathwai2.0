import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { InlineDots } from "@/components/accelerator/loading";

export function WidgetEditorToolbar({
  title,
  editing,
  canEdit,
  onEdit,
  onCancel,
}: {
  title: string;
  editing: boolean;
  canEdit: boolean;
  onEdit?: () => void;
  onCancel?: () => void;
}) {
  if (!canEdit && !editing) return null;

  return (
    <div className="mb-5 flex items-start justify-between gap-4">
      <div className="text-xs font-black uppercase tracking-[0.18em] text-[#52647f]">
        {editing ? `${title} editor` : title}
      </div>

      {canEdit ? (
        editing ? (
          <button
            type="button"
            className="rounded-full border border-[#d6c8b7] px-3 py-1.5 text-xs font-semibold text-[#5f5547] transition hover:border-[#6b4d3a] hover:text-[#6b4d3a]"
            onClick={onCancel}
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            className="rounded-full border border-[#d6c8b7] px-3 py-1.5 text-xs font-semibold text-[#6b4d3a] transition hover:border-[#6b4d3a] hover:text-[#2b241d]"
            onClick={onEdit}
          >
            Edit
          </button>
        )
      ) : null}
    </div>
  );
}

export function WidgetEditorField({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="grid gap-2">
      <span className="text-[11px] font-black uppercase tracking-[0.18em] text-[#6b4d3a]">
        {label}
      </span>
      {children}
      {hint ? (
        <span className="text-xs leading-5 text-[#5f5547]">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

export function WidgetEditorInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-xl border border-[#d6c8b7] bg-[#fffdf9] px-4 py-3 text-sm text-[#2b241d] outline-none transition focus:border-[#6b4d3a] focus:ring-2 focus:ring-[#6b4d3a]/10 ${props.className ?? ""}`}
    />
  );
}

export function WidgetEditorTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`min-h-[112px] w-full rounded-xl border border-[#d6c8b7] bg-[#fffdf9] px-4 py-3 text-sm leading-6 text-[#2b241d] outline-none transition focus:border-[#6b4d3a] focus:ring-2 focus:ring-[#6b4d3a]/10 ${props.className ?? ""}`}
    />
  );
}

export function WidgetEditorSelect(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full rounded-xl border border-[#d6c8b7] bg-[#fffdf9] px-4 py-3 text-sm text-[#2b241d] outline-none transition focus:border-[#6b4d3a] focus:ring-2 focus:ring-[#6b4d3a]/10 ${props.className ?? ""}`}
    />
  );
}

export function WidgetEditorMultiSelect({
  value,
  options,
  onChange,
}: {
  value: string[];
  options: readonly string[];
  onChange: (next: string[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((option) => {
        const selected = value.includes(option);
        return (
          <button
            key={option}
            type="button"
            className={`rounded-full border px-3 py-2 text-sm font-semibold transition ${
              selected
                ? "border-[#2b241d] bg-[#2b241d] text-white"
                : "border-[#d6c8b7] bg-[#fffdf9] text-[#6b4d3a] hover:border-[#6b4d3a]"
            }`}
            onClick={() => {
              onChange(selected
                ? value.filter((entry) => entry !== option)
                : [...value, option]);
            }}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

export function WidgetEditorActions({
  saving,
  onSave,
  saveLabel,
}: {
  saving: boolean;
  onSave: () => void;
  saveLabel?: string;
}) {
  return (
    <div className="mt-5 flex items-center justify-end">
      <button
        type="button"
        className="rounded-xl bg-[#2b241d] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#3a3128] disabled:cursor-wait disabled:opacity-70"
        onClick={onSave}
        disabled={saving}
      >
        {saving ? <InlineDots label="Saving" /> : saveLabel ?? "Save changes"}
      </button>
    </div>
  );
}
