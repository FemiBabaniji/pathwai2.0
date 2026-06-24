"use client";

import { useCallback } from "react";
import { ChevronLeft, Sparkles } from "lucide-react";
import { PathwaiButton } from "@/components/pathwai";
import { AcceleratorWorkspaceBrandLockup } from "@/components/dashboard/accelerator/sidebar/AcceleratorWorkspaceBrandLockup";
import { AcceleratorEditorialFounderContentControl } from "./AcceleratorEditorialFounderContentControl";
import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import { WORKSPACE_ACTION_CLASS } from "./AcceleratorEditorialWorkspaceSurface";
import { DiscordAgentDropdown } from "./DiscordAgentDropdown";
import { FounderWorkspaceSwitcher } from "./FounderWorkspaceSwitcher";

function buildPartnerBranding(tenantLabel: string | null | undefined, cohortLabel: string | null | undefined) {
  const combined = `${tenantLabel ?? ""} ${cohortLabel ?? ""}`;
  const isUoft = /u of t|uoft|toronto/i.test(combined);
  const isBfn = /black founders network|bfn/i.test(combined);
  const resolvedTitle = tenantLabel?.trim() || cohortLabel?.trim() || (
    isBfn && isUoft
      ? "BFN Incubator UofT"
      : isBfn
        ? "BFN Incubator"
        : "Founder network"
  );

  return {
    subtitle: isUoft ? "U of T · Founder ops" : "Accelerator · Founder ops",
    title: resolvedTitle,
  };
}

export function FounderWorkspaceTopNav({
  activeView,
  assistantOpen = false,
  canOpenAssistant = false,
  className = "",
  cohortLabel = null,
  directoryHref = null,
  founderName = null,
  onAssistantToggle,
  profileHref = null,
  tenantLabel = null,
}: {
  activeView: "directory" | "profile";
  assistantOpen?: boolean;
  canOpenAssistant?: boolean;
  className?: string;
  cohortLabel?: string | null;
  directoryHref?: string | null;
  founderName?: string | null;
  onAssistantToggle?: (() => void) | undefined;
  profileHref?: string | null;
  tenantLabel?: string | null;
}) {
  const { theme } = useAcceleratorPortalSkin();
  const partnerBranding = buildPartnerBranding(tenantLabel, cohortLabel);
  const founderLabel = founderName?.trim() || "Founder";

  const handleShare = useCallback(async () => {
    if (typeof window === "undefined") return;

    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: document.title,
          url: shareUrl,
        });
        return;
      } catch {
        // Ignore share cancellation.
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        // Ignore clipboard errors. Share is a convenience action.
      }
    }
  }, []);

  return (
    <div
      className="sticky top-0 z-20 w-full backdrop-blur"
      style={{
        background: "rgba(255,255,255,0.96)",
      }}
    >
      <div className={`flex w-full flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between md:px-7 lg:px-8 xl:px-10 ${className}`.trim()}>
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <AcceleratorWorkspaceBrandLockup
            className="shrink-0"
            subtitle={partnerBranding.subtitle}
            title={partnerBranding.title}
          />

          <div className="flex min-w-0 items-center gap-2 text-[13px]" style={{ color: "var(--color-bfn-ink-3)" }}>
            {profileHref ? (
              <FounderWorkspaceSwitcher
                activeView={activeView}
                directoryHref={directoryHref}
                profileHref={profileHref}
              />
            ) : directoryHref ? (
              <a
                href={directoryHref}
                aria-label="Back to directory"
                className="inline-flex shrink-0 items-center gap-1 transition hover:text-[var(--color-bfn-ink)]"
                style={{ color: "inherit" }}
              >
                <ChevronLeft size={13} strokeWidth={1.8} />
                <span>Directory</span>
              </a>
            ) : (
              <span>Profile</span>
            )}
            <span style={{ color: "var(--color-bfn-ink-4)" }}>/</span>
            <span className="truncate font-medium" style={{ color: "var(--color-bfn-ink)" }}>
              {founderLabel}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canOpenAssistant && onAssistantToggle ? (
            <div className="md:hidden">
              <PathwaiButton
                onClick={onAssistantToggle}
                className="shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_4px_14px_rgba(27,27,24,0.18)] transition hover:-translate-y-[1px]"
                colorway="dark"
                size="compact"
                theme={theme}
                style={{
                  minHeight: 38,
                  borderRadius: 999,
                  padding: "0 15px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                }}
                leading={<Sparkles className="h-3 w-3 text-[#B8A4F0]" strokeWidth={1.8} />}
              >
                {assistantOpen ? "Close AI" : "Ask AI"}
              </PathwaiButton>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => {
              void handleShare();
            }}
            className={WORKSPACE_ACTION_CLASS}
          >
            Share
          </button>

          <DiscordAgentDropdown
            compact
            triggerLabel="Discord"
            triggerClassName={WORKSPACE_ACTION_CLASS}
          />

          <AcceleratorEditorialFounderContentControl />
        </div>
      </div>
    </div>
  );
}
