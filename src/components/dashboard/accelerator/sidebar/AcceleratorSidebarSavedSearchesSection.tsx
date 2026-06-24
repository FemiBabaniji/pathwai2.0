"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Bookmark, ChevronDown } from "lucide-react";
import { useTenantDirectorySavedSearches } from "@/components/accelerator/network/useTenantDirectorySavedSearches";
import type { AcceleratorSidebarSavedSearch } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";
import { useWorkspaceSidebarFrame } from "@/components/dashboard/accelerator/sidebar/AcceleratorSidebarFrame";

function buildSavedSearchesCollapseStorageKey(tenantSlug: string) {
  return `accelerator-sidebar-saved-searches-collapsed:${tenantSlug.trim().toLowerCase()}`;
}

function readSavedSearchesCollapsed(tenantSlug: string) {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(buildSavedSearchesCollapseStorageKey(tenantSlug)) === "true";
}

export function AcceleratorSidebarSavedSearchesSection({
  emptyStateCopy = "Save a directory view to pin it here.",
  savedSearches,
  tenantSlug,
}: {
  emptyStateCopy?: string;
  savedSearches?: readonly AcceleratorSidebarSavedSearch[];
  tenantSlug: string;
}) {
  const frame = useWorkspaceSidebarFrame();
  const { savedSearches: persistedSavedSearches } = useTenantDirectorySavedSearches({
    enabled: savedSearches === undefined,
    tenantSlug,
  });
  const resolvedSavedSearches = savedSearches ?? persistedSavedSearches;
  const savedSearchesPanelId = `saved-searches-panel-${tenantSlug}`;
  const [savedSearchesCollapsed, setSavedSearchesCollapsed] = useState(false);

  useEffect(() => {
    setSavedSearchesCollapsed(readSavedSearchesCollapsed(tenantSlug));
  }, [tenantSlug]);

  function toggleSavedSearches() {
    setSavedSearchesCollapsed((current) => {
      const next = !current;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(
          buildSavedSearchesCollapseStorageKey(tenantSlug),
          String(next),
        );
      }
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-[1px]">
      <button
        type="button"
        aria-controls={savedSearchesPanelId}
        aria-expanded={!savedSearchesCollapsed}
        onClick={toggleSavedSearches}
        className="flex items-center gap-[8px] rounded-[6px] px-[10px] py-[4px] text-left text-[11px] font-[450] tracking-[0.01em] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#46443E]"
      >
        <span className="flex-1">Saved searches</span>
        {resolvedSavedSearches.length > 0 ? (
          <span className="text-[11px] [font-variant-numeric:tabular-nums]">
            {resolvedSavedSearches.length}
          </span>
        ) : null}
        <ChevronDown
          className="h-[12px] w-[12px] shrink-0 transition"
          strokeWidth={1.6}
          style={{
            transform: savedSearchesCollapsed ? "rotate(-90deg)" : "rotate(0deg)",
          }}
        />
      </button>
      {!savedSearchesCollapsed ? (
        <div id={savedSearchesPanelId} className="flex flex-col gap-[1px]">
          {resolvedSavedSearches.length > 0 ? (
            resolvedSavedSearches.map((item) => {
              const active = frame.currentLocationHref === item.href;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={(event) => frame.onLinkClick(event, item.href)}
                  aria-current={active ? "page" : undefined}
                  className="flex items-center gap-[9px] rounded-[6px] px-[10px] py-[5px] text-[13px] font-[450] no-underline transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]"
                  style={{
                    background: active ? "#FFFFFF" : "transparent",
                    boxShadow: active ? "0 0 0 0.5px rgba(27,27,24,0.14), 0 1px 2px rgba(27,27,24,0.04)" : "none",
                    color: active ? "#1B1B18" : "#46443E",
                  }}
                >
                  <Bookmark className="h-[14px] w-[14px] shrink-0 opacity-85" strokeWidth={1.6} />
                  <span className="min-w-0 truncate">{item.label}</span>
                </Link>
              );
            })
          ) : (
            <div className="px-[10px] py-[5px] text-[12px] leading-[1.5] text-[#87857C]">
              {emptyStateCopy}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
