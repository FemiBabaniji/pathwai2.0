"use client";

import { SIDEBAR_MULTILINE_INPUT_CLASS } from "./founder-note-drawer-styles";
import { FounderNoteEditableField } from "./FounderNoteEditableField";
import type { FounderNoteSurfaceViewProps } from "./founder-note-view-types";

function SidebarRailSection({
  children,
  title,
}: {
  children: React.ReactNode;
  title: string;
}) {
  return (
    <section className="grid gap-3 border-t border-[rgba(27,27,24,0.08)] pt-5">
      <div className="text-[10px] font-medium uppercase tracking-[0.16em] text-[#8F8B81]">
        {title}
      </div>
      {children}
    </section>
  );
}

export function FounderNoteSidebarRail({
  canEdit,
  developmentField,
  lookingForField,
}: Pick<FounderNoteSurfaceViewProps, "canEdit" | "developmentField" | "lookingForField">) {
  return (
    <aside className="grid content-start gap-6">
      <SidebarRailSection title={lookingForField.label}>
        <FounderNoteEditableField
          canEdit={canEdit}
          controller={lookingForField}
          inputClassName={`text-[14px] leading-6 ${SIDEBAR_MULTILINE_INPUT_CLASS}`}
          viewClassName="text-[14px] leading-6 whitespace-pre-wrap text-[#4F4C45]"
        />
      </SidebarRailSection>

      <SidebarRailSection title={developmentField.label}>
        <FounderNoteEditableField
          canEdit={canEdit}
          controller={developmentField}
          inputClassName={`text-[14px] leading-6 ${SIDEBAR_MULTILINE_INPUT_CLASS}`}
          viewClassName="text-[14px] leading-6 whitespace-pre-wrap text-[#4F4C45]"
        />
      </SidebarRailSection>
    </aside>
  );
}
