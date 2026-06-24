"use client";

import { MapPin } from "lucide-react";
import { SINGLE_LINE_INPUT_CLASS } from "./founder-note-drawer-styles";
import { FounderNoteEditableField } from "./FounderNoteEditableField";
import type { FounderNoteSurfaceViewProps } from "./founder-note-view-types";

function initialsFromName(value: string) {
  return value
    .split(/\s+/g)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "FN";
}

export function FounderNoteHero({
  canEdit,
  cohortLabel,
  locationField,
  nameField,
  roleField,
  stageLabel,
}: Pick<FounderNoteSurfaceViewProps, "canEdit" | "cohortLabel" | "locationField" | "nameField" | "roleField" | "stageLabel">) {
  return (
    <section className="grid gap-6 border-b border-[rgba(27,27,24,0.08)] pb-10 sm:grid-cols-[112px_minmax(0,1fr)] sm:items-start">
      <div className="grid h-[104px] w-[104px] place-items-center rounded-[20px] border border-[rgba(107,79,32,0.18)] bg-[#EFE6D9] text-[44px] font-medium tracking-[-0.04em] text-[#6B4F20]">
        {initialsFromName(nameField.value)}
      </div>
      <div className="min-w-0">
        <FounderNoteEditableField
          canEdit={canEdit}
          controller={nameField}
          inputClassName={`text-[34px] font-medium tracking-[-0.04em] ${SINGLE_LINE_INPUT_CLASS}`}
          viewClassName="text-[34px] font-medium tracking-[-0.04em] text-[#1B1B18]"
        />
        <div className="mt-2">
          <FounderNoteEditableField
            canEdit={canEdit}
            controller={roleField}
            inputClassName={`text-[18px] tracking-[-0.015em] ${SINGLE_LINE_INPUT_CLASS}`}
            viewClassName="text-[18px] tracking-[-0.015em] text-[#3F3D37]"
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-[#8F8B81]">
          {stageLabel ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(31,122,77,0.18)] bg-[var(--color-bfn-ok-soft)] px-3 py-1 text-[11px] font-medium text-[var(--color-bfn-ok)]">
              <span className="inline-block h-[5px] w-[5px] rounded-full bg-[var(--color-bfn-ok)]" />
              {stageLabel}
            </span>
          ) : null}
          <span className="inline-flex items-start gap-1.5">
            <MapPin size={14} className="mt-[2px]" />
            <FounderNoteEditableField
              canEdit={canEdit}
              controller={locationField}
              inputClassName={`text-[13px] ${SINGLE_LINE_INPUT_CLASS}`}
              viewClassName="text-[13px] text-[#8F8B81]"
            />
          </span>
          {cohortLabel ? <span>{cohortLabel}</span> : null}
        </div>
      </div>
    </section>
  );
}
