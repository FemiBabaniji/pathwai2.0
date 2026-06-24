import Link from "next/link";
import { Search } from "lucide-react";
import type {
  AnchorHTMLAttributes,
  ButtonHTMLAttributes,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import {
  getPathwaiButtonStyles,
  getPathwaiFrameStyles,
  getPathwaiTagStyles,
  pathwaiStyle,
  type PathwaiButtonColorway,
  type PathwaiButtonSize,
  type PathwaiDensity,
  type PathwaiFrameTone,
  type PathwaiStyle,
  type PathwaiTagTone,
} from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";
import { isInternalHref } from "@/lib/navigation/internal-href";

type PathwaiFrameProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  tone?: PathwaiFrameTone;
};

type PathwaiFieldTone = "surface" | "soft" | "muted";
type PathwaiEmptyStateTone = PathwaiFrameTone | "open";

function readDensityToken(theme: PathwaiStyle, density: PathwaiDensity) {
  return theme.density[density];
}

function readFieldBackground(theme: PathwaiStyle, tone: PathwaiFieldTone) {
  if (tone === "muted") return theme.palette.surfaceMuted;
  if (tone === "soft") return theme.palette.surfaceSoft;
  return theme.palette.surface;
}

function stripInternalProps<T extends Record<string, unknown>>(value: T, keys: readonly string[]) {
  const next = { ...value };

  for (const key of keys) {
    delete next[key];
  }

  return next;
}

export function getPathwaiFieldStyles(args: {
  density?: PathwaiDensity;
  multiline?: boolean;
  theme?: PathwaiStyle;
  tone?: PathwaiFieldTone;
} = {}): CSSProperties {
  const {
    density = "comfortable",
    multiline = false,
    theme = pathwaiStyle,
    tone = "surface",
  } = args;
  const resolvedDensity = readDensityToken(theme, density);

  return {
    width: "100%",
    minHeight: multiline ? undefined : theme.control.inputMinHeight,
    borderRadius: theme.radius.control,
    border: `1px solid ${theme.divider.subtle}`,
    background: readFieldBackground(theme, tone),
    boxShadow: theme.shadow.hairlineInset,
    color: theme.palette.text,
    padding: `${resolvedDensity.paddingY}px ${resolvedDensity.paddingX}px`,
    ...T.pageSummary,
    outline: "none",
    transition: "border-color 160ms ease, box-shadow 160ms ease, background 160ms ease",
  };
}

export function PathwaiFrame({
  children,
  className,
  style,
  theme = pathwaiStyle,
  tone = "surface",
}: PathwaiFrameProps) {
  return (
    <div className={className} style={{ ...getPathwaiFrameStyles(tone, theme), ...style }}>
      {children}
    </div>
  );
}

type PathwaiTagProps = {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  tone?: PathwaiTagTone;
};

export function PathwaiTag({
  children,
  className,
  style,
  theme = pathwaiStyle,
  tone = "accent",
}: PathwaiTagProps) {
  return (
    <span
      className={className}
      style={{
        ...getPathwaiTagStyles(tone, theme),
        ...T.pillLabel,
        ...style,
      }}
    >
      {children}
    </span>
  );
}

type PathwaiKickerProps = {
  className?: string;
  detail?: string;
  detailStyle?: CSSProperties;
  label: string;
  labelStyle?: CSSProperties;
  style?: CSSProperties;
  theme?: PathwaiStyle;
};

export function PathwaiKicker({
  className,
  detail,
  detailStyle,
  label,
  labelStyle,
  style,
  theme = pathwaiStyle,
}: PathwaiKickerProps) {
  return (
    <div className={className} style={{ display: "grid", gap: 10, ...style }}>
      <div style={{ display: "flex", alignItems: "center", gap: theme.kicker.gap }}>
        <span
          style={{
            width: theme.kicker.lineWidth,
            height: 1,
            background: theme.kicker.lineColor,
          }}
        />
        <span
          style={{
            color: theme.palette.text,
            ...T.sectionEyebrow,
            ...labelStyle,
          }}
        >
          {label}
        </span>
      </div>
      {detail ? (
        <div
          style={{
            color: theme.palette.textSoft,
            ...T.cardBody,
            ...detailStyle,
          }}
        >
          {detail}
        </div>
      ) : null}
    </div>
  );
}

