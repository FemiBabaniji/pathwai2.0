"use client";

import { useEffect, useId, useRef, useState } from "react";

type AdobePdfEmbedPreviewProps = {
  previewUrl: string | null;
  fileName: string;
  height?: number;
};

type AdobeViewInstance = {
  previewFile: (
    fileConfig: {
      content: { location: { url: string } };
      metaData: { fileName: string };
    },
    viewerConfig?: Record<string, unknown>,
  ) => Promise<unknown>;
};

declare global {
  interface Window {
    AdobeDC?: {
      View: new (config: { clientId: string; divId: string }) => AdobeViewInstance;
    };
  }
}

let adobeViewerScriptPromise: Promise<void> | null = null;

function getAdobeClientId() {
  const value = process.env.NEXT_PUBLIC_ADOBE_PDF_EMBED_CLIENT_ID;
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function ensureAdobeViewerScript() {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Adobe PDF Embed can only load in the browser."));
  }

  if (window.AdobeDC?.View) {
    return Promise.resolve();
  }

  if (adobeViewerScriptPromise) {
    return adobeViewerScriptPromise;
  }

  adobeViewerScriptPromise = new Promise<void>((resolve, reject) => {
    const finalize = () => {
      if (window.AdobeDC?.View) {
        resolve();
        return;
      }

      const handleReady = () => {
        document.removeEventListener("adobe_dc_view_sdk.ready", handleReady);
        resolve();
      };

      document.addEventListener("adobe_dc_view_sdk.ready", handleReady, { once: true });
    };

    const existingScript = document.querySelector<HTMLScriptElement>('script[data-adobe-pdf-embed="true"]');
    if (existingScript) {
      if (existingScript.dataset.loaded === "true") {
        finalize();
        return;
      }

      existingScript.addEventListener("load", finalize, { once: true });
      existingScript.addEventListener("error", () => reject(new Error("Failed to load Adobe PDF Embed API.")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = "https://acrobatservices.adobe.com/view-sdk/viewer.js";
    script.async = true;
    script.dataset.adobePdfEmbed = "true";
    script.addEventListener("load", () => {
      script.dataset.loaded = "true";
      finalize();
    }, { once: true });
    script.addEventListener("error", () => reject(new Error("Failed to load Adobe PDF Embed API.")), { once: true });
    document.head.appendChild(script);
  });

  return adobeViewerScriptPromise;
}

export function AdobePdfEmbedPreview(props: AdobePdfEmbedPreviewProps) {
  const previewContainerId = `adobe-pdf-preview-${useId().replace(/[:]/g, "-")}`;
  const clientId = getAdobeClientId();
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "disabled" | "unavailable" | "error">(
    clientId ? (props.previewUrl ? "idle" : "unavailable") : "disabled",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadTimer = window.setTimeout(() => {
      if (!clientId) {
        setStatus("disabled");
        setErrorMessage(null);
        return;
      }

      const previewUrl = props.previewUrl;
      if (!previewUrl) {
        setStatus("unavailable");
        setErrorMessage(null);
        return;
      }

      setStatus("loading");
      setErrorMessage(null);

      void ensureAdobeViewerScript()
        .then(async () => {
          if (cancelled || !hostRef.current || !window.AdobeDC?.View) {
            return;
          }

          hostRef.current.innerHTML = "";
          const adobeView = new window.AdobeDC.View({
            clientId,
            divId: previewContainerId,
          });

          await adobeView.previewFile(
            {
              content: {
                location: {
                  url: previewUrl,
                },
              },
              metaData: {
                fileName: props.fileName,
              },
            },
            {
              defaultViewMode: "FIT_WIDTH",
              dockPageControls: false,
              embedMode: "SIZED_CONTAINER",
              focusOnRendering: false,
              showAnnotationTools: false,
              showBookmarks: false,
              showDownloadPDF: false,
              showLeftHandPanel: false,
              showPrintPDF: false,
              showThumbnails: false,
            },
          );

          if (!cancelled) {
            setStatus("ready");
          }
        })
        .catch((error) => {
          if (cancelled) {
            return;
          }
          setStatus("error");
          setErrorMessage(error instanceof Error ? error.message : "Failed to load PDF preview.");
        });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(loadTimer);
    };
  }, [clientId, previewContainerId, props.fileName, props.previewUrl]);

  return (
    <div className="grid gap-3">
      {status === "disabled" ? (
        <div className="rounded-[14px] border px-4 py-5 text-[12.5px] leading-[1.6]" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-3)" }}>
          Adobe PDF preview is disabled in this environment. Add <b style={{ color: "var(--color-bfn-ink)" }}>NEXT_PUBLIC_ADOBE_PDF_EMBED_CLIENT_ID</b> to enable inline previews.
        </div>
      ) : null}
      {status === "unavailable" ? (
        <div className="rounded-[14px] border px-4 py-5 text-[12.5px] leading-[1.6]" style={{ borderColor: "var(--color-bfn-line)", background: "var(--color-bfn-surface-alt)", color: "var(--color-bfn-ink-3)" }}>
          Preview unavailable for this generated run. The original PDF is still available for download.
        </div>
      ) : null}
      {status === "error" ? (
        <div className="rounded-[14px] border px-4 py-5 text-[12.5px] leading-[1.6]" style={{ borderColor: "rgba(176,115,0,0.18)", background: "var(--color-bfn-warn-soft)", color: "var(--color-bfn-ink-3)" }}>
          <div style={{ color: "var(--color-bfn-ink)", fontWeight: 500 }}>Preview failed to load.</div>
          {errorMessage ? <div className="mt-1">{errorMessage}</div> : null}
        </div>
      ) : null}
      {status === "loading" || status === "ready" ? (
        <div
          className="overflow-hidden rounded-[18px] border"
          style={{
            borderColor: "var(--color-bfn-line)",
            background: "var(--color-bfn-surface)",
            minHeight: props.height ?? 880,
          }}
        >
          <div
            id={previewContainerId}
            ref={hostRef}
            style={{ height: props.height ?? 880, width: "100%" }}
          />
          {status === "loading" ? (
            <div className="px-5 py-4 text-[12.5px]" style={{ color: "var(--color-bfn-ink-3)" }}>
              Loading Adobe PDF preview…
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
