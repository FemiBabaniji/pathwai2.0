"use client";

import type { CSSProperties } from "react";
import { useCallback } from "react";
import { ChevronDown, Share2, Sparkles } from "lucide-react";
import { PathwaiButton } from "@/components/pathwai";
import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import { BfnFounderContentControl } from "./BfnFounderContentControl";
import { DiscordAgentDropdown } from "./DiscordAgentDropdown";

export function BFNPortfolioHeader({
  initials: _initials,
  directoryHref: _directoryHref,
  assistantOpen = false,
  onAssistantToggle,
}: {
  initials: string;
  directoryHref?: string;
  assistantOpen?: boolean;
  onAssistantToggle?: () => void;
}) {
  const { brandLogoAlt, brandLogoSrc, founderPortalCssVariables, theme } = useAcceleratorPortalSkin();
  void _initials;
  void _directoryHref;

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
        // Ignore share-sheet cancellation and fall through to clipboard.
      }
    }

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(shareUrl);
      } catch {
        // Ignore clipboard failures because the action is only a convenience.
      }
    }
  }, []);

  return (
    <div
      style={{
        ...founderPortalCssVariables,
      } as CSSProperties}
    >
      <div
        className="grid gap-3 rounded-[20px] px-3 py-2 sm:px-4 sm:py-3 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-4 lg:rounded-[22px] lg:px-5"
        style={{
          background: theme.palette.surface,
        }}
      >
        <div className="flex min-w-0 items-center justify-between gap-3">
          <button
            type="button"
            className="inline-flex min-w-0 max-w-full items-center gap-2.5 rounded-full px-2.5 py-2 text-left sm:gap-3 sm:px-3"
            style={{
              background: theme.palette.surfaceSoft,
              color: theme.palette.text,
            }}
          >
            {brandLogoSrc ? (
              <img
                src={brandLogoSrc}
                alt={brandLogoAlt}
                className="h-auto w-[132px] shrink-0 sm:w-[184px]"
              />
            ) : (
              <span className="truncate text-[13px] font-medium sm:text-[15px]">
                {brandLogoAlt}
              </span>
            )}
            <ChevronDown size={16} color={theme.palette.textMuted} />
          </button>

          <div className="flex items-center gap-2 sm:hidden">
            {onAssistantToggle ? (
              <button
                type="button"
                onClick={onAssistantToggle}
                aria-label="Open founder assistant"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full"
                style={{
                  background: assistantOpen ? theme.palette.text : theme.palette.surfaceSoft,
                  color: assistantOpen ? "#FFFFFF" : theme.palette.text,
                }}
              >
                <Sparkles size={16} />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => {
                void handleShare();
              }}
              aria-label="Share profile"
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full"
              style={{
                background: theme.palette.surfaceSoft,
                color: theme.palette.text,
              }}
            >
              <Share2 size={16} />
            </button>
          </div>
        </div>

        <div className="hidden flex-wrap items-center gap-2 sm:flex sm:gap-3 lg:justify-end">
          {onAssistantToggle ? (
            <PathwaiButton
              onClick={onAssistantToggle}
              colorway={assistantOpen ? "dark" : "surface"}
              size="compact"
              theme={theme}
              style={{
                minHeight: 40,
                borderRadius: 16,
                padding: "0 14px",
              }}
              leading={<Sparkles size={15} />}
            >
              Ask AI
            </PathwaiButton>
          ) : null}

          <PathwaiButton
            onClick={() => {
              void handleShare();
            }}
            colorway="surface"
            size="compact"
            theme={theme}
            style={{
              minHeight: 40,
              borderRadius: 16,
              padding: "0 14px",
            }}
          >
            Share profile
          </PathwaiButton>

          <DiscordAgentDropdown
            compact
            triggerLabel="Discord"
            triggerClassName="inline-flex min-h-[40px] items-center gap-2 rounded-[16px] bg-[#F4F4F1] px-3.5 py-2 text-[14px] font-medium text-[#191919]"
          />

          <BfnFounderContentControl />
        </div>

        <div className="flex items-center gap-2 sm:hidden">
          {onAssistantToggle ? (
            <button
              type="button"
              onClick={onAssistantToggle}
              aria-label="Open founder assistant"
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-full"
              style={{
                background: assistantOpen ? theme.palette.text : theme.palette.surfaceSoft,
                color: assistantOpen ? "#FFFFFF" : theme.palette.text,
              }}
            >
              <Sparkles size={16} />
            </button>
          ) : null}

          <DiscordAgentDropdown
            compact
            triggerLabel="Discord"
            triggerClassName="inline-flex min-h-[40px] items-center gap-2 rounded-[14px] bg-[#F4F4F1] px-3 py-2 text-[13px] font-medium text-[#191919]"
          />
          <BfnFounderContentControl />
        </div>
      </div>
    </div>
  );
}