type PathwaiButtonBaseProps = {
  block?: boolean;
  children: ReactNode;
  className?: string;
  colorway?: PathwaiButtonColorway;
  justify?: CSSProperties["justifyContent"];
  leading?: ReactNode;
  size?: PathwaiButtonSize;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  trailing?: ReactNode;
};

type PathwaiButtonAsButton = PathwaiButtonBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color" | "size" | "style"> & {
    href?: undefined;
  };

type PathwaiButtonAsLink = PathwaiButtonBaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "color" | "size" | "style"> & {
    href: string;
  };

export function PathwaiButton(props: PathwaiButtonAsButton | PathwaiButtonAsLink) {
  const {
    block = false,
    children,
    className,
    colorway = "accent",
    justify = "center",
    leading,
    size = "default",
    style,
    theme = pathwaiStyle,
    trailing,
  } = props;

  const sharedStyle = {
    ...getPathwaiButtonStyles(colorway, size, theme),
    ...T.buttonLabel,
    justifyContent: justify,
    width: block ? "100%" : undefined,
    transition: "background 160ms ease, border-color 160ms ease, color 160ms ease",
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
    const anchorProps = stripInternalProps(props as PathwaiButtonAsLink, [
      "block",
      "children",
      "className",
      "colorway",
      "href",
      "justify",
      "leading",
      "size",
      "style",
      "theme",
      "trailing",
    ]);
    if (!anchorProps.download && isInternalHref(props.href)) {
      return (
        <Link href={props.href} className={className} style={sharedStyle} {...anchorProps}>
          {content}
        </Link>
      );
    }

    return (
      <a className={className} style={sharedStyle} {...anchorProps}>
        {content}
      </a>
    );
  }

  const buttonProps = stripInternalProps(props as PathwaiButtonAsButton, [
    "block",
    "children",
    "className",
    "colorway",
    "justify",
    "leading",
    "size",
    "style",
    "theme",
    "trailing",
  ]);
  return (
    <button
      className={className}
      type={(props as PathwaiButtonAsButton).type ?? "button"}
      style={sharedStyle}
      {...buttonProps}
    >
      {content}
    </button>
  );
}

type PathwaiButtonRowProps = {
  align?: CSSProperties["justifyContent"];
  children: ReactNode;
  className?: string;
  density?: PathwaiDensity;
  gap?: number;
  style?: CSSProperties;
  theme?: PathwaiStyle;
};

