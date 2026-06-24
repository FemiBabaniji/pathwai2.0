"use client";

import { useEffect, useState } from "react";
import { Plus, Users, X } from "lucide-react";
import {
  defaultFounderOpenToDescription,
  FOUNDER_OPEN_TO_OPTIONS,
} from "@/lib/accelerator/open-to";
import type { BfnOpenToItem } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import {
  InlineEditableActions,
  useUnsavedNavigationGuard,
} from "./founder-widget-editor-primitives/InlineEditableShared";
import { PortfolioWidget, WidgetHeading } from "./PortfolioPrimitives";

function parseSelections(value: string) {
  return value
    .split(/\r?\n|[,;]+/g)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function normalizeSelections(values: string[]) {
  return values
    .map((value) => value.trim())
    .filter(Boolean);
}

function serializeSelections(values: string[]) {
  return normalizeSelections(values).join("\n");
}

export function OpenToWidget({
  items,
  headingFont,
}: {
  items: BfnOpenToItem[];
  headingFont?: string;
}) {
  const founderEditing = useFounderPortalEditing();
  const profile = founderEditing.profile;
  const selected = parseSelections(profile?.openToSelections ?? items.map((item) => item.title).join("\n"));
  const selectedValue = serializeSelections(selected);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<string[]>(selected);
  const draftValue = serializeSelections(draft);
  const previewSelections = editing ? normalizeSelections(draft) : selected;
  const displayItems = previewSelections.length > 0
    ? previewSelections.map((selection) => ({
        title: selection,
        body: defaultFounderOpenToDescription(selection),
      }))
    : selected.length > 0
    ? selected.map((selection) => ({
        title: selection,
        body: defaultFounderOpenToDescription(selection),
      }))
    : items;
  const availableSuggestions = FOUNDER_OPEN_TO_OPTIONS.filter((option) => !normalizeSelections(draft).includes(option));
  const dirty = draftValue !== selectedValue;

  useUnsavedNavigationGuard(editing && dirty);

  useEffect(() => {
    if (!editing) {
      const syncTimer = window.setTimeout(() => {
        setDraft(selected);
      }, 0);
      return () => window.clearTimeout(syncTimer);
    }

    return undefined;
  }, [editing, selectedValue]);

  if (displayItems.length === 0 && !founderEditing.canEdit) return null;

  function openEditor() {
    setDraft(selected.length > 0 ? selected : [""]);
    setEditing(true);
  }

  function addDraftRow(nextValue = "") {
    setDraft((current) => [...current, nextValue]);
    setEditing(true);
  }

  function updateDraftItem(index: number, nextValue: string) {
    setDraft((current) => current.map((item, itemIndex) => (
      itemIndex === index ? nextValue : item
    )));
  }

  function removeDraftItem(index: number) {
    setDraft((current) => current.filter((_, itemIndex) => itemIndex !== index));
  }

  async function handleSave() {
    await founderEditing.saveWidget({
      widgetId: "open_to",
      updates: {
        openToSelections: draftValue,
      },
      successMessage: "Open To selections updated.",
    });
    setEditing(false);
  }

  return (
    <PortfolioWidget>
      <div className="flex items-start justify-between gap-3">
        <WidgetHeading icon={<Users size={20} />} title="Open To" headingFont={headingFont} />
        {founderEditing.canEdit ? (
          <button
            type="button"
            onClick={() => addDraftRow()}
            className="inline-flex shrink-0 items-center gap-1.5 pt-2 text-[13px] font-medium text-[#5e6571] transition hover:text-[#171b22]"
          >
            <Plus size={14} />
            {displayItems.length > 0 ? "Add another ask" : "Add what you're seeking"}
          </button>
        ) : null}
      </div>

      {founderEditing.canEdit ? (
        <div className="mt-3">
          {editing ? (
            <div className="rounded-[24px] border border-[#dbe2ee] bg-white/88 p-4">
              <p className="text-sm leading-6 text-[#52647f]">
                Add one specific introduction, collaborator, or support ask per row.
              </p>

              <div className="mt-3 grid gap-3">
                {draft.length > 0 ? draft.map((value, index) => (
                  <div
                    key={`draft-open-to-${index}`}
                    className="grid gap-2 rounded-[18px] border border-[#dbe2ee] bg-[#f8fbff] p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
                  >
                    <input
                      value={value}
                      aria-label={`Open To ask ${index + 1}`}
                      placeholder="What are you seeking?"
                      className="w-full rounded-[14px] border border-[#d6dfef] bg-white px-3 py-2.5 text-sm text-[#171b22] outline-none transition focus:border-[#173f8a] focus:ring-2 focus:ring-[#173f8a]/10"
                      onChange={(event) => updateDraftItem(index, event.target.value)}
                      autoFocus={index === draft.length - 1}
                    />
                    <button
                      type="button"
                      onClick={() => removeDraftItem(index)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#7b8596] transition hover:bg-[#eef4fc] hover:text-[#173f8a]"
                      aria-label={`Remove open to ask ${index + 1}`}
                    >
                      <X size={15} />
                    </button>
                  </div>
                )) : (
                  <div className="rounded-[18px] border border-dashed border-[#d6dfef] px-4 py-3 text-sm text-[#7b8596]">
                    No asks added yet.
                  </div>
                )}
              </div>

              {availableSuggestions.length > 0 ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {availableSuggestions.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => addDraftRow(option)}
                      className="rounded-full bg-[#edf2f8] px-3 py-1.5 text-[12px] font-semibold text-[#173f8a] transition hover:bg-[#e0ebfb]"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              ) : null}

              <InlineEditableActions
                dirty={dirty}
                editing={editing}
                onCancel={() => {
                  setDraft(selected);
                  setEditing(false);
                }}
                onSave={() => {
                  void handleSave();
                }}
                saving={founderEditing.savingWidgetId === "open_to"}
              />
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="mt-4 grid grid-cols-1 divide-y divide-[#dbe2ee] md:grid-cols-2 md:divide-x md:divide-y-0 xl:grid-cols-4">
        {displayItems.length > 0 ? displayItems.map((item) => {
          const content = (
            <>
              <div className="mb-3 grid h-11 w-11 place-items-center rounded-full bg-[#f0f4fa] text-[#071b49]">
                <Users size={18} />
              </div>

              <h3 className="text-[15px] font-black text-[#071b49]">
                {item.title}
              </h3>

              <p className="mt-2 max-w-[240px] text-sm leading-6 text-[#354966]">
                {item.body}
              </p>
            </>
          );

          if (founderEditing.canEdit && !editing) {
            return (
              <button
                key={item.title}
                type="button"
                onClick={openEditor}
                className="px-4 py-3 text-left transition hover:bg-[#eef4fc] sm:px-5"
              >
                {content}
              </button>
            );
          }

          return (
            <article key={item.title} className="px-4 py-3 sm:px-5">
              {content}
            </article>
          );
        }) : (
          founderEditing.canEdit && !editing ? (
            <button
              type="button"
              onClick={() => addDraftRow()}
              className="px-4 py-4 text-left text-sm text-[#5e6571] transition hover:bg-[#eef4fc] sm:px-5"
            >
              Add the kinds of introductions and support you want this profile to signal.
            </button>
          ) : (
            <div className="px-4 py-4 text-sm text-[#5e6571] sm:px-5">
              Add the kinds of introductions and support you want this profile to signal.
            </div>
          )
        )}
      </div>
    </PortfolioWidget>
  );
}
