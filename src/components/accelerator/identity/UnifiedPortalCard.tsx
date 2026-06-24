"use client";

import type { CSSProperties, ReactNode } from "react";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  ArrowUpRight,
  CalendarDays,
  Camera,
  Globe2,
  Link2,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import type {
  AcceleratorUnifiedPortalCardModel,
  AcceleratorUnifiedPortalCardSocial,
} from "@/lib/accelerator/identity-card-model";
import {
  ACCELERATOR_IDENTITY_GRADIENT_OPTIONS,
  type AcceleratorIdentityToneKey,
} from "@/lib/accelerator/identity-card-tone";

function clampStyle(lines: number): CSSProperties {
  return {
    display: "-webkit-box",
    WebkitBoxOrient: "vertical",
    WebkitLineClamp: lines,
    overflow: "hidden",
  };
}

function refinedSocialLabel(social: AcceleratorUnifiedPortalCardSocial) {
  const rawLabel = social.label.trim();
  const isGeneric = /^social\s+\d+$/i.test(rawLabel) || /^founder profile$/i.test(rawLabel);

  if (!isGeneric) {
    return rawLabel;
  }

  if (social.kind === "linkedin") {
    return social.href.includes("/company/") ? "Company LinkedIn" : "Founder LinkedIn";
  }

  if (social.kind === "twitter") return "X";
  if (social.kind === "instagram") return "Instagram";
  if (social.kind === "link") return "Website";
  return "Profile";
}

type UnifiedPortalContactItem = NonNullable<AcceleratorUnifiedPortalCardModel["contactItems"]>[number];

function renderContactIcon(kind: UnifiedPortalContactItem["kind"]) {
  if (kind === "email") return <Mail size={14} />;
  if (kind === "phone") return <Phone size={14} />;
  if (kind === "schedule") return <CalendarDays size={14} />;
  if (kind === "website") return <Globe2 size={14} />;
  return <Link2 size={14} />;
}

function ContactCardRow({
  borderColor,
  item,
  tone,
}: {
  borderColor: string;
  item: UnifiedPortalContactItem;
  tone: AcceleratorUnifiedPortalCardModel["tone"];
}) {
  const content = (
    <>
      <span
        className="mt-0.5 inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full"
        style={{
          color: tone.actionText,
          background: "#FAFAF7",
          border: `1px solid ${borderColor}`,
        }}
      >
        {renderContactIcon(item.kind)}
      </span>
      <span className="min-w-0">
        <span
          className="block"
          style={{
            color: tone.softText,
            fontFamily: "var(--font-inter)",
            fontSize: 9,
            fontWeight: 600,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
          }}
        >
          {item.label}
        </span>
        <span
          className="mt-0.5 block break-words"
          style={{
            color: tone.text,
            fontFamily: "var(--font-inter)",
            fontSize: 12,
            fontWeight: 500,
            lineHeight: 1.38,
          }}
        >
          {item.value}
        </span>
      </span>
    </>
  );

  if (item.href) {
    return (
      <a
        href={item.href}
        target={item.href.startsWith("http") ? "_blank" : undefined}
        rel={item.href.startsWith("http") ? "noreferrer" : undefined}
        className="flex min-w-0 items-start gap-2.5 transition hover:opacity-85"
      >
        {content}
      </a>
    );
  }

  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {content}
    </div>
  );
}

function resolveQrValue(value: string) {
  if (typeof window === "undefined") return value;

  try {
    return new URL(value, window.location.origin).toString();
  } catch {
    return value;
  }
}

