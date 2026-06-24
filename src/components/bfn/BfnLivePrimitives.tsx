"use client";

import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  CSSProperties,
  ReactNode,
} from "react";
import { BFN_SETTINGS_TOKENS } from "@/components/dashboard/accelerator/settings/BfnSettingsUi";

export type BfnFrameTone = "surface" | "soft" | "muted" | "accentSoft";
export type BfnTagTone = "accent" | "success" | "warning" | "neutral";
export type BfnButtonColorway = "accent" | "surface" | "dark" | "inverse";
export type BfnButtonSize = "compact" | "default" | "prominent";

export const bfnLiveTheme = {
  palette: {
    text: "var(--color-bfn-ink)",
    textMuted: "var(--color-bfn-ink-2)",
    textSoft: "var(--color-bfn-ink-3)",
    surface: "var(--color-bfn-surface)",
    surfaceSoft: "var(--color-bfn-surface-alt)",
    surfaceMuted: "var(--color-bfn-surface-hover)",
    accentSoft: "var(--color-bfn-accent-soft)",
    sage: "var(--color-bfn-ok)",
  },
  border: {
    subtle: "var(--color-bfn-line)",
    strong: "var(--color-bfn-line-2)",
  },
  radius: {
    control: 6,
    panel: 10,
  },
} as const;

export const bfnLiveTypographyTokens = {
  sectionEyebrow: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 11.5,
    fontWeight: 500,
    lineHeight: 1.2,
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
  sectionTitle: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: "clamp(2rem, 4vw, 3rem)",
    fontWeight: 500,
    lineHeight: 1.02,
    letterSpacing: "-0.03em",
  },
  sectionBody: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 14,
    fontWeight: 400,
    lineHeight: 1.65,
    letterSpacing: "-0.01em",
  },
  cardTitle: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 17,
    fontWeight: 500,
    lineHeight: 1.2,
    letterSpacing: "-0.015em",
  },
  cardBody: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 13,
    fontWeight: 400,
    lineHeight: 1.6,
    letterSpacing: "-0.01em",
  },
  pageSummary: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 12.5,
    fontWeight: 400,
    lineHeight: 1.6,
  },
  buttonLabel: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 13,
    fontWeight: 450,
    lineHeight: 1.15,
    letterSpacing: "-0.005em",
  },
  monoLabel: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 10.5,
    fontWeight: 500,
    lineHeight: 1.2,
    letterSpacing: "0.05em",
    textTransform: "uppercase",
  },
  pillLabel: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 11,
    fontWeight: 500,
    lineHeight: 1.15,
    letterSpacing: "0.03em",
    textTransform: "uppercase",
  },
  brandMeta: {
    fontFamily: "var(--font-bfn-sans)",
    fontSize: 12,
    fontWeight: 400,
    lineHeight: 1.45,
  },
} as const;

function resolveFrameTone(tone: BfnFrameTone): CSSProperties {
  switch (tone) {
    case "soft":
      return {
        background: "var(--color-bfn-surface-alt)",
        borderColor: "var(--color-bfn-line)",
      };
    case "muted":
      return {
        background: "var(--color-bfn-surface-hover)",
        borderColor: "var(--color-bfn-line)",
      };
    case "accentSoft":
      return {
        background: "var(--color-bfn-accent-soft)",
        borderColor: "rgba(47, 93, 215, 0.14)",
      };
    default:
      return {
        background: "var(--color-bfn-surface)",
        borderColor: "var(--color-bfn-line)",
      };
  }
}

export function BfnFrame(props: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  theme?: typeof bfnLiveTheme;
  tone?: BfnFrameTone;
}) {
  const tone = props.tone ?? "surface";
  void props.theme;
  return (
    <div
      className={props.className}
      style={{
        ...BFN_SETTINGS_TOKENS,
        border: "1px solid",
        borderRadius: bfnLiveTheme.radius.panel,
        boxShadow: "0 1px 0 rgba(27,27,24,0.02)",
        ...resolveFrameTone(tone),
        ...props.style,
      }}
    >
      {props.children}
    </div>
  );
}

export function BfnTag(props: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  theme?: typeof bfnLiveTheme;
  tone?: BfnTagTone;
}) {
  void props.theme;
  let background = "var(--color-bfn-surface-alt)";
  let borderColor = "var(--color-bfn-line)";
  let color = "var(--color-bfn-ink-2)";

  if (props.tone === "accent") {
    background = "var(--color-bfn-accent-soft)";
    borderColor = "rgba(47, 93, 215, 0.12)";
    color = "var(--color-bfn-accent)";
  } else if (props.tone === "success") {
    background = "var(--color-bfn-ok-soft)";
    borderColor = "rgba(31, 122, 77, 0.14)";
    color = "var(--color-bfn-ok)";
  } else if (props.tone === "warning") {
    background = "var(--color-bfn-warn-soft)";
    borderColor = "rgba(176, 115, 0, 0.16)";
    color = "var(--color-bfn-warn)";
  }

  return (
    <span
      className={props.className}
      style={{
        ...BFN_SETTINGS_TOKENS,
        display: "inline-flex",
        alignItems: "center",
        minHeight: 26,
        padding: "0 10px",
        borderRadius: 999,
        border: "1px solid",
        background,
        borderColor,
        color,
        ...bfnLiveTypographyTokens.pillLabel,
        ...props.style,
      }}
    >
      {props.children}
    </span>
  );
}

