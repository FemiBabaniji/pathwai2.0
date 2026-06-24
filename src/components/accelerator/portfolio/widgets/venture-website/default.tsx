"use client";

import type { ReactNode } from "react";
import { ArrowUpRight, Globe2 } from "lucide-react";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import type { VentureWebsiteRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { WidgetChrome } from "../../WidgetChrome";

export function VentureWebsiteDefault({
  widget,
  actions,
  controllerContext,
}: {
  widget: VentureWebsiteRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { founderPortalSurfaceValues, theme } = useAcceleratorPortalSkin();
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      surface="default"
      actions={actions}
      fillBody
    >
      {widget.defaultState.href ? (
        <div className="grid h-full">
          <a
            href={widget.defaultState.href}
            target="_blank"
            rel="noreferrer"
            style={{
              overflow: "hidden",
              borderRadius: founderPortalSurfaceValues.radius.innerCard,
              background: theme.palette.surface,
              border: `1px solid ${theme.border.subtle}`,
              display: "grid",
              gridTemplateRows: "42px minmax(0, 1fr)",
              height: "100%",
              minHeight: 0,
            }}
            onClick={() => {
              void dispatchInteraction({
                interaction: "venture_website_opened",
                payload: {
                  href: widget.defaultState.href,
                  domain: widget.defaultState.domain,
                },
              });
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 12px",
                background: "#FBFBF9",
                color: theme.palette.textSoft,
              }}
            >
              <span style={{ display: "flex", gap: 6 }}>
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      background: "rgba(24, 23, 20, 0.18)",
                    }}
                  />
                ))}
              </span>
              <div
                style={{
                  minWidth: 0,
                  flex: 1,
                  ...T.cardBody,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {widget.defaultState.domain ?? widget.defaultState.href}
              </div>
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-[12px] text-[#171715]"
                aria-hidden="true"
              >
                <ArrowUpRight size={15} />
              </span>
            </div>

            <div
              className="grid content-between gap-4 p-4"
              style={{
                background: theme.palette.surface,
                minHeight: 0,
                overflow: "hidden",
              }}
            >
              <div className="grid gap-3">
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 10,
                    color: theme.palette.textSoft,
                    ...T.monoLabel,
                  }}
                >
                  <span
                    style={{
                      display: "grid",
                      width: 30,
                      height: 30,
                      placeItems: "center",
                      borderRadius: 12,
                      background: "transparent",
                      border: `1px solid ${theme.border.subtle}`,
                      color: theme.palette.text,
                    }}
                  >
                    <Globe2 size={16} />
                  </span>
                  Company website
                </div>

                <div
                  style={{
                    maxWidth: "18ch",
                    color: theme.palette.text,
                    fontFamily: "var(--font-inter)",
                    fontSize: 17,
                    fontWeight: 600,
                    lineHeight: 1.24,
                    letterSpacing: "-0.03em",
                    display: "-webkit-box",
                    WebkitBoxOrient: "vertical",
                    WebkitLineClamp: 4,
                    overflow: "hidden",
                  }}
                >
                  {widget.defaultState.summary ?? "Visit the company site for the clearest public read on the product and positioning."}
                </div>
              </div>

              <div
                style={{
                  color: theme.palette.textMuted,
                  fontFamily: "var(--font-inter)",
                  fontSize: 13,
                  fontWeight: 400,
                  lineHeight: 1.6,
                  maxWidth: "26ch",
                  display: "-webkit-box",
                  WebkitBoxOrient: "vertical",
                  WebkitLineClamp: 2,
                  overflow: "hidden",
                }}
              >
                Open the live site for product details, traction signals, and current positioning.
              </div>
            </div>
          </a>
        </div>
      ) : (
        <div
          className="grid h-full place-items-center rounded-[16px] p-5 text-center text-sm leading-6"
          style={{
            borderRadius: founderPortalSurfaceValues.radius.innerCard,
            background: "transparent",
            border: `1px dashed ${theme.border.subtle}`,
            color: theme.palette.textMuted,
          }}
        >
          <div className="grid max-w-[24ch] gap-3">
            <div style={{ color: theme.palette.text, ...T.cardTitle, fontSize: 18 }}>
              No public website has been attached yet.
            </div>
            <div style={{ color: theme.palette.textMuted, ...T.cardBody }}>
              Add a company site to give visitors a stronger first look at the venture.
            </div>
          </div>
        </div>
      )}
    </WidgetChrome>
  );
}
