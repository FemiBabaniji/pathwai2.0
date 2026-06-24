"use client";

import { X } from "lucide-react";
import type { AcceleratorDirectorySavedSearch } from "@/lib/accelerator/network-directory/saved-searches";
import { DirectoryHrefLink } from "./DirectoryHrefLink";

export function DirectorySavedSearches({
  currentSavedSearchHref,
  onRemoveSavedSearch,
  savedSearches,
}: {
  currentSavedSearchHref: string;
  onRemoveSavedSearch: (id: string) => void;
  savedSearches: readonly AcceleratorDirectorySavedSearch[];
}) {
  if (savedSearches.length === 0) {
    return (
      <span className="text-[12px] text-[#87857C]">
        Saved searches appear here and in the sidebar.
      </span>
    );
  }

  return (
    <>
      {savedSearches.map((savedSearch) => {
        const isActive = savedSearch.href === currentSavedSearchHref;

        return (
          <span
            key={savedSearch.href}
            className="inline-flex items-center overflow-hidden rounded-full border border-[rgba(27,27,24,0.08)] bg-[#F6F5F2]"
            style={{
              background: isActive ? "var(--color-ai-highlight-soft)" : "#F6F5F2",
              borderColor: isActive
                ? "var(--color-ai-highlight-border)"
                : "rgba(27,27,24,0.08)",
            }}
          >
            <DirectoryHrefLink
              href={savedSearch.href}
              className="inline-flex items-center gap-[5px] px-[10px] py-1 text-[12px] font-[450] text-[#46443E] no-underline transition hover:text-[#1B1B18]"
              style={{ color: isActive ? "var(--color-ai-highlight-accent)" : "#46443E" }}
            >
              {savedSearch.label}
            </DirectoryHrefLink>
            <button
              type="button"
              onClick={() => onRemoveSavedSearch(savedSearch.id)}
              className="grid h-[26px] w-[26px] place-items-center border-0 border-l border-[rgba(27,27,24,0.08)] bg-transparent text-[#87857C] transition hover:bg-[#FFFFFF] hover:text-[#1B1B18]"
              title={`Remove ${savedSearch.label}`}
            >
              <X className="h-[11px] w-[11px]" strokeWidth={1.8} />
            </button>
          </span>
        );
      })}
    </>
  );
}
