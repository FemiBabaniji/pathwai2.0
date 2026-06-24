"use client";

import { CalendarDays, Globe2, Linkedin, Link2, Mail, Phone } from "lucide-react";
import type { PortalControllerContext } from "@/lib/controller/types";
import type { BfnContactItem } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import {
  InlineEditableText,
} from "./FounderWidgetEditorPrimitives";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";

function contactIcon(kind: BfnContactItem["kind"]) {
  if (kind === "email") return <Mail size={26} />;
  if (kind === "phone") return <Phone size={26} />;
  if (kind === "linkedin") return <Linkedin size={26} />;
  if (kind === "schedule") return <CalendarDays size={26} />;
  if (kind === "website") return <Globe2 size={26} />;
  return <Link2 size={26} />;
}

type ContactCardItem = {
  draftKey: "founderEmail" | "founderPhone" | "founderLink" | "startupWebsite" | "scheduleUrl";
  href?: string | null;
  kind: BfnContactItem["kind"];
  label: string;
  placeholder: string;
  value: string;
};

function normalizeExternalHref(value: string, fallbackHref?: string | null) {
  const trimmed = value.trim();
  if (trimmed.length === 0) return fallbackHref ?? null;
  if (/^[a-z][a-z\d+.-]*:/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

export function buildContactCardHref(item: ContactCardItem) {
  if (!item.value.trim()) {
    return null;
  }

  if (item.kind === "email") return `mailto:${item.value}`;
  if (item.kind === "phone") return `tel:${item.value}`;
  if (item.kind === "schedule" || item.kind === "website" || item.kind === "linkedin" || item.kind === "link") {
    return normalizeExternalHref(item.value, item.href);
  }

  return item.href ?? item.value;
}

export function ContactWidget({
  items,
  controllerContext,
}: {
  items: BfnContactItem[];
  controllerContext?: PortalControllerContext | null;
}) {
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const founderEditing = useFounderPortalEditing();
  const profile = founderEditing.profile;
  const contactCards: ContactCardItem[] = [
    {
      kind: "email" as const,
      label: "Email",
      value: profile?.founderEmail ?? items.find((item) => item.kind === "email")?.value ?? "",
      draftKey: "founderEmail" as const,
      placeholder: "Add email",
    },
    {
      kind: "phone" as const,
      label: "Phone",
      value: profile?.founderPhone ?? items.find((item) => item.kind === "phone")?.value ?? "",
      draftKey: "founderPhone" as const,
      placeholder: "Add phone",
    },
    {
      kind: "linkedin" as const,
      label: "LinkedIn or primary profile",
      value: profile?.founderLink ?? items.find((item) => item.kind === "linkedin" || item.kind === "link")?.value ?? "",
      href: items.find((item) => item.kind === "linkedin" || item.kind === "link")?.href ?? null,
      draftKey: "founderLink" as const,
      placeholder: "Add profile link",
    },
    {
      kind: "website" as const,
      label: "Website",
      value: profile?.startupWebsite ?? items.find((item) => item.kind === "website")?.value ?? "",
      href: items.find((item) => item.kind === "website")?.href ?? null,
      draftKey: "startupWebsite" as const,
      placeholder: "Add website",
    },
    {
      kind: "schedule" as const,
      label: "Schedule URL",
      value: profile?.scheduleUrl ?? items.find((item) => item.kind === "schedule")?.value ?? "",
      href: items.find((item) => item.kind === "schedule")?.href ?? null,
      draftKey: "scheduleUrl" as const,
      placeholder: "Add booking link",
    },
  ].filter((item) => founderEditing.canEdit || item.value.trim().length > 0);

  if (contactCards.length === 0 && !founderEditing.canEdit) return null;
  const gridClass = contactCards.length >= 4
    ? "md:grid-cols-2 xl:grid-cols-4"
    : contactCards.length === 3
      ? "md:grid-cols-2 xl:grid-cols-3"
      : contactCards.length === 2
        ? "md:grid-cols-2 xl:grid-cols-2"
        : "md:grid-cols-1 xl:grid-cols-1";

  return (
    <section className="overflow-hidden rounded-[18px] border border-[#dbe2ee] bg-white shadow-[0_10px_26px_rgba(7,27,73,0.038)]">
      <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
        <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#52647f]">
          Contact details
        </div>
        {founderEditing.canEdit ? (
          <div className="text-[11px] text-[#5e6571]">
            Click any field to edit
          </div>
        ) : null}
      </div>

      <div className={`grid grid-cols-1 divide-y divide-[#dbe2ee] md:divide-x md:divide-y-0 ${gridClass}`}>
        {contactCards.map((item) => {
          const href = buildContactCardHref(item);
          const opensExternal = item.kind === "schedule" || item.kind === "website" || item.kind === "linkedin";

          return (
            <div key={item.label} className="flex items-start gap-4 px-5 py-4 sm:px-6">
              <div className="pt-0.5 text-[#071b49]">{contactIcon(item.kind)}</div>

              <div className="min-w-0 flex-1">
                <div className="text-xs font-black uppercase tracking-[0.2em] text-[#173f8a]">
                  {item.label}
                </div>
                <div className="mt-1">
                  <InlineEditableText
                    canEdit={founderEditing.canEdit}
                    placeholder={item.placeholder}
                    saving={founderEditing.savingWidgetId === "contact"}
                    value={item.value}
                    viewClassName="truncate text-sm font-medium text-[#354966]"
                    onSave={async (nextValue) => {
                      await founderEditing.saveWidget({
                        widgetId: "contact",
                        updates: {
                          [item.draftKey]: nextValue,
                        },
                        successMessage: `${item.label} updated.`,
                      });
                    }}
                  />
                </div>
                {!founderEditing.canEdit && href ? (
                  <button
                    type="button"
                    className="mt-2 text-[12px] font-medium text-[#173f8a] transition hover:text-[#0f2a59]"
                    onClick={() => {
                      if (opensExternal) {
                        window.open(href, "_blank", "noopener,noreferrer");
                      } else {
                        window.location.href = href;
                      }

                      void dispatchInteraction({
                        interaction: item.kind === "schedule" ? "schedule_clicked" : "contact_link_clicked",
                        payload: {
                          label: item.label,
                          kind: item.kind,
                          href,
                        },
                      });
                    }}
                  >
                    Open
                  </button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
