"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  ChevronRight,
  Instagram,
  Linkedin,
  Link2,
  MapPin,
  Share2,
  Twitter,
} from "lucide-react";
import type { FounderIdentityRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useAcceleratorPortalSkin } from "@/components/accelerator/shell/accelerator-portal-skin";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { WidgetChrome } from "../../WidgetChrome";
const clampTwoLines: CSSProperties = {
  display: "-webkit-box",
  WebkitBoxOrient: "vertical",
  WebkitLineClamp: 2,
  overflow: "hidden",
};

function renderSocialIcon(kind: FounderIdentityRenderEntry["defaultState"]["socials"][number]["kind"]) {
  if (kind === "linkedin") return <Linkedin size={18} strokeWidth={1.9} />;
  if (kind === "instagram") return <Instagram size={18} strokeWidth={1.9} />;
  if (kind === "twitter") return <Twitter size={18} strokeWidth={1.9} />;
  if (kind === "link") return <Share2 size={18} strokeWidth={1.9} />;
  return <Link2 size={18} strokeWidth={1.9} />;
}

export function FounderIdentityDefault({
  widget,
  actions,
  controllerContext,
}: {
  widget: FounderIdentityRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
}) {
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const { brandLogoAlt, brandLogoSrc, theme } = useAcceleratorPortalSkin();
  const socials = widget.defaultState.socials.slice(0, 3);
  const hasSocials = socials.length > 0;
  const tenantLogoSrc = widget.defaultState.tenantLogoUrl ?? brandLogoSrc;

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      surface="default"
      headerless
      cardStyle={{ padding: 0 }}
    >
      <div className="grid gap-3 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div
            className="text-[10px] font-semibold uppercase tracking-[0.2em]"
            style={{ color: theme.palette.textSoft }}
          >
            {widget.defaultState.eyebrow}
          </div>

          {actions ? (
            <div className="flex items-center gap-2">{actions}</div>
          ) : null}
        </div>

        <div className={hasSocials ? "grid gap-4 xl:grid-cols-[minmax(0,1fr)_280px] xl:items-start xl:gap-5" : "grid gap-4"}>
          <div className="min-w-0">
            <div className="grid gap-4 sm:grid-cols-[76px_minmax(0,1fr)] sm:gap-4">
              <div className="flex justify-start">
                <div
                  className="h-[72px] w-[72px] overflow-hidden rounded-[18px] sm:h-[76px] sm:w-[76px]"
                  style={{
                    border: `1px solid ${theme.border.subtle}`,
                    background: theme.palette.surfaceMuted,
                  }}
                >
                  {widget.defaultState.imageUrl ? (
                    <img
                      src={widget.defaultState.imageUrl}
                      alt={widget.defaultState.founderName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        width: "100%",
                        height: "100%",
                        placeItems: "center",
                        background: theme.palette.surfaceDark,
                        color: theme.palette.surfaceSoft,
                        fontFamily: "var(--font-inter)",
                        fontSize: "clamp(22px, 1.8vw, 30px)",
                        fontWeight: 500,
                        letterSpacing: "-0.06em",
                      }}
                    >
                      {widget.defaultState.initials}
                    </div>
                  )}
                </div>
              </div>

              <div className="min-w-0 self-center pt-0.5">
                <h2
                  style={{
                    color: theme.palette.text,
                    fontFamily: "var(--font-inter)",
                    fontSize: "clamp(28px, 2.1vw, 36px)",
                    fontWeight: 600,
                    letterSpacing: "-0.045em",
                    lineHeight: 1.02,
                  }}
                >
                  {widget.defaultState.founderName}
                </h2>

                <div
                  className="mt-1.5"
                  style={{
                    color: theme.palette.textMuted,
                    fontFamily: "var(--font-inter)",
                    fontSize: "15px",
                    fontWeight: 400,
                    lineHeight: 1.32,
                    letterSpacing: "-0.015em",
                  }}
                >
                  {widget.defaultState.founderTitle}
                </div>

                {widget.defaultState.location ? (
                  <div
                    className="mt-2.5 inline-flex items-center gap-1.5"
                    style={{
                      color: theme.palette.textMuted,
                      fontFamily: "var(--font-inter)",
                      fontSize: "14px",
                      fontWeight: 400,
                      lineHeight: 1.3,
                    }}
                  >
                    <MapPin size={14} strokeWidth={1.9} color={theme.palette.text} />
                    <span>{widget.defaultState.location}</span>
                  </div>
                ) : null}
              </div>
            </div>

            {widget.defaultState.summary ? (
              <p
                className="mt-3 max-w-[38ch]"
                style={{
                  color: theme.palette.textMuted,
                  fontFamily: "var(--font-inter)",
                  fontSize: "14px",
                  fontWeight: 400,
                  lineHeight: 1.45,
                  letterSpacing: "-0.01em",
                  ...clampTwoLines,
                }}
              >
                {widget.defaultState.summary}
              </p>
            ) : null}

            {!hasSocials && (widget.defaultState.cohort || tenantLogoSrc) ? (
              <div
                className="mt-5 border-t pt-5"
                style={{ borderColor: theme.border.subtle }}
              >
                {widget.defaultState.cohort ? (
                  <div
                    className="text-[10px] font-medium uppercase tracking-[0.2em] sm:text-[11px]"
                    style={{ color: theme.palette.textSoft }}
                  >
                    {widget.defaultState.cohort}
                  </div>
                ) : null}

                {tenantLogoSrc ? (
                  <img
                    src={tenantLogoSrc}
                    alt={brandLogoAlt}
                    className="mt-4 h-auto w-[210px] max-w-full sm:w-[250px]"
                  />
                ) : null}
              </div>
            ) : null}
          </div>

          {hasSocials ? (
            <div
              className="self-start border-t pt-4 xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0"
              style={{ borderColor: theme.border.subtle }}
            >
              {(widget.defaultState.cohort || tenantLogoSrc) ? (
                <div
                  className="border-b pb-3"
                  style={{ borderColor: theme.border.subtle }}
                >
                  {widget.defaultState.cohort ? (
                    <div
                      className="text-[10px] font-semibold uppercase tracking-[0.24em]"
                      style={{ color: theme.palette.textSoft }}
                    >
                      {widget.defaultState.cohort}
                    </div>
                  ) : null}

                  {tenantLogoSrc ? (
                    <img
                      src={tenantLogoSrc}
                      alt={brandLogoAlt}
                      className="mt-2.5 h-auto w-[170px] max-w-full"
                    />
                  ) : null}
                </div>
              ) : null}

              <div
                className="grid divide-y pt-2.5"
                style={{ borderColor: theme.border.subtle }}
              >
                {socials.map((social) => (
                  <a
                    key={`${social.kind}:${social.href}`}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex min-w-0 items-center gap-3 py-2.5 transition"
                    onClick={() => {
                      void dispatchInteraction({
                        interaction: "social_opened",
                        payload: {
                          kind: social.kind,
                          label: social.label,
                          href: social.href,
                        },
                      });
                    }}
                  >
                    <span
                      className="inline-flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full border"
                      style={{
                        borderColor: theme.border.subtle,
                        background: theme.palette.surface,
                        color: theme.palette.text,
                      }}
                    >
                      {renderSocialIcon(social.kind)}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span
                        className="block truncate"
                        style={{
                          color: theme.palette.text,
                          fontFamily: "var(--font-inter)",
                          fontSize: "15px",
                          fontWeight: 500,
                          lineHeight: 1.2,
                        }}
                      >
                        {social.label}
                      </span>
                    </span>

                    <span
                      className="inline-flex shrink-0 items-center justify-center"
                      style={{ color: theme.palette.textMuted }}
                      aria-hidden="true"
                    >
                      <ChevronRight size={14} strokeWidth={1.8} />
                    </span>
                  </a>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </WidgetChrome>
  );
}
