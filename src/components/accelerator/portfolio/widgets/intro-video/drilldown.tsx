"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import type { IntroVideoRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useWidgetLibraryDemoEditing } from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import {
  WidgetEditorActions,
  WidgetEditorField,
  WidgetEditorInput,
  WidgetEditorTextarea,
  WidgetEditorToolbar,
} from "@/components/accelerator/shell/FounderWidgetEditorPrimitives";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
import { DetailSections } from "../shared";

export function IntroVideoDrilldown({
  widget,
  actions,
  controllerContext,
}: {
  widget: IntroVideoRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const demoEditing = useWidgetLibraryDemoEditing();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState({
    href: widget.drilldownState.href ?? "",
    label: widget.defaultState.previewLabel,
    description: widget.defaultState.description ?? "",
  });

  return (
    <WidgetChrome
      eyebrow={widget.drilldownState.eyebrow}
      title={widget.drilldownState.title}
      summary={widget.drilldownState.summary}
      surface="drilldown"
      actions={actions}
    >
      <div className="mb-4">
        <WidgetEditorToolbar
          title="Intro video"
          editing={isEditing}
          canEdit={demoEditing.enabled}
          onEdit={() => {
            setForm({
              href: widget.drilldownState.href ?? "",
              label: widget.defaultState.previewLabel,
              description: widget.defaultState.description ?? "",
            });
            setIsEditing(true);
          }}
          onCancel={() => setIsEditing(false)}
        />
      </div>

      {isEditing && demoEditing.enabled ? (
        <div className="grid gap-4">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              void demoEditing.uploadAsset(file).then((upload) => {
                setForm((current) => ({
                  ...current,
                  href: upload.url,
                  label: upload.fileName.replace(/\.[^.]+$/, ""),
                }));
              });
              event.target.value = "";
            }}
          />

          <WidgetEditorField label="Video URL" hint="Paste a public YouTube, Vimeo, Loom, or uploaded file URL.">
            <WidgetEditorInput
              value={form.href}
              onChange={(event) => setForm((current) => ({ ...current, href: event.target.value }))}
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </WidgetEditorField>

          <WidgetEditorField label="Preview label">
            <WidgetEditorInput
              value={form.label}
              onChange={(event) => setForm((current) => ({ ...current, label: event.target.value }))}
            />
          </WidgetEditorField>

          <WidgetEditorField label="Description">
            <WidgetEditorTextarea
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              className="min-h-[88px]"
            />
          </WidgetEditorField>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              className="rounded-[12px] border border-[#d6c8b7] px-4 py-2.5 text-sm font-semibold text-[#171715]"
              onClick={() => fileInputRef.current?.click()}
            >
              Upload video
            </button>
          </div>

          {demoEditing.statusMessage ? (
            <div className="text-sm text-[#5f5547]">
              {demoEditing.statusMessage}
            </div>
          ) : null}

          <WidgetEditorActions
            saving={demoEditing.savingWidgetId === "intro_video"}
            onSave={() => {
              void demoEditing.saveIntroVideo(form).then(() => {
                setIsEditing(false);
              });
            }}
          />
        </div>
      ) : (
        <DetailSections
          sections={widget.drilldownState.sections}
          editingNotes={widget.drilldownState.editingNotes}
          provenanceNotes={widget.drilldownState.provenanceNotes}
          gapSignals={widget.drilldownState.quality.gapSignals}
          aside={widget.drilldownState.href ? (
            <a
              href={widget.drilldownState.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-[14px] bg-[#171715] px-4 py-3 text-sm font-medium text-[#FFFDF9]"
              onClick={() => {
                void dispatchInteraction({
                  interaction: "video_opened",
                  payload: {
                    href: widget.drilldownState.href,
                    provider: widget.drilldownState.providerLabel,
                  },
                });
              }}
            >
              Open video
              <ArrowUpRight size={15} />
            </a>
          ) : null}
        />
      )}
    </WidgetChrome>
  );
}
