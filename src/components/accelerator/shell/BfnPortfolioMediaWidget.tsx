"use client";

import { ArrowUpRight, Globe2, PlayCircle } from "lucide-react";
import type { ReactNode } from "react";
import type {
  IntroVideoRenderEntry,
  VentureWebsiteRenderEntry,
} from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import {
  bfnFounderPortalSurfaceValues,
  bfnPathwaiStyle,
} from "@/lib/design-system/pathwai/bfn";
import { usePortalControllerDispatch } from "./usePortalControllerDispatch";
import { WidgetChrome } from "../portfolio/WidgetChrome";

type MediaCardItem = {
  key: string;
  eyebrow: string;
  title: string;
  summary: string;
  meta?: string | null;
  href: string | null;
  icon: ReactNode;
  interaction: "venture_website_opened" | "intro_video_opened";
  payload: Record<string, string | null | undefined>;
};

export function BfnPortfolioMediaWidget({
  ventureWebsite,
  introVideo,
  controllerContext,
}: {
  ventureWebsite: VentureWebsiteRenderEntry | null;
  introVideo: IntroVideoRenderEntry | null;
  controllerContext?: PortalControllerContext | null;
}) {
  const theme = bfnPathwaiStyle;
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);

  const items: MediaCardItem[] = [];

  if (ventureWebsite) {
    items.push({
      key: "website",
      eyebrow: "Website",
      title: ventureWebsite.defaultState.domain ?? "No website linked",
      summary: ventureWebsite.defaultState.href
        ? ventureWebsite.defaultState.summary
        : "Add a company site to give visitors a stronger first look at the venture.",
      meta: ventureWebsite.defaultState.href ? "Live public site" : "Missing",
      href: ventureWebsite.defaultState.href,
      icon: <Globe2 size={16} />,
      interaction: "venture_website_opened",
      payload: {
        href: ventureWebsite.defaultState.href,
        domain: ventureWebsite.defaultState.domain,
      },
    });
  }

  if (introVideo) {
    items.push({
      key: "video",
      eyebrow: "Intro video",
      title: introVideo.defaultState.href ? introVideo.defaultState.previewLabel : "No intro video attached",
      summary: introVideo.defaultState.href
        ? (introVideo.defaultState.description ?? "Watch the founder or product intro.")
        : "Add a short founder or product video so the profile feels more immediate.",
      meta: introVideo.defaultState.providerLabel ?? (introVideo.defaultState.href ? "Video link" : "Missing"),
      href: introVideo.defaultState.href,
      icon: <PlayCircle size={16} />,
      interaction: "intro_video_opened",
      payload: {
        href: introVideo.defaultState.href,
        providerLabel: introVideo.defaultState.providerLabel,
      },
    });
  }

  if (items.length === 0) return null;

  return (
    <WidgetChrome
      eyebrow="Resources"
      title="Media"
      summary="Public website and intro assets."
      surface="default"
    >
      <div className="grid gap-2.5">
        {items.map((item) => {
          const card = (
            <div
              className="grid min-w-0 gap-3 rounded-[16px] border p-3.5"
              style={{
                borderRadius: bfnFounderPortalSurfaceValues.radius.innerCard,
                borderColor: theme.border.subtle,
                background: theme.palette.surfaceSoft,
              }}
            >
              <div className="flex min-w-0 items-start gap-3">
                <div
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] border"
                  style={{
                    borderColor: theme.border.subtle,
                    background: theme.palette.surface,
                    color: theme.palette.text,
                  }}
                  aria-hidden="true"
                >
                  {item.icon}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-start justify-between gap-3">
                    <div
                      className="text-[11px] font-medium uppercase tracking-[0.14em]"
                      style={{ color: theme.palette.textSoft }}
                    >
                      {item.eyebrow}
                    </div>

                    {item.href ? (
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[12px] border"
                        style={{
                          borderColor: theme.border.subtle,
                          background: theme.palette.surface,
                          color: theme.palette.textMuted,
                        }}
                        aria-hidden="true"
                      >
                        <ArrowUpRight size={14} />
                      </span>
                    ) : null}
                  </div>

                  <div
                    className="mt-2 text-[16px] font-semibold leading-[1.28] tracking-[-0.03em] text-[#111215]"
                    style={{
                      display: "-webkit-box",
                      WebkitBoxOrient: "vertical",
                      WebkitLineClamp: 2,
                      overflow: "hidden",
                    }}
                  >
                    {item.title}
                  </div>

                  {item.meta ? (
                    <div
                      className="mt-1 text-[11px] font-medium uppercase tracking-[0.14em]"
                      style={{ color: theme.palette.textMuted }}
                    >
                      {item.meta}
                    </div>
                  ) : null}
                </div>
              </div>

              <div
                className="text-[13px] leading-5"
                style={{
                  color: theme.palette.textMuted,
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 3,
                  overflow: "hidden",
                }}
              >
                {item.summary}
              </div>
            </div>
          );

          if (!item.href) {
            return <div key={item.key}>{card}</div>;
          }

          return (
            <a
              key={item.key}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className="block transition hover:-translate-y-0.5"
              onClick={() => {
                void dispatchInteraction({
                  interaction: item.interaction,
                  payload: item.payload,
                });
              }}
            >
              {card}
            </a>
          );
        })}
      </div>
    </WidgetChrome>
  );
}
