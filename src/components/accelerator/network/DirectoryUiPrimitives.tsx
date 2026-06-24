"use client";

import type { ReactNode } from "react";
import type { AcceleratorNetworkDirectoryProfile } from "@/lib/accelerator/network-directory/types";

export function clampStyle(lines: number) {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical" as const,
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
}

export function FlatWidget({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[28px] p-5 sm:p-6 ${className}`.trim()}
      style={{ background: "var(--color-powder)" }}
    >
      {children}
    </div>
  );
}

export function FilterChip({
  children,
  onClear,
}: {
  children: ReactNode;
  onClear?: () => void;
}) {
  return (
    <span
      className="inline-flex min-h-[34px] items-center gap-2 rounded-full px-3 text-[12px] font-medium"
      style={{
        background: "var(--color-powder)",
        color: "var(--color-ink)",
      }}
    >
      {children}
      {onClear ? (
        <button
          type="button"
          onClick={onClear}
          className="text-[var(--color-gravel)] transition hover:text-[var(--color-obsidian)]"
          aria-label="Clear filter"
        >
          ×
        </button>
      ) : null}
    </span>
  );
}

export function RailInput({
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
      className="w-full rounded-[16px] border bg-white px-4 py-3 text-[13px] outline-none transition"
      style={{
        borderColor: "var(--color-chalk)",
        color: "var(--color-ink)",
      }}
    />
  );
}

export function RailTextarea({
  onChange,
  placeholder,
  rows = 5,
  value,
}: {
  onChange: (value: string) => void;
  placeholder: string;
  rows?: number;
  value: string;
}) {
  return (
    <textarea
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      rows={rows}
      className="w-full rounded-[16px] border bg-white px-4 py-3 text-[13px] outline-none transition"
      style={{
        borderColor: "var(--color-chalk)",
        color: "var(--color-ink)",
        resize: "vertical",
      }}
    />
  );
}

export function AvatarSquare({
  profile,
  size = 48,
}: {
  profile: AcceleratorNetworkDirectoryProfile;
  size?: number;
}) {
  const initials = profile.founderName
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "BF";

  return (
    <div
      className="shrink-0 overflow-hidden rounded-[16px]"
      style={{
        height: size,
        width: size,
        background: "#dfe4f5",
        color: "var(--color-obsidian)",
      }}
    >
      {profile.imageUrl ? (
        <img
          src={profile.imageUrl}
          alt={profile.founderName}
          style={{
            height: "100%",
            width: "100%",
            objectFit: "cover",
          }}
        />
      ) : (
        <div
          className="grid h-full w-full place-items-center text-[14px] font-medium"
          style={{ letterSpacing: "-0.04em" }}
        >
          {initials}
        </div>
      )}
    </div>
  );
}