export function BfnKicker(props: {
  className?: string;
  detail?: string;
  detailStyle?: CSSProperties;
  label: string;
  labelStyle?: CSSProperties;
  style?: CSSProperties;
  theme?: typeof bfnLiveTheme;
}) {
  void props.theme;
  return (
    <div className={props.className} style={{ display: "grid", gap: 8, ...props.style }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span
          style={{
            width: 22,
            height: 1,
            background: "var(--color-bfn-line-2)",
          }}
        />
        <span
          style={{
            color: "var(--color-bfn-ink-3)",
            ...bfnLiveTypographyTokens.sectionEyebrow,
            ...props.labelStyle,
          }}
        >
          {props.label}
        </span>
      </div>
      {props.detail ? (
        <div
          style={{
            color: "var(--color-bfn-ink)",
            ...bfnLiveTypographyTokens.cardTitle,
            ...props.detailStyle,
          }}
        >
          {props.detail}
        </div>
      ) : null}
    </div>
  );
}

function resolveButtonStyles(colorway: BfnButtonColorway, size: BfnButtonSize): CSSProperties {
  const sizeStyles: Record<BfnButtonSize, CSSProperties> = {
    compact: { minHeight: 30, padding: "0 12px", borderRadius: 6 },
    default: { minHeight: 34, padding: "0 14px", borderRadius: 6 },
    prominent: { minHeight: 40, padding: "0 16px", borderRadius: 8 },
  };

  const colorStyles: Record<BfnButtonColorway, CSSProperties> = {
    accent: {
      background: "var(--color-bfn-ink)",
      borderColor: "var(--color-bfn-ink)",
      color: "#ffffff",
    },
    dark: {
      background: "var(--color-bfn-ink)",
      borderColor: "var(--color-bfn-ink)",
      color: "#ffffff",
    },
    inverse: {
      background: "var(--color-bfn-surface)",
      borderColor: "var(--color-bfn-line-2)",
      color: "var(--color-bfn-ink)",
    },
    surface: {
      background: "var(--color-bfn-surface)",
      borderColor: "var(--color-bfn-line-2)",
      color: "var(--color-bfn-ink-2)",
    },
  };

  return {
    ...sizeStyles[size],
    ...colorStyles[colorway],
  };
}

type BfnButtonBaseProps = {
  block?: boolean;
  children: ReactNode;
  className?: string;
  colorway?: BfnButtonColorway;
  leading?: ReactNode;
  size?: BfnButtonSize;
  style?: CSSProperties;
  theme?: typeof bfnLiveTheme;
  trailing?: ReactNode;
};

type BfnButtonAsButton = BfnButtonBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color" | "size" | "style"> & {
    href?: undefined;
  };

type BfnButtonAsLink = BfnButtonBaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "color" | "size" | "style"> & {
    href: string;
  };

export function BfnButton(props: BfnButtonAsButton | BfnButtonAsLink) {
  const {
    block = false,
    children,
    className,
    colorway = "accent",
    leading,
    size = "default",
    style,
    theme,
    trailing,
  } = props;
  void theme;

  const sharedStyle: CSSProperties = {
    ...BFN_SETTINGS_TOKENS,
    ...resolveButtonStyles(colorway, size),
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    width: block ? "100%" : undefined,
    border: "1px solid",
    textDecoration: "none",
    boxShadow: "0 1px 0 rgba(27,27,24,0.02)",
    transition: "background 160ms ease, border-color 160ms ease, color 160ms ease",
    ...bfnLiveTypographyTokens.buttonLabel,
    ...style,
  };

  const content = (
    <>
      {leading}
      {children}
      {trailing}
    </>
  );

  if ("href" in props && props.href) {
    const {
      block: _block,
      children: _children,
      colorway: _colorway,
      leading: _leading,
      size: _size,
      style: _style,
      theme: _theme,
      trailing: _trailing,
      ...anchorProps
    } = props;
    void _block;
    void _children;
    void _colorway;
    void _leading;
    void _size;
    void _style;
    void _theme;
    void _trailing;
    return (
      <a className={className} style={sharedStyle} {...anchorProps}>
        {content}
      </a>
    );
  }

  const {
    block: _block,
    children: _children,
    colorway: _colorway,
    leading: _leading,
    size: _size,
    style: _style,
    theme: _theme,
    trailing: _trailing,
    type = "button",
    ...buttonProps
  } = props as BfnButtonAsButton;
  void _block;
  void _children;
  void _colorway;
  void _leading;
  void _size;
  void _style;
  void _theme;
  void _trailing;
  return (
    <button className={className} style={sharedStyle} type={type} {...buttonProps}>
      {content}
    </button>
  );
}
