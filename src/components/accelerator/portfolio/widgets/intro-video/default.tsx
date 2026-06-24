"use client";

import { useRef, type ReactNode } from "react";
import { Play } from "lucide-react";
import { InlineDots } from "@/components/accelerator/loading";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type { IntroVideoRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useWidgetLibraryDemoEditing } from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { WidgetChrome } from "../../WidgetChrome";

function isDirectVideoFile(href: string | null) {
  const value = (href ?? "").toLowerCase();
  return value.endsWith(".mp4")
    || value.endsWith(".mov")
    || value.endsWith(".webm")
    || value.endsWith(".m4v")
    || value.endsWith(".ogg");
}

export function IntroVideoDefault({
  widget,
  actions,
  controllerContext,
}: {
  widget: IntroVideoRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { founderPortalSurfaceValues, theme } = useAcceleratorPortalSkin();
  const demoEditing = useWidgetLibraryDemoEditing();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  usePortalControllerDispatch(controllerContext);

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      surface="default"
      actions={actions}
      fillBody
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file || !demoEditing.enabled) return;

          void demoEditing.uploadAsset(file).then((upload) => {
            void demoEditing.saveIntroVideo({
              href: upload.url,
              label: upload.fileName.replace(/\.[^.]+$/, ""),
              description: widget.defaultState.description ?? "",
            });
          });

          event.target.value = "";
        }}
      />

      {widget.defaultState.href ? (
        <div className="grid h-full gap-3">
          {demoEditing.enabled ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="rounded-[12px] border px-4 py-2.5 text-sm font-semibold text-[#171715] disabled:opacity-50"
                style={{ borderColor: theme.border.subtle, background: "transparent" }}
                onClick={() => fileInputRef.current?.click()}
                disabled={demoEditing.savingWidgetId === "intro_video"}
              >
                {demoEditing.savingWidgetId === "intro_video" ? <InlineDots label="Uploading" /> : "Replace video"}
              </button>
              {demoEditing.statusMessage ? (
                <div className="text-sm text-[#5f5547]">
                  {demoEditing.statusMessage}
                </div>
              ) : null}
            </div>
          ) : null}

          <div
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: founderPortalSurfaceValues.radius.innerCard,
              background: "#161616",
              border: `1px solid ${theme.border.subtle}`,
              height: "100%",
              minHeight: 0,
            }}
          >
            {widget.defaultState.embedUrl ? (
              <iframe
                src={widget.defaultState.embedUrl}
                title={widget.defaultState.previewLabel}
                className="absolute inset-0 h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : isDirectVideoFile(widget.defaultState.href) ? (
              <video
                src={widget.defaultState.href}
                className="absolute inset-0 h-full w-full"
                controls
                preload="metadata"
              />
            ) : (
              <div
                style={{
                  display: "grid",
                  minHeight: "100%",
                  placeItems: "center",
                  padding: 24,
                  background: "#161616",
                  color: "#FFFDF9",
                  height: "100%",
                }}
              >
                <div className="flex max-w-[28ch] flex-col items-center gap-3 text-center">
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-white/14">
                    <Play size={22} fill="currentColor" />
                  </span>
                  <div style={{ ...T.cardTitle, fontSize: 18 }}>{widget.defaultState.previewLabel}</div>
                  <div style={{ ...T.cardBody, color: "rgba(255, 253, 249, 0.74)" }}>
                    Open the video directly if the provider does not support inline playback.
                  </div>
                </div>
              </div>
            )}
          </div>

        </div>
      ) : (
        <div className="grid h-full gap-3">
          <div
            className="grid h-full rounded-[16px] p-4 text-sm leading-6"
            style={{
              borderRadius: founderPortalSurfaceValues.radius.innerCard,
              background: "transparent",
              border: `1px dashed ${theme.border.subtle}`,
              color: theme.palette.textMuted,
              placeItems: "center",
              textAlign: "center",
            }}
          >
            <div className="max-w-[18ch]">
              No intro or demo video has been attached yet.
            </div>
          </div>

          {demoEditing.enabled ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="rounded-[12px] border px-4 py-2.5 text-sm font-semibold text-[#171715] disabled:opacity-50"
                style={{ borderColor: theme.border.subtle, background: "transparent" }}
                onClick={() => fileInputRef.current?.click()}
                disabled={demoEditing.savingWidgetId === "intro_video"}
              >
                {demoEditing.savingWidgetId === "intro_video" ? <InlineDots label="Uploading" /> : "Upload video"}
              </button>
              {demoEditing.statusMessage ? (
                <div className="text-sm text-[#5f5547]">
                  {demoEditing.statusMessage}
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      )}
    </WidgetChrome>
  );
}
