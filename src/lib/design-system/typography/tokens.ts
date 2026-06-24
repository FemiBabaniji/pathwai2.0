import type { CSSProperties } from "react";

type TypographyToken = Readonly<Pick<
  CSSProperties,
  | "fontFamily"
  | "fontFeatureSettings"
  | "fontOpticalSizing"
  | "fontSize"
  | "fontWeight"
  | "lineHeight"
  | "letterSpacing"
  | "textTransform"
  | "fontVariantNumeric"
>>;

const token = <T extends TypographyToken>(value: T) => value;

export const typographyReferenceTokens = {
  family: {
    brandSans: "var(--font-mona-sans), var(--font-sans), -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif",
    brandMono: "var(--font-mona-sans-mono), var(--font-mono), \"SFMono-Regular\", Menlo, monospace",
  },
  feature: {
    brandSans: "\"ss01\" on, \"ss03\" on, \"ss08\" on",
    brandMono: "\"ss08\" on",
  },
  size: {
    xxs: 10,
    xs: 11,
    sm: 12,
    md: 14,
    lg: 15,
    xl: 16,
    titleSm: 19,
    titleMd: 20,
    titleLg: 22,
    metric: 26,
  },
  weight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    heavy: 800,
  },
  tracking: {
    label: ".12em",
    button: ".01em",
    mono: ".1em",
    subtleTight: "-.025em",
    mediumTight: "-.035em",
    tight: "-.045em",
  },
  lineHeight: {
    snug: 1,
    heading: 1.02,
    title: 1.18,
    body: 1.54,
    relaxed: 1.64,
  },
} as const;

export const compositeTypographyTokens = {
  displayHero: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: typographyReferenceTokens.lineHeight.snug,
    letterSpacing: typographyReferenceTokens.tracking.tight,
  }),
  displaySection: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: typographyReferenceTokens.lineHeight.heading,
    letterSpacing: typographyReferenceTokens.tracking.mediumTight,
  }),
  cardTitle: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.titleLg,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: typographyReferenceTokens.lineHeight.title,
    letterSpacing: typographyReferenceTokens.tracking.subtleTight,
  }),
  bodyLg: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.xl,
    fontWeight: typographyReferenceTokens.weight.regular,
    lineHeight: 1.7,
    letterSpacing: "-.01em",
  }),
  bodyMd: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.lg,
    fontWeight: typographyReferenceTokens.weight.regular,
    lineHeight: typographyReferenceTokens.lineHeight.body,
  }),
  bodySm: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.md,
    fontWeight: typographyReferenceTokens.weight.regular,
    lineHeight: typographyReferenceTokens.lineHeight.body,
  }),
  label: token({
    fontFamily: typographyReferenceTokens.family.brandMono,
    fontFeatureSettings: typographyReferenceTokens.feature.brandMono,
    fontSize: typographyReferenceTokens.size.xs,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.2,
    letterSpacing: typographyReferenceTokens.tracking.mono,
    textTransform: "uppercase",
    fontVariantNumeric: "tabular-nums",
  }),
  button: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.md,
    fontWeight: typographyReferenceTokens.weight.regular,
    lineHeight: 1.15,
    letterSpacing: typographyReferenceTokens.tracking.button,
  }),
  pill: token({
    fontFamily: typographyReferenceTokens.family.brandMono,
    fontFeatureSettings: typographyReferenceTokens.feature.brandMono,
    fontSize: typographyReferenceTokens.size.xs,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.15,
    letterSpacing: typographyReferenceTokens.tracking.mono,
    textTransform: "uppercase",
    fontVariantNumeric: "tabular-nums",
  }),
  metric: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.metric,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: typographyReferenceTokens.lineHeight.snug,
    letterSpacing: typographyReferenceTokens.tracking.mediumTight,
    fontVariantNumeric: "tabular-nums",
  }),
  monoLabel: token({
    fontFamily: typographyReferenceTokens.family.brandMono,
    fontFeatureSettings: typographyReferenceTokens.feature.brandMono,
    fontSize: typographyReferenceTokens.size.xxs,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.2,
    letterSpacing: typographyReferenceTokens.tracking.mono,
    textTransform: "uppercase",
    fontVariantNumeric: "tabular-nums",
  }),
} as const;

export const pathwaiTypographyTokens = {
  page: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
  }),
  pageEyebrow: token({
    ...compositeTypographyTokens.bodySm,
    fontSize: 13,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.45,
    letterSpacing: ".01em",
  }),
  pageTitle: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: "clamp(2rem, 4vw, 3rem)",
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.04,
    letterSpacing: typographyReferenceTokens.tracking.mediumTight,
  }),
  pageSummary: token({
    ...compositeTypographyTokens.bodyMd,
    fontSize: 15,
    lineHeight: 1.62,
    letterSpacing: "-.01em",
  }),
  brandName: token({
    ...compositeTypographyTokens.bodyMd,
    fontSize: typographyReferenceTokens.size.lg,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.15,
    letterSpacing: typographyReferenceTokens.tracking.subtleTight,
  }),
  brandMeta: token({
    ...compositeTypographyTokens.bodySm,
    fontSize: typographyReferenceTokens.size.xs,
    lineHeight: 1.35,
  }),
  navItem: token({
    ...compositeTypographyTokens.bodySm,
    fontSize: typographyReferenceTokens.size.md,
    fontWeight: typographyReferenceTokens.weight.regular,
    lineHeight: 1.5,
    letterSpacing: ".01em",
  }),
  heroDisplay: compositeTypographyTokens.displayHero,
  heroBody: compositeTypographyTokens.bodyLg,
  heroSupport: compositeTypographyTokens.bodyMd,
  sectionEyebrow: compositeTypographyTokens.label,
  sectionTitle: compositeTypographyTokens.displaySection,
  sectionBody: compositeTypographyTokens.bodyMd,
  cardTitle: compositeTypographyTokens.cardTitle,
  cardBody: compositeTypographyTokens.bodySm,
  chipText: token({
    fontFamily: typographyReferenceTokens.family.brandSans,
    fontFeatureSettings: typographyReferenceTokens.feature.brandSans,
    fontOpticalSizing: "auto",
    fontSize: typographyReferenceTokens.size.sm,
    fontWeight: typographyReferenceTokens.weight.medium,
    lineHeight: 1.25,
    letterSpacing: ".01em",
  }),
  tableMeta: token({
    ...compositeTypographyTokens.bodySm,
    fontSize: typographyReferenceTokens.size.sm,
    lineHeight: 1.4,
    letterSpacing: ".01em",
  }),
  metricLabel: token({
    ...compositeTypographyTokens.bodySm,
    fontSize: typographyReferenceTokens.size.xs,
    lineHeight: 1.35,
  }),
  metricValue: compositeTypographyTokens.metric,
  buttonLabel: compositeTypographyTokens.button,
  pillLabel: compositeTypographyTokens.pill,
  monoLabel: compositeTypographyTokens.monoLabel,
} as const;