export function PathwaiButtonRow({
  align = "flex-start",
  children,
  className,
  density = "comfortable",
  gap,
  style,
  theme = pathwaiStyle,
}: PathwaiButtonRowProps) {
  const resolvedDensity = readDensityToken(theme, density);

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: align,
        gap: gap ?? resolvedDensity.gap,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function PathwaiInput(
  props: InputHTMLAttributes<HTMLInputElement> & {
    density?: PathwaiDensity;
    theme?: PathwaiStyle;
    tone?: PathwaiFieldTone;
  },
) {
  const {
    density = "comfortable",
    theme = pathwaiStyle,
    tone = "surface",
    ...inputProps
  } = props;

  return (
    <input
      {...inputProps}
      style={{
        ...getPathwaiFieldStyles({ density, theme, tone }),
        ...(inputProps.style ?? {}),
      }}
    />
  );
}

export function PathwaiTextarea(
  props: TextareaHTMLAttributes<HTMLTextAreaElement> & {
    density?: PathwaiDensity;
    theme?: PathwaiStyle;
    tone?: PathwaiFieldTone;
  },
) {
  const {
    density = "comfortable",
    theme = pathwaiStyle,
    tone = "surface",
    ...textareaProps
  } = props;

  return (
    <textarea
      {...textareaProps}
      style={{
        ...getPathwaiFieldStyles({ density, multiline: true, theme, tone }),
        resize: "vertical",
        ...(textareaProps.style ?? {}),
      }}
    />
  );
}

export function PathwaiSelect(
  props: SelectHTMLAttributes<HTMLSelectElement> & {
    density?: PathwaiDensity;
    theme?: PathwaiStyle;
    tone?: PathwaiFieldTone;
  },
) {
  const {
    density = "comfortable",
    theme = pathwaiStyle,
    tone = "surface",
    ...selectProps
  } = props;

  return (
    <select
      {...selectProps}
      style={{
        ...getPathwaiFieldStyles({ density, theme, tone }),
        ...(selectProps.style ?? {}),
      }}
    />
  );
}

type PathwaiPageContainerProps = {
  as?: "div" | "main" | "section";
  children: ReactNode;
  className?: string;
  density?: PathwaiDensity;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  width?: "content" | "page" | string;
};

export function PathwaiPageContainer({
  as = "div",
  children,
  className,
  density = "comfortable",
  style,
  theme = pathwaiStyle,
  width = "page",
}: PathwaiPageContainerProps) {
  const resolvedDensity = readDensityToken(theme, density);
  const Component = as;
  const maxWidth = width === "content"
    ? theme.layout.contentMaxWidth
    : width === "page"
      ? theme.layout.pageMaxWidth
      : width;

  return (
    <Component
      className={className}
      style={{
        width: "100%",
        maxWidth,
        marginInline: "auto",
        paddingInline: resolvedDensity.paddingX,
        ...style,
      }}
    >
      {children}
    </Component>
  );
}

type PathwaiPageHeaderProps = {
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
  density?: PathwaiDensity;
  eyebrow?: ReactNode;
  meta?: ReactNode;
  style?: CSSProperties;
  summary?: ReactNode;
  theme?: PathwaiStyle;
  title: ReactNode;
};

export function PathwaiPageHeader({
  actions,
  children,
  className,
  density = "comfortable",
  eyebrow,
  meta,
  style,
  summary,
  theme = pathwaiStyle,
  title,
}: PathwaiPageHeaderProps) {
  const resolvedDensity = readDensityToken(theme, density);

  return (
    <div
      className={className}
      style={{
        display: "grid",
        gap: theme.spacing.lg,
        ...style,
      }}
    >
      {eyebrow ? (
        <div style={{ color: theme.palette.textMuted, ...T.pageEyebrow }}>
          {eyebrow}
        </div>
      ) : null}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: resolvedDensity.gap,
        }}
      >
        <div
          style={{
            minWidth: 0,
            flex: "1 1 420px",
            display: "grid",
            gap: theme.spacing.sm,
          }}
        >
          <div style={{ color: theme.palette.text, ...T.pageTitle }}>
            {title}
          </div>
          {summary ? (
            <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
              {summary}
            </div>
          ) : null}
          {meta}
        </div>
        {actions ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: theme.spacing.xs }}>
            {actions}
          </div>
        ) : null}
      </div>
      {children}
    </div>
  );
}

type PathwaiSectionRuleProps = {
  className?: string;
  inset?: number | string;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  tone?: "subtle" | "strong" | "accent";
};

export function PathwaiSectionRule({
  className,
  inset = 0,
  style,
  theme = pathwaiStyle,
  tone = "subtle",
}: PathwaiSectionRuleProps) {
  const background = tone === "accent"
    ? theme.divider.accent
    : tone === "strong"
      ? theme.divider.strong
      : theme.divider.subtle;

  return (
    <div
      className={className}
      style={{
        width: "100%",
        height: theme.divider.weight,
        background,
        marginInline: inset,
        ...style,
      }}
    />
  );
}

