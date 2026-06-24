"use client";

import { useState } from "react";
import { ArrowLeft, Link2, Plus, Upload, X } from "lucide-react";
import { InlineDots } from "@/components/accelerator/loading";
import { PathwaiButton } from "@/components/pathwai/PathwaiPrimitives";
import { DOCUMENT_SURFACE } from "../surface";

export function DocumentsCommandBar({
  allowLinkPaste,
  placement = "inline",
  saving,
  onUpload,
  onAddLink,
}: {
  allowLinkPaste: boolean;
  placement?: "floating" | "inline";
  saving: boolean;
  onUpload: () => void;
  onAddLink?: ((href: string) => Promise<void>) | null;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "link">("menu");
  const [linkValue, setLinkValue] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmitLink() {
    const normalizedHref = linkValue.trim();
    if (!normalizedHref || !onAddLink) return;
    setPending(true);
    try {
      await onAddLink(normalizedHref);
      setLinkValue("");
      setMode("menu");
      setOpen(false);
    } finally {
      setPending(false);
    }
  }

  const floating = placement === "floating";
  const containerClassName = floating
    ? "pointer-events-none fixed bottom-9 left-1/2 z-30 -translate-x-1/2"
    : "relative";
  const panelClassName = floating
    ? "pointer-events-auto flex max-h-[min(70vh,520px)] w-[min(360px,calc(100vw-32px))] flex-col overflow-hidden rounded-[14px] border bg-white shadow-[0_1px_0_rgba(20,20,20,0.04),0_1px_2px_rgba(20,20,20,0.02)]"
    : "absolute right-0 top-[calc(100%+10px)] z-[4] flex w-[320px] flex-col overflow-hidden rounded-[14px] border bg-white shadow-[0_1px_0_rgba(20,20,20,0.04),0_1px_2px_rgba(20,20,20,0.02)]";
  const buttonClassName = floating
    ? "pointer-events-auto shadow-[0_1px_0_rgba(20,20,20,0.04),0_1px_2px_rgba(20,20,20,0.02)] transition hover:-translate-y-[1px]"
    : "shadow-[0_1px_0_rgba(20,20,20,0.04),0_1px_2px_rgba(20,20,20,0.02)] transition hover:-translate-y-[1px]";

  return (
    <div className={containerClassName}>
      <div className={floating ? "flex flex-col items-center gap-3" : undefined}>
        {!open ? (
          <PathwaiButton
            onClick={() => {
              setMode("menu");
              setOpen(true);
            }}
            className={buttonClassName}
            colorway="dark"
            size="compact"
            style={{
              minHeight: floating ? 54 : 38,
              borderRadius: 999,
              padding: floating ? "0 24px" : "0 15px",
              fontSize: floating ? "14.5px" : "12.5px",
              fontWeight: 600,
            }}
            leading={<Plus size={floating ? 18 : 14} style={{ color: DOCUMENT_SURFACE.magic }} />}
          >
            Add block
          </PathwaiButton>
        ) : null}

        {open ? (
          <div className={panelClassName} style={{ borderColor: DOCUMENT_SURFACE.line }}>
            <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: DOCUMENT_SURFACE.line }}>
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-[22px] w-[22px] place-items-center" style={{ color: DOCUMENT_SURFACE.magic }}>
                  {mode === "menu" ? <Plus className="h-[15px] w-[15px]" strokeWidth={1.8} /> : <Link2 className="h-[15px] w-[15px]" strokeWidth={1.8} />}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold" style={{ color: DOCUMENT_SURFACE.ink }}>
                    {mode === "menu" ? "Add document block" : "Paste a link"}
                  </div>
                  <div className="mt-[1px] truncate text-[10.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                    {mode === "menu" ? "Upload or attach a document without leaving the canvas." : "We’ll attach it as a reference block."}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMode("menu");
                  setOpen(false);
                }}
                className="grid h-6 w-6 place-items-center rounded-[6px] transition hover:bg-[var(--bg-soft)]"
                style={{ color: DOCUMENT_SURFACE.ink3 }}
                aria-label="Close add block"
              >
                <X className="h-3 w-3" strokeWidth={1.8} />
              </button>
            </div>

            {mode === "menu" ? (
              <div className="grid gap-2 px-3 py-3">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onUpload();
                  }}
                  disabled={saving}
                  className="flex items-start gap-3 rounded-[10px] px-3 py-3 text-left transition hover:bg-[var(--bg-row-hover)] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <span className="mt-0.5 grid h-9 w-9 place-items-center rounded-full" style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink2 }}>
                    {saving ? <InlineDots /> : <Upload size={16} />}
                  </span>
                  <span className="grid gap-0.5">
                    <span className="text-[13px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
                      {saving ? "Uploading..." : "Upload files"}
                    </span>
                    <span className="text-[11.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                      Drop files or choose them from your computer.
                    </span>
                  </span>
                </button>

                {allowLinkPaste && onAddLink ? (
                  <button
                    type="button"
                    onClick={() => setMode("link")}
                    className="flex items-start gap-3 rounded-[10px] px-3 py-3 text-left transition hover:bg-[var(--bg-row-hover)]"
                  >
                    <span className="mt-0.5 grid h-9 w-9 place-items-center rounded-full" style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink2 }}>
                      <Link2 size={16} />
                    </span>
                    <span className="grid gap-0.5">
                      <span className="text-[13px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
                        Paste a link
                      </span>
                      <span className="text-[11.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                        Add a reference without leaving the canvas.
                      </span>
                    </span>
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="grid gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={() => setMode("menu")}
                  className="inline-flex items-center gap-2 text-[11.5px] font-medium"
                  style={{ color: DOCUMENT_SURFACE.ink3 }}
                >
                  <ArrowLeft size={13} />
                  Back
                </button>

                <div className="grid gap-2">
                  <input
                    value={linkValue}
                    onChange={(event) => setLinkValue(event.target.value)}
                    placeholder="https://"
                    className="w-full rounded-[10px] border px-3 py-2.5 text-[13px] outline-none placeholder:text-[var(--ink-400)]"
                    style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.bg, color: DOCUMENT_SURFACE.ink }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="text-[11.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                    We&apos;ll attach it as a reference block.
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      void handleSubmitLink();
                    }}
                    disabled={pending || linkValue.trim().length === 0}
                    className="rounded-[10px] border bg-white px-3 py-1.5 text-[12px] font-medium transition disabled:cursor-not-allowed disabled:opacity-60"
                    style={{ borderColor: DOCUMENT_SURFACE.line2, color: DOCUMENT_SURFACE.ink2 }}
                  >
                    {pending ? "Adding..." : "Add link"}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
