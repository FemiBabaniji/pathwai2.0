"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";
import type {
  DocumentsExplorerFilterId,
  DocumentsExplorerModel,
} from "@/lib/accelerator/portfolio/render-model";
import { DOCUMENT_SURFACE } from "../surface";

export function DocumentsToolbar({
  activeFilter,
  filterOptions,
  leadingContent = null,
  onFilterChange,
  query,
  onQueryChange,
  showFilters,
  showSearch,
  primaryAction = null,
  secondaryContent = null,
}: {
  activeFilter: DocumentsExplorerFilterId;
  filterOptions: DocumentsExplorerModel["filterOptions"];
  leadingContent?: ReactNode;
  onFilterChange: (value: DocumentsExplorerFilterId) => void;
  query: string;
  onQueryChange: (value: string) => void;
  showFilters: boolean;
  showSearch: boolean;
  primaryAction?: ReactNode;
  secondaryContent?: ReactNode;
}) {
  const [isSearchOpen, setIsSearchOpen] = useState(query.trim().length > 0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const searchOpen = isSearchOpen || query.trim().length > 0;

  useEffect(() => {
    if (searchOpen) {
      inputRef.current?.focus();
    }
  }, [searchOpen]);

  return (
    <div className="relative grid gap-3">
      {(showSearch || primaryAction || secondaryContent || leadingContent) ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          {leadingContent ? (
            <div className="min-w-0 flex-1">
              {leadingContent}
            </div>
          ) : (
            <div className="flex-1" />
          )}

          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {secondaryContent}
            {primaryAction}
            {showSearch ? (
              <button
                type="button"
                onClick={() => setIsSearchOpen((current) => !current || query.trim().length > 0)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border bg-white transition hover:border-[rgba(27,27,24,0.18)]"
                style={{ borderColor: DOCUMENT_SURFACE.line, color: DOCUMENT_SURFACE.ink3 }}
                aria-label={searchOpen ? "Hide search" : "Show search"}
              >
                <Search size={15} />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {showSearch && searchOpen ? (
        <label
          className="absolute right-0 top-[calc(100%+12px)] z-[6] flex w-full max-w-[320px] items-center gap-2 rounded-full border px-3 py-2.5 shadow-[0_14px_32px_rgba(27,27,24,0.08)]"
          style={{
            background: DOCUMENT_SURFACE.surface,
            borderColor: DOCUMENT_SURFACE.line,
            color: DOCUMENT_SURFACE.ink3,
          }}
        >
          <Search size={14} />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Search documents"
            className="w-full bg-transparent text-[13px] outline-none placeholder:text-[#9B988E]"
            style={{ color: DOCUMENT_SURFACE.ink }}
          />
          <button
            type="button"
            onClick={() => {
              onQueryChange("");
              setIsSearchOpen(false);
            }}
            className="inline-flex h-6 w-6 items-center justify-center rounded-full transition hover:bg-[#F6F5F2]"
            style={{ color: DOCUMENT_SURFACE.ink3 }}
            aria-label="Close search"
          >
            <X size={13} />
          </button>
        </label>
      ) : null}

      {showFilters ? (
        <div className="flex flex-wrap items-center gap-2">
          {filterOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onFilterChange(option.id)}
              className="rounded-full border px-3 py-1.5 text-[12px] transition"
              style={{
                borderColor: activeFilter === option.id ? DOCUMENT_SURFACE.line3 : DOCUMENT_SURFACE.line,
                background: activeFilter === option.id ? DOCUMENT_SURFACE.surface : "transparent",
                color: activeFilter === option.id ? DOCUMENT_SURFACE.ink : DOCUMENT_SURFACE.ink3,
                fontWeight: activeFilter === option.id ? 500 : 450,
              }}
            >
              {option.label}
              {option.count > 0 ? (
                <span className="ml-2" style={{ color: DOCUMENT_SURFACE.ink4 }}>
                  {option.count}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
