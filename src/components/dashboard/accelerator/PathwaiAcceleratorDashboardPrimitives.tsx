"use client";

import type {
  ComponentProps,
  CSSProperties,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from "react";
import { useBreakpoint } from "@/hooks/useBreakpoint";
import {
  PathwaiEmptyState,
  PathwaiFrame,
  PathwaiInput,
  PathwaiKicker,
  PathwaiPageContainer,
  PathwaiPageHeader,
  PathwaiQuietChip,
  PathwaiResultMeta,
  PathwaiResultRow,
  PathwaiSearchField,
  PathwaiSectionLabel,
  PathwaiSectionRule,
  PathwaiSelect,
  PathwaiTextarea,
  PathwaiToolbarRow,
} from "@/components/pathwai/PathwaiPrimitives";
import {
  pathwaiStyle,
  type PathwaiDensity,
  type PathwaiFrameTone,
  type PathwaiStyle,
} from "@/lib/design-system/pathwai/style";
import { pathwaiTypographyTokens as T } from "@/lib/design-system/typography/tokens";

export function PathwaiDashboardPanel({
  children,
  density = "comfortable",
  padding,
  style,
  theme = pathwaiStyle,
  tone = "surface",
}: {
  children: ReactNode;
  density?: PathwaiDensity;
  padding?: string;
  style?: CSSProperties;
  theme?: PathwaiStyle;
  tone?: PathwaiFrameTone;
}) {
  const resolvedDensity = theme.density[density];

  return (
    <PathwaiFrame
      theme={theme}
      tone={tone}
      style={{
        padding: padding ?? `${resolvedDensity.paddingY + 4}px ${resolvedDensity.paddingX}px`,
        display: "grid",
        gap: resolvedDensity.gap,
        borderRadius: theme.radius.card,
        ...style,
      }}
    >
      {children}
    </PathwaiFrame>
  );
}

export function PathwaiDashboardSurfaceHeader(args: {
  detail?: string;
  label: string;
  style?: CSSProperties;
  theme?: PathwaiStyle;
}) {
  return (
    <PathwaiKicker
      label={args.label}
      detail={args.detail}
      style={args.style}
      theme={args.theme}
      labelStyle={{ color: (args.theme ?? pathwaiStyle).palette.textSoft }}
      detailStyle={{ color: (args.theme ?? pathwaiStyle).palette.textMuted }}
    />
  );
}

export function PathwaiDashboardCardButton(args: {
  children: ReactNode;
  density?: PathwaiDensity;
  onClick: () => void;
  selected?: boolean;
  style?: CSSProperties;
  theme?: PathwaiStyle;
}) {
  const theme = args.theme ?? pathwaiStyle;
  const density = args.density ?? "compact";
  const resolvedDensity = theme.density[density];

  return (
    <button
      type="button"
      onClick={args.onClick}
      style={{
        width: "100%",
        padding: `${resolvedDensity.paddingY + 1}px ${resolvedDensity.paddingX}px`,
        borderRadius: theme.radius.card,
        border: `1px solid ${args.selected ? theme.divider.strong : theme.divider.subtle}`,
        background: args.selected ? theme.palette.surfaceMuted : theme.palette.surface,
        boxShadow: theme.shadow.hairlineInset,
        color: theme.palette.text,
        cursor: "pointer",
        textAlign: "left",
        transition: "background 160ms ease, border-color 160ms ease, color 160ms ease",
        ...T.cardBody,
        ...args.style,
      }}
    >
      {args.children}
    </button>
  );
}

export function PathwaiDashboardInput(
  props: InputHTMLAttributes<HTMLInputElement> & {
    density?: PathwaiDensity;
    theme?: PathwaiStyle;
    tone?: "surface" | "soft" | "muted";
  },
) {
  const { theme = pathwaiStyle, ...inputProps } = props;
  return <PathwaiInput theme={theme} {...inputProps} />;
}

export function PathwaiDashboardTextarea(
  props: TextareaHTMLAttributes<HTMLTextAreaElement> & {
    density?: PathwaiDensity;
    theme?: PathwaiStyle;
    tone?: "surface" | "soft" | "muted";
  },
) {
  const { theme = pathwaiStyle, ...textareaProps } = props;
  return <PathwaiTextarea theme={theme} {...textareaProps} />;
}

export function PathwaiDashboardSelect(
  props: SelectHTMLAttributes<HTMLSelectElement> & {
    density?: PathwaiDensity;
    theme?: PathwaiStyle;
    tone?: "surface" | "soft" | "muted";
  },
) {
  const { theme = pathwaiStyle, ...selectProps } = props;
  return <PathwaiSelect theme={theme} {...selectProps} />;
}

export function PathwaiDashboardMetaGrid(args: {
  density?: PathwaiDensity;
  framed?: boolean;
  items: Array<{ label: string; value: ReactNode }>;
  itemTone?: PathwaiFrameTone;
  minColumnWidth?: number;
  style?: CSSProperties;
  theme?: PathwaiStyle;
}) {
  const breakpoint = useBreakpoint();
  const isMobile = breakpoint === "xs" || breakpoint === "sm";
  const theme = args.theme ?? pathwaiStyle;
  const density = args.density ?? "compact";
  const resolvedDensity = theme.density[density];
  const framed = args.framed ?? true;

  return (
    <div
      style={{
        display: "grid",
        gap: resolvedDensity.gap,
        gridTemplateColumns: isMobile
          ? "1fr"
          : `repeat(auto-fit, minmax(${args.minColumnWidth ?? 168}px, 1fr))`,
        ...args.style,
      }}
    >
      {args.items.map((item) => {
        const content = (
          <div
            style={{
              display: "grid",
              gap: 6,
              padding: framed ? `${resolvedDensity.paddingY}px ${resolvedDensity.paddingX}px` : undefined,
            }}
          >
            <div style={{ color: theme.palette.textSoft, ...T.monoLabel }}>{item.label}</div>
            <div
              style={{
                color: theme.palette.text,
                ...T.cardBody,
                overflowWrap: "anywhere",
                wordBreak: "break-word",
              }}
            >
              {item.value}
            </div>
          </div>
        );

        if (!framed) {
          return <div key={item.label}>{content}</div>;
        }

        return (
          <PathwaiFrame
            key={item.label}
            tone={args.itemTone ?? "soft"}
            theme={theme}
            style={{
              borderRadius: theme.radius.card,
            }}
          >
            {content}
          </PathwaiFrame>
        );
      })}
    </div>
  );
}

export function PathwaiDashboardEmptyState(args: {
  actions?: ReactNode;
  body: string;
  meta?: ReactNode;
  theme?: PathwaiStyle;
  title: string;
  tone?: PathwaiFrameTone;
}) {
  return (
    <PathwaiEmptyState
      actions={args.actions}
      body={args.body}
      meta={args.meta}
      theme={args.theme ?? pathwaiStyle}
      title={args.title}
      tone={args.tone ?? "soft"}
    />
  );
}

export function PathwaiDashboardPageContainer(
  props: ComponentProps<typeof PathwaiPageContainer> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiPageContainer theme={theme} {...rest} />;
}

export function PathwaiDashboardPageHeader(
  props: ComponentProps<typeof PathwaiPageHeader> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiPageHeader theme={theme} {...rest} />;
}

export function PathwaiDashboardSectionRule(
  props: ComponentProps<typeof PathwaiSectionRule> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiSectionRule theme={theme} {...rest} />;
}

export function PathwaiDashboardSectionLabel(
  props: ComponentProps<typeof PathwaiSectionLabel> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiSectionLabel theme={theme} {...rest} />;
}

export function PathwaiDashboardToolbarRow(
  props: ComponentProps<typeof PathwaiToolbarRow> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiToolbarRow theme={theme} {...rest} />;
}

export function PathwaiDashboardSearchField(
  props: ComponentProps<typeof PathwaiSearchField> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiSearchField theme={theme} {...rest} />;
}

export function PathwaiDashboardQuietChip(
  props: ComponentProps<typeof PathwaiQuietChip> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiQuietChip theme={theme} {...rest} />;
}

export function PathwaiDashboardResultMeta(
  props: ComponentProps<typeof PathwaiResultMeta> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiResultMeta theme={theme} {...rest} />;
}

export function PathwaiDashboardResultRow(
  props: ComponentProps<typeof PathwaiResultRow> & {
    theme?: PathwaiStyle;
  },
) {
  const { theme = pathwaiStyle, ...rest } = props;
  return <PathwaiResultRow theme={theme} {...rest} />;
}