function PortalQrPreview({
  helper,
  href,
  label,
  tone,
  compact = false,
}: {
  compact?: boolean;
  helper: string | null;
  href: string | null;
  label: string;
  tone: AcceleratorUnifiedPortalCardModel["tone"];
}) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (!href) {
      return () => {
        cancelled = true;
      };
    }

    void QRCode.toDataURL(resolveQrValue(href), {
      margin: 1,
      width: compact ? 88 : 132,
      color: {
        dark: tone.actionText,
        light: "#00000000",
      },
    }).then((dataUrl) => {
      if (!cancelled) {
        setQrDataUrl(dataUrl);
      }
    }).catch(() => {
      if (!cancelled) {
        setQrDataUrl(null);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [compact, href, tone.actionText]);

  return (
    <div
      style={{
        display: "grid",
        gap: compact ? 10 : 12,
      }}
    >
      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
      color: tone.softText,
      fontFamily: "var(--font-waldenburgfh)",
      fontSize: 11,
          fontWeight: 700,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </div>

      <div
        style={{
          display: "grid",
          placeItems: "center",
          minHeight: compact ? 88 : 132,
          minWidth: compact ? 88 : 132,
          borderRadius: compact ? 18 : 22,
          background: "#FFFFFF",
        }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt="Portal QR code"
            style={{
              height: compact ? 88 : 132,
              width: compact ? 88 : 132,
            }}
          />
        ) : (
          <div
            style={{
              color: tone.softText,
              fontFamily: "var(--font-inter)",
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            QR ready
          </div>
        )}
      </div>

      {helper ? (
        <div
          style={{
            color: tone.muted,
            fontFamily: "var(--font-inter)",
            fontSize: 13,
            fontWeight: 400,
            lineHeight: 1.5,
          }}
        >
          {helper}
        </div>
      ) : null}
    </div>
  );
}

function BrandLockup({
  label,
  logoAlt,
  logoSrc,
  tone,
}: {
  label: string;
  logoAlt: string | null;
  logoSrc: string | null;
  tone: AcceleratorUnifiedPortalCardModel["tone"];
}) {
  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        minHeight: 34,
        borderRadius: 999,
        background: "#FFFFFF",
        padding: "6px 12px",
      }}
    >
      {logoSrc ? (
        <img
          src={logoSrc}
          alt={logoAlt ?? label}
          style={{
            height: 16,
            width: "auto",
          }}
        />
      ) : null}
      <span
        style={{
          color: tone.actionText,
          fontFamily: "var(--font-waldenburgfh)",
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
        }}
      >
        {label}
      </span>
    </div>
  );
}

function AvatarTile({
  card,
  disabled = false,
  onClick,
  radius,
  size,
  textSize,
}: {
  card: AcceleratorUnifiedPortalCardModel;
  disabled?: boolean;
  onClick?: () => void;
  radius: number;
  size: number;
  textSize: number;
}) {
  const content = card.imageUrl ? (
    <img
      src={card.imageUrl}
      alt={card.founderName}
      style={{
        height: "100%",
        width: "100%",
        objectFit: "cover",
      }}
    />
  ) : (
    <div
      style={{
        display: "grid",
        height: "100%",
        width: "100%",
        placeItems: "center",
        color: card.tone.avatarText,
        fontFamily: "var(--font-inter)",
        fontSize: textSize,
        fontWeight: 600,
        letterSpacing: "-0.05em",
      }}
    >
      {card.initials}
    </div>
  );

  const sharedStyle: CSSProperties = {
    height: size,
    width: size,
    flexShrink: 0,
    overflow: "hidden",
    position: "relative",
    borderRadius: radius,
    background: card.tone.avatarSurface,
  };

  if (!onClick) {
    return (
      <div style={sharedStyle}>
        {content}
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-label={`Update ${card.founderName}'s photo`}
      className="transition focus:outline-none focus:ring-2 focus:ring-[#111215]/10 disabled:cursor-wait disabled:opacity-70"
      style={{
        ...sharedStyle,
        cursor: disabled ? "wait" : "pointer",
      }}
    >
      {content}
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          right: size >= 72 ? 8 : 6,
          bottom: size >= 72 ? 8 : 6,
          display: "inline-flex",
          alignItems: "center",
          gap: size >= 72 ? 4 : 3,
          borderRadius: 999,
          background: "rgba(255,255,255,0.96)",
          color: card.tone.actionText,
          padding: size >= 72 ? "4px 7px" : "4px 6px",
          pointerEvents: "none",
        }}
      >
        <Camera size={size >= 72 ? 11 : 10} strokeWidth={2} />
        <span
          style={{
            fontFamily: "var(--font-inter)",
            fontSize: size >= 72 ? 10 : 9,
            fontWeight: 600,
            lineHeight: 1,
          }}
        >
          Edit
        </span>
      </span>
    </button>
  );
}