type PathwaiSectionLabelProps = {
  action?: ReactNode;
  className?: string;
  detail?: ReactNode;
  label: ReactNode;
  size?: "eyebrow" | "section";
  style?: CSSProperties;
  theme?: PathwaiStyle;
};

export function PathwaiSectionLabel({
  action,
  className,
  detail,
  label,
  size = "section",
  style,
  theme = pathwaiStyle,
}: PathwaiSectionLabelProps) {
  const labelTypography = size === "eyebrow"
    ? T.pageEyebrow
    : { ...T.cardTitle, fontSize: 18 };

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: theme.spacing.xs,
        ...style,
      }}
    >
      <div style={{ display: "grid", gap: 6 }}>
        <div
          style={{
            color: size === "eyebrow" ? theme.palette.textMuted : theme.palette.text,
            ...labelTypography,
          }}
        >
          {label}
        </div>
        {detail ? (
          <div style={{ color: theme.palette.textMuted, ...T.cardBody }}>
            {detail}
          </div>
        ) : null}
      </div>
      {action}
    </div>
  );
}

type PathwaiToolbarRowProps = {
  children?: ReactNode;
  className?: string;
  density?: PathwaiDensity;
  end?: ReactNode;
  gap?: number;
  start?: ReactNode;
  style?: CSSProperties;
  theme?: PathwaiStyle;
};

export function PathwaiToolbarRow({
  children,
  className,
  density = "comfortable",
  end,
  gap,
  start,
  style,
  theme = pathwaiStyle,
}: PathwaiToolbarRowProps) {
  const resolvedDensity = readDensityToken(theme, density);
  const primaryContent = start ?? children;

  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "space-between",
        gap: gap ?? resolvedDensity.gap,
        ...style,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: gap ?? resolvedDensity.gap }}>
        {primaryContent}
      </div>
      {end ? (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: theme.spacing.xs }}>
          {end}
        </div>
      ) : null}
    </div>
  );
}

type PathwaiSearchFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  className?: string;
  density?: PathwaiDensity;
  shellStyle?: CSSProperties;
  theme?: PathwaiStyle;
  tone?: PathwaiFieldTone;
  trailing?: ReactNode;
};

export function PathwaiSearchField({
  className,
  density = "comfortable",
  shellStyle,
  theme = pathwaiStyle,
  tone = "surface",
  trailing,
  ...inputProps
}: PathwaiSearchFieldProps) {
  const resolvedDensity = readDensityToken(theme, density);

  return (
    <label
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        gap: Math.max(8, resolvedDensity.gap - 4),
        minHeight: theme.control.inputMinHeight,
        borderRadius: theme.radius.control,
        border: `1px solid ${theme.divider.subtle}`,
        background: readFieldBackground(theme, tone),
        boxShadow: theme.shadow.hairlineInset,
        paddingInline: resolvedDensity.paddingX,
        color: theme.palette.text,
        transition: "border-color 160ms ease, box-shadow 160ms ease, background 160ms ease",
        ...shellStyle,
      }}
    >
      <Search size={16} color={theme.palette.textSoft} />
      <input
        {...inputProps}
        style={{
          width: "100%",
          border: 0,
          background: "transparent",
          color: theme.palette.text,
          ...T.pageSummary,
          outline: "none",
          ...(inputProps.style ?? {}),
        }}
      />
      {trailing}
    </label>
  );
}

type PathwaiQuietChipBaseProps = {
  children: ReactNode;
  className?: string;
  density?: PathwaiDensity;
  leading?: ReactNode;
  selected?: boolean;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  tone?: PathwaiTagTone;
  trailing?: ReactNode;
};

type PathwaiQuietChipAsButton = PathwaiQuietChipBaseProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children" | "color" | "style"> & {
    href?: undefined;
  };

