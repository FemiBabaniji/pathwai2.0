"use client";

import { useRef, type ChangeEvent } from "react";
import type { BfnPortfolioViewModel } from "./bfn-view-model";
import { useFounderPortalEditing } from "./FounderPortalEditingContext";
import { prepareFounderIdentityImageDataUrl } from "@/lib/accelerator/founder-identity-image";
import {
  InlineEditableText,
} from "./FounderWidgetEditorPrimitives";
import { PortfolioInfoRow, PortfolioWidget, WidgetHeading } from "./PortfolioPrimitives";

function fromChipString(value: string) {
  return value
    .split(/\r?\n|[,;]+/g)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .join("\n");
}

export function VentureWidget({
  venture,
  headingFont,
}: {
  venture: BfnPortfolioViewModel["venture"];
  headingFont?: string;
}) {
  const founderEditing = useFounderPortalEditing();
  const profile = founderEditing.profile;
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const displayVenture = {
    name: profile?.startupName || venture.name,
    pitch: profile?.startupOneLiner || venture.pitch || "",
    industry: profile?.startupIndustries
      ? fromChipString(profile.startupIndustries).split("\n").filter(Boolean)
      : venture.industry,
    businessModel: profile?.startupBusinessModel || venture.businessModel || "",
    logoUrl: profile?.startupLogoUrl || "",
  };
  const hasContent = Boolean(
    displayVenture.pitch
    || displayVenture.businessModel
    || displayVenture.industry.length > 0,
  );
  const title = displayVenture.name === "Venture" ? "Venture" : `Venture: ${displayVenture.name}`;

  async function handleLogoFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.currentTarget.value = "";

    if (!file) return;

    try {
      founderEditing.publishStatusMessage("Preparing venture logo…");
      const startupLogoUrl = await prepareFounderIdentityImageDataUrl(file);
      await founderEditing.saveWidget({
        widgetId: "venture_summary",
        updates: {
          startupLogoUrl,
        },
        successMessage: "Venture logo updated.",
      });
    } catch (error) {
      founderEditing.publishStatusMessage(
        error instanceof Error ? error.message : "Failed to prepare venture logo.",
      );
    }
  }

  return (
    <PortfolioWidget>
      <input
        ref={logoInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={handleLogoFileChange}
      />
      <div className="flex items-start justify-between gap-3">
        <WidgetHeading title={title} headingFont={headingFont} />
        {founderEditing.canEdit ? (
          <button
            type="button"
            className="rounded-full border border-[#d6c8b7] px-3 py-1.5 text-[11px] font-semibold text-[#6b4d3a] transition hover:border-[#6b4d3a] hover:text-[#2b241d]"
            onClick={() => logoInputRef.current?.click()}
          >
            {displayVenture.logoUrl ? "Update logo" : "Add logo"}
          </button>
        ) : null}
      </div>

      {founderEditing.canEdit ? (
        <div className="mt-3">
          <InlineEditableText
            canEdit={founderEditing.canEdit}
            placeholder="Add venture name"
            saving={founderEditing.savingWidgetId === "venture_summary"}
            value={displayVenture.name === "Venture" ? "" : displayVenture.name}
            viewClassName="text-[16px] font-semibold text-[#171b22]"
            onSave={async (nextValue) => {
              await founderEditing.saveWidget({
                widgetId: "venture_summary",
                updates: {
                  startupName: nextValue,
                },
                successMessage: "Venture name updated.",
              });
            }}
          />
        </div>
      ) : null}

      <div className="mt-6 divide-y divide-[#dbe2ee]">
        {founderEditing.canEdit || hasContent ? (
          <>
            <div className="grid gap-4 py-5 md:grid-cols-[132px_1fr]">
              <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#173f8a]">
                Pitch
              </div>
              <InlineEditableText
                canEdit={founderEditing.canEdit}
                multiline
                placeholder="Add a venture summary"
                rows={4}
                saving={founderEditing.savingWidgetId === "venture_summary"}
                value={displayVenture.pitch}
                viewClassName="text-sm leading-6 text-[#354966]"
                onSave={async (nextValue) => {
                  await founderEditing.saveWidget({
                    widgetId: "venture_summary",
                    updates: {
                      startupOneLiner: nextValue,
                    },
                    successMessage: "Venture summary updated.",
                  });
                }}
              />
            </div>

            <div className="grid gap-4 py-5 md:grid-cols-[132px_1fr]">
              <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#173f8a]">
                Industry
              </div>
              <div className="grid gap-3">
                <div className="flex flex-wrap gap-2">
                  {displayVenture.industry.length > 0 ? (
                    displayVenture.industry.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-[#edf2f8] px-3 py-1.5 text-[12px] font-semibold text-[#173f8a]"
                      >
                        {item}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-[#8c95a4]">No industries added yet.</span>
                  )}
                </div>
                <InlineEditableText
                  canEdit={founderEditing.canEdit}
                  multiline
                  placeholder="Add industries, one per line"
                  rows={3}
                  saving={founderEditing.savingWidgetId === "venture_summary"}
                  value={displayVenture.industry.join("\n")}
                  viewClassName="hidden"
                  onSave={async (nextValue) => {
                    await founderEditing.saveWidget({
                      widgetId: "venture_summary",
                      updates: {
                        startupIndustries: fromChipString(nextValue),
                      },
                      successMessage: "Industries updated.",
                    });
                  }}
                />
              </div>
            </div>

            <div className="grid gap-4 py-5 md:grid-cols-[132px_1fr]">
              <div className="text-[11px] font-black uppercase tracking-[0.18em] text-[#173f8a]">
                Business model
              </div>
              <InlineEditableText
                canEdit={founderEditing.canEdit}
                multiline
                placeholder="Add the business model"
                rows={3}
                saving={founderEditing.savingWidgetId === "venture_summary"}
                value={displayVenture.businessModel}
                viewClassName="text-sm leading-6 text-[#354966]"
                onSave={async (nextValue) => {
                  await founderEditing.saveWidget({
                    widgetId: "venture_summary",
                    updates: {
                      startupBusinessModel: nextValue,
                    },
                    successMessage: "Business model updated.",
                  });
                }}
              />
            </div>
          </>
        ) : (
          <div className="rounded-[14px] border border-dashed border-[#dbe5f2] bg-[#f8fbff] px-4 py-5 text-sm leading-6 text-[#52647f]">
            Venture pitch, industries, and business model details have not been added yet.
          </div>
        )}
      </div>
    </PortfolioWidget>
  );
}
