"use client";

import { useRef } from "react";
import { MULTILINE_INPUT_CLASS } from "./founder-note-drawer-styles";
import {
  FounderNoteEditableField,
  triggerInlineEditable,
} from "./FounderNoteEditableField";
import type { FounderNoteSurfaceViewProps } from "./founder-note-view-types";

export function FounderNoteAboutSection({
  aboutField,
  canEdit,
}: Pick<FounderNoteSurfaceViewProps, "aboutField" | "canEdit">) {
  const fieldRef = useRef<HTMLDivElement | null>(null);

  return (
    <section className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[24px] font-medium tracking-[-0.02em] text-[#1B1B18]">
          {aboutField.label}
        </h2>
        {canEdit ? (
          <button
            type="button"
            onClick={() => triggerInlineEditable(fieldRef.current)}
            className="text-[13px] text-[#8F8B81] transition hover:text-[#1B1B18]"
          >
            Edit
          </button>
        ) : null}
      </div>
      <div ref={fieldRef}>
        <FounderNoteEditableField
          canEdit={canEdit}
          controller={aboutField}
          inputClassName={`text-[18px] leading-[1.9] tracking-[-0.012em] ${MULTILINE_INPUT_CLASS}`}
          viewClassName="text-[18px] leading-[1.9] tracking-[-0.012em] whitespace-pre-wrap text-[#1B1B18]"
        />
      </div>
    </section>
  );
}
