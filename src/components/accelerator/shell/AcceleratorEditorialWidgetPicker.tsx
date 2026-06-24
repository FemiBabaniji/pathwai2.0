"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  WIDGET_CATEGORIES,
  WIDGET_METADATA,
  type BfnComposerWidgetId,
  type WidgetCategory,
} from "./bfn-widget-metadata";

type Props = {
  availableWidgetIds: readonly BfnComposerWidgetId[];
  isOpen: boolean;
  onClose: () => void;
  onSelectWidget: (widgetId: BfnComposerWidgetId, column?: "left" | "right") => void;
  defaultColumn?: "left" | "right";
};

const CATEGORY_ORDER: WidgetCategory[] = ["content", "business", "utility"];
const CATEGORY_HINTS: Record<WidgetCategory, string> = {
  content: "Story and founder context",
  business: "Traction, goals, and proof",
  utility: "Support blocks and contact paths",
};

export function AcceleratorEditorialWidgetPicker({
  availableWidgetIds,
  isOpen,
  onClose,
  onSelectWidget,
  defaultColumn,
}: Props) {
  const [selectedWidget, setSelectedWidget] = useState<BfnComposerWidgetId | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  const availableWidgets = useMemo(
    () => WIDGET_METADATA.filter((widget) => availableWidgetIds.includes(widget.id)),
    [availableWidgetIds],
  );

  const closePicker = () => {
    setSelectedWidget(null);
    onClose();
  };

  const handleSelectColumn = (column: "left" | "right") => {
    if (!selectedWidget) return;
    onSelectWidget(selectedWidget, column);
    closePicker();
  };

  const handleWidgetClick = (widgetId: BfnComposerWidgetId) => {
    if (defaultColumn) {
      onSelectWidget(widgetId, defaultColumn);
      onClose();
      return;
    }

    setSelectedWidget(widgetId);
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleClickOutside = (event: MouseEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) {
        closePicker();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePicker();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  if (selectedWidget) {
    const widget = WIDGET_METADATA.find((item) => item.id === selectedWidget);

    return (
      <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 px-3 pb-3 pt-10 backdrop-blur-sm sm:items-center sm:px-6 sm:pb-6">
        <div
          ref={ref}
          className="w-full max-w-[460px] overflow-hidden rounded-[28px] border border-[#E7DED3] bg-[#FFFDF9] shadow-2xl sm:w-auto sm:min-w-[380px] sm:rounded-[24px]"
        >
          <div className="pt-2 sm:hidden">
            <div className="mx-auto h-1.5 w-12 rounded-full bg-[#DED3C5]" />
          </div>
          <div className="border-b border-[#EEE5D9] bg-[#FFFDF9]/95 px-4 pb-4 pt-3 backdrop-blur">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-[0.18em] text-[#8E867B]">
                  Place widget
                </div>
                <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.03em] text-[#181714]">
                  Where should {widget?.name} live?
                </h3>
                <p className="mt-1 text-sm leading-6 text-[#6E665C]">
                  Pick the desktop column. The mobile stack will reorder itself automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedWidget(null)}
                className="inline-flex h-10 shrink-0 items-center rounded-full bg-[#F8F5EF] px-3 text-xs font-medium text-[#5F5A52] transition hover:bg-[#EFE7DC] hover:text-[#181714]"
              >
                Back
              </button>
            </div>
          </div>
          <div className="grid gap-2 p-3">
            <button
              onClick={() => handleSelectColumn("left")}
              className="w-full rounded-[20px] border border-[#E8DED0] bg-[#FFFDF9] px-4 py-4 text-left transition hover:border-[#D8C9B7] hover:bg-[#FFF9F0]"
            >
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#8E867B]">
                Left column
              </span>
              <span className="mt-1 block text-sm font-medium text-[#181714]">
                Use for narrative and founder story modules.
              </span>
            </button>
            <button
              onClick={() => handleSelectColumn("right")}
              className="w-full rounded-[20px] border border-[#E8DED0] bg-[#FFFDF9] px-4 py-4 text-left transition hover:border-[#D8C9B7] hover:bg-[#FFF9F0]"
            >
              <span className="block text-[11px] uppercase tracking-[0.18em] text-[#8E867B]">
                Right column
              </span>
              <span className="mt-1 block text-sm font-medium text-[#181714]">
                Use for proof points, support context, and sidecar detail.
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 px-3 pb-3 pt-10 backdrop-blur-sm sm:items-center sm:px-6 sm:pb-6">
      <div
        ref={ref}
        className="w-full max-w-[480px] overflow-hidden rounded-[28px] border border-[#E7DED3] bg-[#FFFDF9] shadow-2xl sm:max-h-[78vh] sm:rounded-[24px]"
      >
        <div className="pt-2 sm:hidden">
          <div className="mx-auto h-1.5 w-12 rounded-full bg-[#DED3C5]" />
        </div>
        <div className="border-b border-[#EEE5D9] bg-[#FFFDF9]/95 px-4 pb-4 pt-3 backdrop-blur">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#8E867B]">
                Widget library
              </div>
              <h3 className="mt-1 text-[18px] font-semibold tracking-[-0.03em] text-[#181714]">
                Add widget
              </h3>
              <p className="mt-1 text-sm leading-6 text-[#6E665C]">
                Pick the next block to add. Categories stay grouped so scanning stays quick on a phone.
              </p>
            </div>
            <button
              type="button"
              onClick={closePicker}
              className="inline-flex h-10 shrink-0 items-center rounded-full bg-[#F8F5EF] px-3 text-xs font-medium text-[#5F5A52] transition hover:bg-[#EFE7DC] hover:text-[#181714]"
            >
              Close
            </button>
          </div>
        </div>

        {availableWidgets.length === 0 ? (
          <div className="px-4 py-5 text-sm text-[#7A746B]">
            All available widgets are already on the page.
          </div>
        ) : (
          <div className="max-h-[calc(100dvh-11rem)] overflow-y-auto overscroll-contain px-3 pb-4 pt-3 sm:max-h-[60vh]">
            <div className="grid gap-4">
              {CATEGORY_ORDER.map((category) => {
                const widgets = availableWidgets.filter((widget) => widget.category === category);
                if (widgets.length === 0) return null;

                return (
                  <section
                    key={category}
                    className="rounded-[22px] border border-[#EEE5D9] bg-[#FFFCF7] p-2"
                  >
                    <div className="flex items-center justify-between gap-3 px-2 pb-2 pt-1">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.18em] text-[#8E867B]">
                          {WIDGET_CATEGORIES[category].label}
                        </div>
                        <div className="mt-1 text-[12px] leading-5 text-[#7A746B]">
                          {CATEGORY_HINTS[category]}
                        </div>
                      </div>
                      <div className="rounded-full bg-[#F5EFE6] px-2.5 py-1 text-[11px] text-[#7A746B]">
                        {widgets.length}
                      </div>
                    </div>

                    <div className="grid gap-2">
                      {widgets.map((widget) => (
                        <button
                          key={widget.id}
                          onClick={() => handleWidgetClick(widget.id)}
                          className="w-full rounded-[18px] border border-transparent bg-[#FFFDF9] px-4 py-3.5 text-left transition hover:border-[#E7DED3] hover:bg-white"
                        >
                          <span className="block text-sm font-medium text-[#181714]">
                            {widget.name}
                          </span>
                          <span className="mt-1 block text-[12px] leading-5 text-[#7A746B]">
                            Add to the {WIDGET_CATEGORIES[category].label.toLowerCase()} stack.
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