type PathwaiQuietChipAsLink = PathwaiQuietChipBaseProps &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "children" | "color" | "style"> & {
    href: string;
  };

type PathwaiQuietChipAsSpan = PathwaiQuietChipBaseProps & {
  href?: undefined;
  onClick?: undefined;
};

export function PathwaiQuietChip(
  props: PathwaiQuietChipAsButton | PathwaiQuietChipAsLink | PathwaiQuietChipAsSpan,
) {
  const {
    children,
    className,
    density = "compact",
    leading,
    selected = false,
    style,
    theme = pathwaiStyle,
    tone = "neutral",
    trailing,
  } = props;
  const resolvedDensity = readDensityToken(theme, density);
  const toneStyles = theme.tag.tones[tone];

  const sharedStyle: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: theme.control.pillMinHeight,
    padding: `${Math.max(6, resolvedDensity.paddingY - 6)}px ${Math.max(12, resolvedDensity.paddingX - 4)}px`,
    borderRadius: theme.radius.badge,
    border: `1px solid ${selected ? toneStyles.border : theme.divider.subtle}`,
    background: selected ? toneStyles.background : theme.palette.surface,
    boxShadow: theme.shadow.hairlineInset,
    color: selected ? toneStyles.color : theme.palette.textMuted,
    textDecoration: "none",
    transition: "background 160ms ease, border-color 160ms ease, color 160ms ease",
    ...T.chipText,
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
    const anchorProps = stripInternalProps(props as PathwaiQuietChipAsLink, [
      "children",
      "className",
      "density",
      "leading",
      "selected",
      "style",
      "theme",
      "tone",
      "trailing",
    ]);
    return (
      <a className={className} style={sharedStyle} {...anchorProps}>
        {content}
      </a>
    );
  }

  if ("onClick" in props && typeof props.onClick === "function") {
    const buttonProps = stripInternalProps(props as PathwaiQuietChipAsButton, [
      "children",
      "className",
      "density",
      "leading",
      "selected",
      "style",
      "theme",
      "tone",
      "trailing",
    ]);
    return (
      <button
        className={className}
        type={(props as PathwaiQuietChipAsButton).type ?? "button"}
        style={{ cursor: "pointer", ...sharedStyle }}
        {...buttonProps}
      >
        {content}
      </button>
    );
  }

  return (
    <span className={className} style={sharedStyle}>
      {content}
    </span>
  );
}

type PathwaiResultMetaItem = {
  icon?: ReactNode;
  label?: ReactNode;
  value: ReactNode;
};

type PathwaiResultMetaProps = {
  className?: string;
  items: readonly PathwaiResultMetaItem[];
  style?: CSSProperties;
  theme?: PathwaiStyle;
};

export function PathwaiResultMeta({
  className,
  items,
  style,
  theme = pathwaiStyle,
}: PathwaiResultMetaProps) {
  return (
    <div
      className={className}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: theme.spacing.sm,
        ...style,
      }}
    >
      {items.map((item, index) => (
        <div
          key={`${String(item.label ?? item.value)}:${index}`}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            color: theme.palette.textMuted,
            ...T.tableMeta,
          }}
        >
          {item.icon}
          {item.label ? (
            <span style={{ color: theme.palette.textSoft }}>
              {item.label}
            </span>
          ) : null}
          <span>{item.value}</span>
        </div>
      ))}
    </div>
  );
}

type PathwaiResultRowProps = {
  actions?: ReactNode;
  chips?: ReactNode;
  className?: string;
  density?: PathwaiDensity;
  divider?: "top" | "bottom" | "both" | "none";
  eyebrow?: ReactNode;
  leading?: ReactNode;
  meta?: ReactNode;
  style?: CSSProperties;
  subtitle?: ReactNode;
  summary?: ReactNode;
  theme?: PathwaiStyle;
  title: ReactNode;
  trailing?: ReactNode;
};

