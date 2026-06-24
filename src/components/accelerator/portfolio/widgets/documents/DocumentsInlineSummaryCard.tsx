"use client";

import { Children, type ReactNode } from "react";
import { resolveInlineDocumentTypeLabel, type InlineDocumentItem } from "./document-utils";
import { DOCUMENT_SURFACE } from "./surface";

function InlineDocumentIcon({ item }: { item: InlineDocumentItem }) {
  if (resolveInlineDocumentTypeLabel(item) === "Sheet") {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M9 21V9" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  );
}

function DocumentsHeaderIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <path d="M14 2v6h6" />
    </svg>
  );
}

function DocumentsRowArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 17l10-10M7 7h10v10" />
    </svg>
  );
}

export function DocumentsInlineSummaryCard({
  items,
  actions,
  className = "",
  actionLabel = null,
  emptyMessage = "No documents shared yet.",
  onClick = null,
  ariaLabel = "Open documents",
}: {
  items: ReadonlyArray<InlineDocumentItem>;
  actions?: ReactNode;
  className?: string;
  actionLabel?: string | null;
  emptyMessage?: string;
  onClick?: (() => void) | null;
  ariaLabel?: string;
}) {
  const visibleItems = items.slice(0, 3);
  const normalizedActions = actions ? Children.toArray(actions) : null;

  return (
    <div
      className={`group/documents w-full hover:border-[rgba(27,27,24,0.14)] hover:shadow-[0_1px_2px_rgba(27,27,24,0.04)] ${className}`.trim()}
      style={{
        background: DOCUMENT_SURFACE.surface,
        border: `0.5px solid ${DOCUMENT_SURFACE.line}`,
        borderRadius: 10,
        padding: "14px 16px",
        transition: "border-color 0.12s, box-shadow 0.12s",
      }}
    >
      <div className="mb-[10px] flex items-center justify-between">
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid h-[18px] w-[18px] place-items-center" style={{ color: DOCUMENT_SURFACE.ink3 }}>
            <span className="h-[13px] w-[13px]">
              <DocumentsHeaderIcon />
            </span>
          </span>
          <span className="text-[11.5px] font-medium uppercase tracking-[0.04em]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
            Documents
          </span>
        </div>
        {normalizedActions ? (
          <div className="flex items-center gap-2">
            {normalizedActions}
            {onClick ? (
              <span className="grid h-[18px] w-[18px] place-items-center" style={{ color: DOCUMENT_SURFACE.ink3 }} aria-hidden="true">
                <span className="h-3 w-3">
                  <DocumentsRowArrowIcon />
                </span>
              </span>
            ) : null}
          </div>
        ) : onClick ? (
          <span className="grid h-[18px] w-[18px] place-items-center" style={{ color: DOCUMENT_SURFACE.ink3 }} aria-hidden="true">
            <span className="h-3 w-3">
              <DocumentsRowArrowIcon />
            </span>
          </span>
        ) : null}
      </div>

      {visibleItems.length > 0 ? (
        <div className="mx-[-8px] flex flex-col">
          {visibleItems.map((item, index) => {
            const rowKey = `${item.label}:${item.href ?? "none"}:${index}`;

            const rowChildren = (
              <>
                {index < visibleItems.length - 1 ? (
                  <span
                    className="pointer-events-none absolute bottom-0 left-2 right-2 h-px transition group-hover/row:opacity-0"
                    style={{ background: DOCUMENT_SURFACE.line }}
                  />
                ) : null}
                <span
                  className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[5px] transition group-hover/row:bg-white group-hover/row:text-[#46443E]"
                  style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink3 }}
                >
                  <InlineDocumentIcon item={item} />
                </span>
                <span className="min-w-0 flex-1 truncate text-[12.5px]" style={{ color: DOCUMENT_SURFACE.ink }}>
                  {item.label}
                </span>
                <span className="shrink-0 text-[11px] font-[450]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                  {resolveInlineDocumentTypeLabel(item)}
                </span>
                <span
                  className="grid h-[14px] w-[14px] shrink-0 place-items-center opacity-0 transition duration-150 group-hover/row:translate-x-0 group-hover/row:opacity-100"
                  style={{
                    color: DOCUMENT_SURFACE.ink3,
                    transform: "translateX(-4px)",
                    transition: "opacity 0.1s, transform 0.15s",
                  }}
                  aria-hidden="true"
                >
                  <span className="h-3 w-3">
                    <DocumentsRowArrowIcon />
                  </span>
                </span>
              </>
            );

            if (!onClick) {
              return (
                <div
                  key={rowKey}
                  className="group/row relative flex w-full items-center gap-[10px] rounded-[6px] px-2 py-2 text-left no-underline transition hover:bg-[#F6F5F2]"
                  style={{
                    backgroundColor: "transparent",
                    color: DOCUMENT_SURFACE.ink,
                    cursor: "default",
                    textDecoration: "none",
                    fontSize: 12.5,
                    border: "none",
                  }}
                >
                  {rowChildren}
                </div>
              );
            }

            return (
              <button
                key={rowKey}
                type="button"
                onClick={onClick}
                aria-label={ariaLabel}
                className="group/row relative flex w-full items-center gap-[10px] rounded-[6px] px-2 py-2 text-left no-underline transition hover:bg-[#F6F5F2]"
                style={{
                  backgroundColor: "transparent",
                  color: DOCUMENT_SURFACE.ink,
                  cursor: "pointer",
                  textDecoration: "none",
                  fontSize: 12.5,
                  border: "none",
                }}
              >
                {rowChildren}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mx-[-8px] flex flex-col">
          {onClick ? (
            <button
              type="button"
              onClick={onClick}
              aria-label={ariaLabel}
              className="group/row relative flex w-full items-center gap-[10px] rounded-[6px] px-2 py-2 text-left no-underline transition hover:bg-[#F6F5F2]"
              style={{ backgroundColor: "transparent", color: DOCUMENT_SURFACE.ink, textDecoration: "none", fontSize: 12.5, border: "none" }}
            >
              <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[5px]" style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink3 }}>
                <span className="h-[11px] w-[11px]">
                  <DocumentsHeaderIcon />
                </span>
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                {emptyMessage}
              </span>
              {actionLabel ? (
                <span className="shrink-0 text-[11px] font-[450]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                  {actionLabel}
                </span>
              ) : null}
              <span
                className="grid h-[14px] w-[14px] shrink-0 place-items-center opacity-0 transition duration-150 group-hover/row:translate-x-0 group-hover/row:opacity-100"
                style={{
                  color: DOCUMENT_SURFACE.ink3,
                  transform: "translateX(-4px)",
                  transition: "opacity 0.1s, transform 0.15s",
                }}
                aria-hidden="true"
              >
                <span className="h-3 w-3">
                  <DocumentsRowArrowIcon />
                </span>
              </span>
            </button>
          ) : (
            <div className="flex items-center gap-[10px] rounded-[6px] px-2 py-2" style={{ fontSize: 12.5 }}>
              <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-[5px]" style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink3 }}>
                <span className="h-[11px] w-[11px]">
                  <DocumentsHeaderIcon />
                </span>
              </span>
              <span className="min-w-0 flex-1 truncate text-[12.5px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                {emptyMessage}
              </span>
              {actionLabel ? (
                <span className="shrink-0 text-[11px] font-[450]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                  {actionLabel}
                </span>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
