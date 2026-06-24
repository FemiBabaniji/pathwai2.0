"use client";

import { ChevronDown, Minus, Plus } from "lucide-react";
import type { ReactNode } from "react";

export function SettingsSegmentedControl({
  onChange,
  options,
  value,
}: {
  onChange: (value: string) => void;
  options: readonly { label: string; value: string }[];
  value: string;
}) {
  return (
    <div className="inline-flex rounded-md p-0.5" style={{ background: "var(--color-bfn-surface-alt)" }}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <button key={option.value} type="button" onClick={() => onChange(option.value)} className="rounded-[4px] px-2.5 py-1 text-[12.5px] transition" style={{ background: active ? "var(--color-bfn-surface)" : "transparent", boxShadow: active ? "0 0 0 0.5px var(--color-bfn-line-2), 0 1px 2px rgba(27,27,24,0.04)" : "none", color: active ? "var(--color-bfn-ink)" : "var(--color-bfn-ink-2)", fontWeight: active ? 500 : 450 }}>
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function SettingsToggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button type="button" aria-pressed={checked} onClick={() => onChange(!checked)} className="relative h-4 w-7 rounded-full transition" style={{ background: checked ? "var(--color-bfn-ink)" : "#DBD9D2" }}>
      <span className="absolute top-[2px] h-3 w-3 rounded-full bg-white transition" style={{ boxShadow: "0 1px 2px rgba(0,0,0,0.18)", left: checked ? 14 : 2 }} />
    </button>
  );
}

export function SettingsSelect({
  children,
  disabled = false,
  onChange,
  value,
}: {
  children: ReactNode;
  disabled?: boolean;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <div className="relative min-w-[180px]">
      <select disabled={disabled} value={value} onChange={(event) => onChange(event.target.value)} className="h-7 w-full appearance-none rounded-md border bg-white pl-2.5 pr-8 text-[13px] outline-none" style={{ borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink)", opacity: disabled ? 0.6 : 1 }}>
        {children}
      </select>
      <ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" style={{ color: "var(--color-bfn-ink-3)" }} />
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
  return <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="h-7 rounded-md border bg-white px-2.5 text-[13px] outline-none" style={{ borderColor: "var(--color-bfn-line-2)", color: "var(--color-bfn-ink)" }} />;
}

export function SettingsSlider({
  max,
  min,
  onChange,
  value,
}: {
  max: number;
  min: number;
  onChange: (value: number) => void;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3">
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} className="h-[18px] w-[140px]" style={{ accentColor: "var(--color-bfn-ink)" }} />
      <span className="min-w-[36px] text-right text-[12.5px]" style={{ color: "var(--color-bfn-ink-2)", fontVariantNumeric: "tabular-nums" }}>{value}</span>
    </div>
  );
}

export function SettingsStepper({
  max,
  min,
  onChange,
  value,
}: {
  max: number;
  min: number;
  onChange: (value: number) => void;
  value: number;
}) {
  const nextDown = Math.max(min, value - 1);
  const nextUp = Math.min(max, value + 1);

  return (
    <div className="inline-flex h-[26px] items-center overflow-hidden rounded-md border" style={{ borderColor: "var(--color-bfn-line-2)", background: "var(--color-bfn-surface)" }}>
      <button type="button" onClick={() => onChange(nextDown)} className="grid h-full w-6 place-items-center" style={{ color: "var(--color-bfn-ink-3)" }}>
        <Minus size={14} />
      </button>
      <span className="grid h-full min-w-[30px] place-items-center border-x px-2 text-[13px]" style={{ borderColor: "var(--color-bfn-line)", color: "var(--color-bfn-ink)", fontVariantNumeric: "tabular-nums" }}>{value}</span>
      <button type="button" onClick={() => onChange(nextUp)} className="grid h-full w-6 place-items-center" style={{ color: "var(--color-bfn-ink-3)" }}>
        <Plus size={14} />
      </button>
    </div>
  );
}