export function UnifiedPortalCard({
  avatarActionDisabled,
  card,
  density = "default",
  gradientActionDisabled,
  headerActions,
  onAvatarClick,
  onIdentityGradientChange,
  onSocialOpen,
  variant,
}: {
  avatarActionDisabled?: boolean;
  card: AcceleratorUnifiedPortalCardModel;
  density?: "default" | "compact";
  gradientActionDisabled?: boolean;
  headerActions?: ReactNode;
  onAvatarClick?: () => void;
  onIdentityGradientChange?: (toneKey: AcceleratorIdentityToneKey) => void;
  onSocialOpen?: (social: AcceleratorUnifiedPortalCardSocial) => void;
  variant: "widget" | "directory" | "wallet";
}) {
  const hairlineBorder = "rgba(17, 18, 21, 0.08)";
  const rootStyle: CSSProperties = {
    border: `1px solid ${variant === "widget" ? hairlineBorder : card.tone.shellBorder}`,
    background: variant === "widget" ? card.tone.widgetSurface : card.tone.shellSurface,
    color: card.tone.text,
    borderRadius: variant === "wallet" ? 24 : 24,
    boxShadow: "none",
  };
  const contactItems = card.contactItems ?? [];
  const contactQuickLinks = contactItems.filter((item) => item.kind === "website" || item.kind === "schedule");

  if (variant === "wallet") {
    return (
      <article
        className="grid gap-4 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center"
        style={rootStyle}
      >
        <AvatarTile
          card={card}
          radius={18}
          size={64}
          textSize={28}
        />

        <div className="min-w-0">
          <BrandLockup
            label={card.brandLabel}
            logoAlt={card.logoAlt}
            logoSrc={card.logoSrc}
            tone={card.tone}
          />
          <div
            className="mt-3 truncate"
            style={{
              color: card.tone.text,
              fontFamily: "var(--font-inter)",
              fontSize: 24,
              fontWeight: 600,
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
            }}
          >
            {card.founderName}
          </div>
          <div
            className="mt-1 truncate"
            style={{
              color: card.tone.muted,
              fontFamily: "var(--font-inter)",
              fontSize: 14,
              fontWeight: 500,
              lineHeight: 1.5,
            }}
          >
            {card.title}
          </div>
        </div>

        {card.portalAccess.qrValue ? (
          <PortalQrPreview
            compact
            helper={null}
            href={card.portalAccess.qrValue}
            label={card.portalAccess.label}
            tone={card.tone}
          />
        ) : null}
      </article>
    );
  }

  if (variant === "directory") {
    const isCompact = density === "compact";
    const visibleContextChips = isCompact ? card.contextChips.slice(0, 4) : card.contextChips;

    return (
      <article
        className={isCompact ? "flex h-full flex-col p-4" : "flex h-full flex-col p-4 sm:p-5"}
        style={{
          ...rootStyle,
          border: "none",
          fontFamily: "var(--font-inter)",
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <BrandLockup
            label={card.brandLabel}
            logoAlt={card.logoAlt}
            logoSrc={card.logoSrc}
            tone={card.tone}
          />

          {card.statusLabel ? (
            <span
              className="inline-flex shrink-0 rounded-full px-3 py-1"
              style={{
                background: card.tone.chipSurface,
                color: card.tone.chipText,
                fontFamily: "var(--font-inter)",
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              {card.statusLabel}
            </span>
          ) : null}
        </div>

        <div className="mt-4 flex items-start gap-3">
          <AvatarTile
            card={card}
            radius={isCompact ? 16 : 18}
            size={isCompact ? 48 : 54}
            textSize={isCompact ? 18 : 20}
          />

          <div className="min-w-0">
            <div
              className="truncate"
              style={{
                color: card.tone.text,
                fontFamily: "var(--font-inter)",
                fontSize: isCompact ? 20 : 24,
                fontWeight: 600,
                letterSpacing: "-0.04em",
                lineHeight: 1.04,
              }}
            >
              {card.founderName}
            </div>
            <div
              className="truncate"
              style={{
                marginTop: isCompact ? 4 : 6,
                color: card.tone.muted,
                fontFamily: "var(--font-inter)",
                fontSize: isCompact ? 13 : 14,
                fontWeight: 500,
                lineHeight: 1.5,
              }}
            >
              {card.title}
            </div>
          </div>
        </div>

        {card.startupName ? (
          <div
            className={isCompact ? "mt-4" : "mt-5"}
            style={{
              color: card.tone.softText,
              fontFamily: "var(--font-waldenburgfh)",
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
            }}
          >
            {card.startupName}
          </div>
        ) : null}

        {card.summary ? (
          <p
            className={isCompact ? "mt-3 text-[13px] leading-6" : "mt-3 text-[14px] leading-6"}
            style={{
              ...clampStyle(isCompact ? 3 : 4),
              color: card.tone.text,
              fontFamily: "var(--font-inter)",
              lineHeight: 1.55,
            }}
          >
            {card.summary}
          </p>
        ) : null}

        {visibleContextChips.length > 0 ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {visibleContextChips.map((chip) => (
              <span
                key={chip}
                className="rounded-full px-3 py-1"
                style={{
                  background: card.tone.chipSurface,
                  color: card.tone.chipText,
                  fontFamily: "var(--font-inter)",
                  fontSize: isCompact ? 11 : 12,
                  fontWeight: 600,
                }}
              >
                {chip}
              </span>
            ))}
          </div>
        ) : null}

        {card.detailHighlight ? (
          <div
            className="mt-4 rounded-[22px] p-4"
            style={{
              background: card.tone.panelSurface,
            }}
          >
            <div
              style={{
                color: card.tone.softText,
                fontFamily: "var(--font-waldenburgfh)",
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: "0.16em",
                textTransform: "uppercase",
              }}
            >
              {card.detailHighlight.label}
            </div>
            <p
              className={isCompact ? "mt-2 text-[13px] leading-6" : "mt-2 text-[14px] leading-6"}
              style={{
                ...clampStyle(isCompact ? 2 : 3),
                color: card.tone.text,
                fontFamily: "var(--font-inter)",
                lineHeight: 1.55,
              }}
            >
              {card.detailHighlight.body}
            </p>
          </div>
        ) : null}

        {card.footerMeta.length > 0 ? (
          <div
            className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2"
            style={{
              color: card.tone.muted,
              fontFamily: "var(--font-inter)",
              fontSize: isCompact ? 11 : 12,
              fontWeight: 500,
            }}
          >
            {card.footerMeta.map((meta) => (
              <span key={meta}>{meta}</span>
            ))}
          </div>
        ) : null}

        {card.actions.length > 0 ? (
          <div className={isCompact ? "mt-auto flex flex-wrap gap-2 pt-4" : "mt-auto flex flex-wrap gap-2 pt-5"}>
            {card.actions.map((action) => (
              <a
                key={`${action.kind}:${action.href}`}
                href={action.href}
                target={action.external ? "_blank" : undefined}
                rel={action.external ? "noreferrer" : undefined}
                className={isCompact ? "inline-flex items-center gap-2 rounded-full px-3 py-2 transition hover:opacity-90" : "inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 transition hover:opacity-90"}
                style={{
                  background: action.kind === "portal" ? card.tone.text : card.tone.actionSurface,
                  color: action.kind === "portal" ? "#FFFFFF" : card.tone.actionText,
                  fontFamily: "var(--font-inter)",
                  fontSize: isCompact ? 12 : 13,
                  fontWeight: 600,
                }}
              >
                {action.label}
                <ArrowUpRight size={14} />
              </a>
            ))}
          </div>
        ) : null}
      </article>
    );
  }

  return (
    <article className="overflow-hidden p-3.5 sm:p-4" style={rootStyle}>
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <BrandLockup
          label={card.brandLabel}
          logoAlt={card.logoAlt}
          logoSrc={card.logoSrc}
          tone={card.tone}
        />

        <div className="flex flex-wrap items-center justify-end gap-2">
          {card.statusLabel ? (
            <span
              className="inline-flex rounded-full px-2.5 py-1"
              style={{
                border: `1px solid ${card.tone.chipBorder}`,
                background: card.tone.chipSurface,
                color: card.tone.chipText,
                fontFamily: "var(--font-inter)",
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              {card.statusLabel}
            </span>
          ) : null}
          {onIdentityGradientChange ? (
            <div className="inline-flex items-center gap-1 rounded-full border px-1.5 py-1" style={{ borderColor: hairlineBorder }}>
              {ACCELERATOR_IDENTITY_GRADIENT_OPTIONS.map((option) => {
                const selected = option.key === card.identityGradientKey;

                return (
                  <button
                    key={option.key}
                    type="button"
                    aria-label={`Choose ${option.label} identity fill`}
                    disabled={gradientActionDisabled}
                    onClick={() => onIdentityGradientChange(option.key)}
                    className="transition hover:scale-[1.04] disabled:cursor-wait disabled:opacity-70"
                    style={{
                      height: 16,
                      width: 16,
                      borderRadius: 999,
                      background: option.widgetSurface,
                      border: selected ? "2px solid #111215" : `1px solid ${hairlineBorder}`,
                      boxShadow: selected ? "0 0 0 2px rgba(255,255,255,0.96)" : "none",
                    }}
                  />
                );
              })}
            </div>
          ) : null}
          {headerActions}
        </div>
      </div>

      <div className="mt-2.5 grid gap-3">
        <div className="grid gap-2.5 sm:grid-cols-[56px_minmax(0,1fr)]">
          <div className="flex flex-col items-center gap-2 sm:items-start">
            <AvatarTile
              card={card}
              disabled={avatarActionDisabled}
              onClick={onAvatarClick}
              radius={16}
              size={56}
              textSize={22}
            />
            {onAvatarClick ? (
              <div
                style={{
                  color: card.tone.muted,
                  fontFamily: "var(--font-inter)",
                  fontSize: 10,
                  fontWeight: 500,
                  lineHeight: 1.4,
                  textAlign: "center",
                }}
              >
                Click avatar to change photo
              </div>
            ) : null}
          </div>

          <div className="min-w-0">
            <h3
              style={{
                color: card.tone.text,
                fontFamily: "var(--font-inter)",
                fontSize: "clamp(20px, 1.8vw, 27px)",
                fontWeight: 600,
                letterSpacing: "-0.04em",
                lineHeight: 1.02,
              }}
            >
              {card.founderName}
            </h3>

            <div
              className="mt-1.5"
              style={{
                color: card.tone.text,
                fontFamily: "var(--font-inter)",
                fontSize: 13,
                fontWeight: 500,
                lineHeight: 1.4,
              }}
            >
              {card.title}
            </div>

            {card.location ? (
              <div
                className="mt-2 inline-flex items-center gap-1.5"
                style={{
                  color: card.tone.muted,
                  fontFamily: "var(--font-inter)",
                  fontSize: 12,
                  fontWeight: 500,
                  lineHeight: 1.5,
                }}
              >
                <MapPin size={14} color={card.tone.actionText} />
                {card.location}
              </div>
            ) : null}

            {card.summary ? (
              <p
                className="mt-2"
                style={{
                  ...clampStyle(3),
                  color: card.tone.muted,
                  fontFamily: "var(--font-inter)",
                  fontSize: 13,
                  fontWeight: 400,
                  lineHeight: 1.46,
                }}
              >
                {card.summary}
              </p>
            ) : null}
          </div>
        </div>

        {contactItems.length > 0 ? (
          <div
            style={{
              borderTop: `1px solid ${hairlineBorder}`,
              paddingTop: 12,
            }}
          >
            <div
              style={{
                color: card.tone.softText,
                fontFamily: "var(--font-waldenburgfh)",
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              Contact
            </div>

            <div className="mt-2.5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {contactItems.slice(0, 4).map((item) => (
                <ContactCardRow
                  key={`${item.kind}:${item.value}`}
                  borderColor={hairlineBorder}
                  item={item}
                  tone={card.tone}
                />
              ))}
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {card.actions.map((action) => (
                <a
                  key={`${action.kind}:${action.href}`}
                  href={action.href}
                  target={action.external ? "_blank" : undefined}
                  rel={action.external ? "noreferrer" : undefined}
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 transition hover:opacity-90"
                  style={{
                    background: "transparent",
                    border: `1px solid ${hairlineBorder}`,
                    color: card.tone.actionText,
                    fontFamily: "var(--font-inter)",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {action.label}
                  <ArrowUpRight size={14} />
                </a>
              ))}
              {contactQuickLinks
                .filter((item) => !card.actions.some((action) => action.href === item.href))
                .map((item) => (
                  <a
                    key={`${item.kind}:${item.href}`}
                    href={item.href ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 transition hover:opacity-90"
                    style={{
                      background: "transparent",
                      border: `1px solid ${hairlineBorder}`,
                      color: card.tone.actionText,
                      fontFamily: "var(--font-inter)",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {item.label}
                    <ArrowUpRight size={14} />
                  </a>
                ))}
            </div>
          </div>
        ) : card.portalAccess.href ? (
          <div
            style={{
              borderTop: `1px solid ${hairlineBorder}`,
              paddingTop: 12,
            }}
          >
            <PortalQrPreview
              helper={card.portalAccess.helper}
              href={card.portalAccess.qrValue}
              label={card.portalAccess.label}
              tone={card.tone}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              {card.actions.map((action) => (
                <a
                  key={`${action.kind}:${action.href}`}
                  href={action.href}
                  target={action.external ? "_blank" : undefined}
                  rel={action.external ? "noreferrer" : undefined}
                  className="inline-flex items-center gap-2 rounded-full px-3.5 py-2.5 transition hover:opacity-90"
                  style={{
                    background: "transparent",
                    border: `1px solid ${hairlineBorder}`,
                    color: card.tone.actionText,
                    fontFamily: "var(--font-inter)",
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {action.label}
                  <ArrowUpRight size={14} />
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      {card.heroMetrics.length > 0 ? (
        <div
          className="mt-2.5 grid overflow-hidden rounded-[15px] border sm:grid-cols-3"
          style={{
            borderColor: hairlineBorder,
          }}
        >
          {card.heroMetrics.map((metric, index) => (
            <div
              key={metric.label}
              style={{
                background: "transparent",
                padding: "10px 12px",
                borderLeft: index > 0 ? `1px solid ${hairlineBorder}` : "none",
              }}
            >
              <div
                style={{
                  color: card.tone.softText,
                  fontFamily: "var(--font-waldenburgfh)",
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  textTransform: "uppercase",
                }}
              >
                {metric.label}
              </div>
              <div
                className="mt-1.5"
                style={{
                  color: card.tone.text,
                  fontFamily: "var(--font-inter)",
                  fontSize: 16,
                  fontWeight: 600,
                  letterSpacing: "-0.04em",
                  lineHeight: 1.05,
                }}
              >
                {metric.value}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {card.socials.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {card.socials.map((social) => (
            <a
              key={`${social.kind}:${social.href}`}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center rounded-full px-3 py-2 transition hover:opacity-90"
              style={{
                background: "transparent",
                border: `1px solid ${hairlineBorder}`,
                color: card.tone.actionText,
                fontFamily: "var(--font-inter)",
                fontSize: 12,
                fontWeight: 600,
              }}
              onClick={() => onSocialOpen?.(social)}
            >
              {refinedSocialLabel(social)}
            </a>
          ))}
        </div>
      ) : null}
    </article>
  );
}
