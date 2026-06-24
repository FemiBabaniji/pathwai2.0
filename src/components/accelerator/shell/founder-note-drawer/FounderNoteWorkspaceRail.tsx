"use client";

import { Globe2, Link2, Mail } from "lucide-react";
import { SIDEBAR_MULTILINE_INPUT_CLASS } from "./founder-note-drawer-styles";
import { FounderNoteEditableField } from "./FounderNoteEditableField";
import { FounderPillListField } from "./FounderPillListField";
import { cleanText } from "./founder-note-drawer-utils";
import type { FounderNoteLink, FounderNoteSurfaceViewProps } from "./founder-note-view-types";

const RAIL_CARD_CLASS = "rounded-[22px] border border-[rgba(27,27,24,0.08)] bg-white px-6 py-6 shadow-[0_1px_0_rgba(27,27,24,0.02)]";
const RAIL_LABEL_CLASS = "text-[10px] font-medium uppercase tracking-[0.18em] text-[#8F8B81]";

function RailCard({
  children,
  title,
}: {
  children: React.ReactNode;
  title?: string;
}) {
  return (
    <section className={RAIL_CARD_CLASS}>
      {title ? <div className={RAIL_LABEL_CLASS}>{title}</div> : null}
      <div className={title ? "mt-5" : ""}>{children}</div>
    </section>
  );
}

function LinkIcon({ label }: { label: FounderNoteLink["label"] }) {
  if (label === "Email") return <Mail size={14} />;
  if (label === "Website") return <Globe2 size={14} />;
  return <Link2 size={14} />;
}

export function FounderNoteWorkspaceRail({
  canEdit,
  developmentField,
  facts,
  links,
  lookingForField,
  strengthsField,
}: Pick<FounderNoteSurfaceViewProps, "canEdit" | "developmentField" | "facts" | "links" | "lookingForField" | "strengthsField">) {
  const showDevelopment = Boolean(cleanText(developmentField.value));

  return (
    <aside className="grid content-start gap-6">
      <RailCard title={lookingForField.label}>
        <FounderNoteEditableField
          canEdit={canEdit}
          controller={lookingForField}
          inputClassName={`min-h-[120px] text-[14px] leading-7 ${SIDEBAR_MULTILINE_INPUT_CLASS}`}
          viewClassName="text-[14px] leading-7 whitespace-pre-wrap text-[#3F3D37]"
        />
      </RailCard>

      {facts.length > 0 ? (
        <RailCard title="Quick facts">
          <div className="grid gap-4">
            {facts.map((item) => (
              <div key={item.label} className="grid grid-cols-[92px_minmax(0,1fr)] gap-3 border-b border-[rgba(27,27,24,0.06)] pb-4 last:border-b-0 last:pb-0">
                <div className={RAIL_LABEL_CLASS}>{item.label}</div>
                <div className="text-[15px] text-[#1B1B18]">{item.value}</div>
              </div>
            ))}
          </div>
        </RailCard>
      ) : null}

      <RailCard>
        <FounderPillListField
          canEdit={canEdit}
          label={strengthsField.label}
          onSave={strengthsField.save}
          placeholder={strengthsField.placeholder}
          saving={strengthsField.saving}
          value={strengthsField.value}
        />
      </RailCard>

      {links.length > 0 ? (
        <RailCard title="Links">
          <div className="grid gap-4">
            {links.map((item) => (
              <div key={`${item.label}:${item.value}`} className="grid grid-cols-[92px_minmax(0,1fr)] gap-3 border-b border-[rgba(27,27,24,0.06)] pb-4 last:border-b-0 last:pb-0">
                <div className={`inline-flex items-center gap-2 ${RAIL_LABEL_CLASS}`}>
                  <LinkIcon label={item.label} />
                  <span>{item.label}</span>
                </div>
                {item.href ? (
                  <a
                    href={item.href}
                    className="break-all text-[15px] text-[#4638D6] underline decoration-[rgba(70,56,214,0.18)] underline-offset-2"
                  >
                    {item.value}
                  </a>
                ) : (
                  <div className="break-all text-[15px] text-[#1B1B18]">{item.value}</div>
                )}
              </div>
            ))}
          </div>
        </RailCard>
      ) : null}

      {showDevelopment ? (
        <RailCard title={developmentField.label}>
          <FounderNoteEditableField
            canEdit={canEdit}
            controller={developmentField}
            inputClassName={`min-h-[120px] text-[14px] leading-7 ${SIDEBAR_MULTILINE_INPUT_CLASS}`}
            viewClassName="text-[14px] leading-7 whitespace-pre-wrap text-[#3F3D37]"
          />
        </RailCard>
      ) : null}
    </aside>
  );
}
