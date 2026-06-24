"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import type { ContactRenderEntry } from "@/lib/accelerator/portfolio";
import type {
  FounderEditableWidgetId,
  FounderProfileDraft,
} from "@/lib/accelerator/founder-profile-draft";

type EditableLinkField = {
  draftKey: keyof FounderProfileDraft;
  kind: "email" | "phone" | "schedule" | "social" | "url";
  label: string;
  value: string | null;
  widgetId: FounderEditableWidgetId;
};

function ensureHref(kind: EditableLinkField["kind"], value: string) {
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (kind === "email") return trimmed.startsWith("mailto:") ? trimmed : `mailto:${trimmed}`;
  if (kind === "phone") return trimmed.startsWith("tel:") ? trimmed : `tel:${trimmed.replace(/\s+/g, "")}`;
  if (/^[a-z]+:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

function normalizeSaveValue(kind: EditableLinkField["kind"], value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (kind === "email" || kind === "phone") return trimmed;
  if (/^[a-z]+:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed.replace(/^\/+/, "")}`;
}

function buildContactLookup(items: ContactRenderEntry["defaultState"]["items"]) {
  return items.reduce<Record<string, { href: string | null; value: string }>>((accumulator, item) => {
    if (!accumulator[item.kind]) {
      accumulator[item.kind] = {
        href: item.href ?? null,
        value: item.value,
      };
    }
    return accumulator;
  }, {});
}

export function FounderProfileQuickLinks({
  canEdit,
  contactItems,
  founderEmail,
  founderLink,
  founderPhone,
  savingWidgetId,
  scheduleUrl,
  startupInstagram,
  startupLinkedin,
  startupTwitter,
  startupWebsite,
  onSaveField,
}: {
  canEdit: boolean;
  contactItems: ContactRenderEntry["defaultState"]["items"];
  founderEmail: string | null;
  founderLink: string | null;
  founderPhone: string | null;
  savingWidgetId: FounderEditableWidgetId | null;
  scheduleUrl: string | null;
  startupInstagram: string | null;
  startupLinkedin: string | null;
  startupTwitter: string | null;
  startupWebsite: string | null;
  onSaveField: (args: {
    successMessage: string;
    updates: Partial<FounderProfileDraft>;
    widgetId: FounderEditableWidgetId;
  }) => Promise<void>;
}) {
  const [pendingField, setPendingField] = useState<keyof FounderProfileDraft | null>(null);
  const contactLookup = useMemo(() => buildContactLookup(contactItems), [contactItems]);

  const fields = useMemo<EditableLinkField[]>(() => [
    {
      draftKey: "startupLinkedin",
      kind: "social",
      label: "LinkedIn",
      value: startupLinkedin || contactLookup.linkedin?.href || contactLookup.linkedin?.value || null,
      widgetId: "founder_identity",
    },
    {
      draftKey: "startupInstagram",
      kind: "social",
      label: "Instagram",
      value: startupInstagram,
      widgetId: "founder_identity",
    },
    {
      draftKey: "startupTwitter",
      kind: "social",
      label: "X",
      value: startupTwitter,
      widgetId: "founder_identity",
    },
    {
      draftKey: "startupWebsite",
      kind: "url",
      label: "Website",
      value: startupWebsite || contactLookup.website?.href || contactLookup.website?.value || null,
      widgetId: "contact",
    },
    {
      draftKey: "founderEmail",
      kind: "email",
      label: "Email",
      value: founderEmail || contactLookup.email?.value || null,
      widgetId: "contact",
    },
    {
      draftKey: "founderPhone",
      kind: "phone",
      label: "Phone",
      value: founderPhone || contactLookup.phone?.value || null,
      widgetId: "contact",
    },
    {
      draftKey: "scheduleUrl",
      kind: "schedule",
      label: "Calendar",
      value: scheduleUrl || contactLookup.schedule?.href || contactLookup.schedule?.value || null,
      widgetId: "contact",
    },
    {
      draftKey: "founderLink",
      kind: "url",
      label: "Link",
      value: founderLink,
      widgetId: "founder_identity",
    },
  ], [
    contactLookup.email?.value,
    contactLookup.linkedin?.href,
    contactLookup.linkedin?.value,
    contactLookup.phone?.value,
    contactLookup.schedule?.href,
    contactLookup.schedule?.value,
    contactLookup.website?.href,
    contactLookup.website?.value,
    founderEmail,
    founderLink,
    founderPhone,
    scheduleUrl,
    startupInstagram,
    startupLinkedin,
    startupTwitter,
    startupWebsite,
  ]);

  const visibleFields = fields.filter((field) => Boolean(field.value?.trim()));
  const addableFields = canEdit
    ? fields.filter((field) => !field.value?.trim()).slice(0, 4)
    : [];

  async function handleAddField(field: EditableLinkField) {
    const response = window.prompt(`Add ${field.label.toLowerCase()}`, "");
    if (!response?.trim()) return;
    const nextValue = normalizeSaveValue(field.kind, response);
    if (!nextValue) return;

    setPendingField(field.draftKey);
    try {
      await onSaveField({
        widgetId: field.widgetId,
        updates: {
          [field.draftKey]: nextValue,
        } as Partial<FounderProfileDraft>,
        successMessage: `${field.label} updated.`,
      });
    } finally {
      setPendingField(null);
    }
  }

  if (visibleFields.length === 0 && addableFields.length === 0) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {visibleFields.map((field) => {
        const href = ensureHref(field.kind, field.value ?? "");

        return href ? (
          <a
            key={field.draftKey}
            href={href}
            target={href.startsWith("http") ? "_blank" : undefined}
            rel={href.startsWith("http") ? "noreferrer" : undefined}
            className="inline-flex min-h-[26px] items-center rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 text-[11.5px] font-medium tracking-[-0.01em] text-[#46443E] transition hover:border-[rgba(27,27,24,0.14)] hover:text-[#1B1B18]"
            title={field.value ?? field.label}
          >
            {field.label}
          </a>
        ) : (
          <span
            key={field.draftKey}
            className="inline-flex min-h-[26px] items-center rounded-full border border-[rgba(27,27,24,0.08)] bg-white px-2.5 text-[11.5px] font-medium tracking-[-0.01em] text-[#46443E]"
            title={field.value ?? field.label}
          >
            {field.label}
          </span>
        );
      })}

      {addableFields.map((field) => (
        <button
          key={field.draftKey}
          type="button"
          disabled={pendingField === field.draftKey || savingWidgetId === field.widgetId}
          onClick={() => {
            void handleAddField(field);
          }}
          className="inline-flex min-h-[26px] items-center gap-1 rounded-full border border-dashed border-[rgba(27,27,24,0.12)] bg-transparent px-2.5 text-[11.5px] font-medium tracking-[-0.01em] text-[#87857C] transition hover:border-[rgba(27,27,24,0.2)] hover:text-[#46443E] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Plus size={11} />
          {field.label}
        </button>
      ))}
    </div>
  );
}
