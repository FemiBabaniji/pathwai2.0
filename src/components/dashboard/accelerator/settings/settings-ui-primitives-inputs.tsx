"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function SettingsMetaLabel({ children }: { children: ReactNode }) {
  return (
    <div
      className="text-[11px] uppercase tracking-[0.16em]"
      style={{ color: "var(--color-gravel)" }}
    >
      {children}
    </div>
  );
}

export function SettingsTextInput({
  onChange,
  placeholder,
  type = "text",
  value,
}: {
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
  value: string;
}) {
  return (
    <input
      type={type}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      className="min-h-[44px] w-full rounded-[14px] border bg-white px-3.5 py-2.5 text-[13px] leading-5 outline-none transition focus:border-[var(--color-obsidian)] focus:bg-white"
      style={{
        borderColor: "var(--color-chalk)",
        color: "var(--color-ink)",
        boxShadow: "0 1px 0 rgba(255,255,255,0.7)",
      }}
    />
  );
}

export function SettingsSelectInput({
  children,
  onChange,
  value,
}: {
  children: ReactNode;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[44px] w-full appearance-none rounded-[14px] border bg-white pl-3.5 pr-10 text-[13px] leading-5 outline-none transition focus:border-[var(--color-obsidian)] focus:bg-white"
        style={{
          borderColor: "var(--color-chalk)",
          color: "var(--color-ink)",
          boxShadow: "0 1px 0 rgba(255,255,255,0.7)",
        }}
      >
        {children}
      </select>
      <ChevronDown
        size={16}
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2"
        style={{ color: "var(--color-gravel)" }}
      />
    </div>
  );
}

export function SettingsToggleControl({
  checked,
  onToggle,
}: {
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      onClick={onToggle}
      className="relative h-6 w-10 shrink-0 rounded-full border transition"
      style={{
        background: checked ? "var(--color-obsidian)" : "#ffffff",
        borderColor: checked ? "var(--color-obsidian)" : "var(--color-chalk)",
      }}
    >
      <span
        className="absolute top-[2px] h-5 w-5 rounded-full transition"
        style={{
          left: checked ? 18 : 2,
          background: checked ? "#FFFFFF" : "var(--color-eggshell)",
          boxShadow: "0 4px 12px rgba(17,18,21,0.12)",
        }}
      />
    </button>
  );
}

export function SettingsToggleField({
  checked,
  falseLabel = "Off",
  onToggle,
  trueLabel = "On",
}: {
  checked: boolean;
  falseLabel?: string;
  onToggle: () => void;
  trueLabel?: string;
}) {
  return (
    <div
      className="inline-flex min-h-[40px] items-center justify-between gap-3 rounded-full border bg-[var(--color-eggshell)] p-1 pl-3.5"
      style={{
        borderColor: "var(--color-chalk)",
        boxShadow: "0 1px 0 rgba(255,255,255,0.7)",
      }}
    >
      <span className="text-[12px] font-medium text-[var(--color-ink)]">
        {checked ? trueLabel : falseLabel}
      </span>
      <SettingsToggleControl checked={checked} onToggle={onToggle} />
    </div>
  );
}