export function PathwaiResultRow({
  actions,
  chips,
  className,
  density = "comfortable",
  divider = "bottom",
  eyebrow,
  leading,
  meta,
  style,
  subtitle,
  summary,
  theme = pathwaiStyle,
  title,
  trailing,
}: PathwaiResultRowProps) {
  const resolvedDensity = readDensityToken(theme, density);
  const rowBorder = `1px solid ${theme.divider.subtle}`;

  return (
    <div
      className={className}
      style={{
        display: "grid",
        gap: theme.spacing.md,
        paddingBlock: density === "table" ? theme.spacing.lg : theme.spacing.xl,
        borderTop: divider === "top" || divider === "both" ? rowBorder : undefined,
        borderBottom: divider === "bottom" || divider === "both" ? rowBorder : undefined,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: resolvedDensity.gap,
        }}
      >
        <div
          style={{
            minWidth: 0,
            flex: "1 1 420px",
            display: "flex",
            alignItems: "flex-start",
            gap: resolvedDensity.gap,
          }}
        >
          {leading ? <div style={{ flex: "0 0 auto" }}>{leading}</div> : null}
          <div style={{ minWidth: 0, flex: 1, display: "grid", gap: theme.spacing.xs }}>
            {eyebrow ? (
              <div style={{ color: theme.palette.textMuted, ...T.pageEyebrow }}>
                {eyebrow}
              </div>
            ) : null}
            <div style={{ display: "grid", gap: 4 }}>
              <div style={{ color: theme.palette.text, ...T.cardTitle }}>
                {title}
              </div>
              {subtitle ? (
                <div style={{ color: theme.palette.textMuted, ...T.pageSummary }}>
                  {subtitle}
                </div>
              ) : null}
            </div>
            {summary ? (
              <div style={{ color: theme.palette.textMuted, ...T.cardBody, maxWidth: "72ch" }}>
                {summary}
              </div>
            ) : null}
            {chips ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: theme.spacing.xs }}>
                {chips}
              </div>
            ) : null}
          </div>
        </div>
        {trailing ? (
          <div style={{ minWidth: 0, display: "flex", flexWrap: "wrap", gap: theme.spacing.xs }}>
            {trailing}
          </div>
        ) : null}
      </div>
      {meta}
      {actions}
    </div>
  );
}

type PathwaiEmptyStateProps = {
  actions?: ReactNode;
  body: ReactNode;
  className?: string;
  eyebrow?: ReactNode;
  meta?: ReactNode;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  title: ReactNode;
  tone?: PathwaiEmptyStateTone;
};

export function PathwaiEmptyState({
  actions,
  body,
  className,
  eyebrow,
  meta,
  style,
  theme = pathwaiStyle,
  title,
  tone = "open",
}: PathwaiEmptyStateProps) {
  const content = (
    <div
      className={className}
      style={{
        display: "grid",
        gap: theme.spacing.xs,
        ...style,
      }}
    >
      {eyebrow ? (
        <div style={{ color: theme.palette.textMuted, ...T.pageEyebrow }}>
          {eyebrow}
        </div>
      ) : null}
      <div style={{ color: theme.palette.text, ...T.cardTitle, fontSize: 20 }}>
        {title}
      </div>
      <div style={{ color: theme.palette.textMuted, ...T.pageSummary, maxWidth: "60ch" }}>
        {body}
      </div>
      {meta ? (
        <div style={{ display: "flex", flexWrap: "wrap", gap: theme.spacing.xs }}>
          {meta}
        </div>
      ) : null}
      {actions ? <div style={{ paddingTop: 2 }}>{actions}</div> : null}
    </div>
  );

  if (tone === "open") {
    return content;
  }

  return (
    <PathwaiFrame
      tone={tone}
      theme={theme}
      style={{
        padding: theme.spacing.xl,
        borderRadius: theme.radius.card,
      }}
    >
      {content}
    </PathwaiFrame>
  );
}
