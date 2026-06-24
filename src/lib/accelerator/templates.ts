import type { AcceleratorTemplateSection } from "@/components/accelerator/sections/types";
import { ACCELERATOR_PORTAL_VERTICAL } from "./contracts";
import { STARTUP_PORTFOLIO_SECTION_TEMPLATES } from "./section-templates";

export type AcceleratorTemplateSlug = "startup_portfolio";

export type AcceleratorThemeTokens = {
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  mutedText: string;
  accent: string;
  accentSoft: string;
  border: string;
  headingFont: string;
  bodyFont: string;
};

export type AcceleratorWidgetFamily = {
  heroStyle: "editorial" | "spotlight";
  metricStyle: "cards" | "rail";
  resourceStyle: "shelf" | "list";
};

export type AcceleratorTemplateDraft = {
  schemaVersion: 1;
  vertical: "accelerator";
  sections: AcceleratorTemplateSection[];
  theme: AcceleratorThemeTokens;
  widgetFamily: AcceleratorWidgetFamily;
  labels: {
    founders: string;
    traction: string;
    resources: string;
  };
};

export type AcceleratorTemplate = {
  slug: AcceleratorTemplateSlug;
  name: string;
  section: "Portfolio";
  summary: string;
  planned?: boolean;
} & AcceleratorTemplateDraft;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readTrimmedString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}

function normalizeTemplateSection(value: unknown, index: number): AcceleratorTemplateSection | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.kind !== "string" || !Array.isArray(value.fieldKeys)) {
    return null;
  }

  const fieldKeys = value.fieldKeys.filter((field): field is string => typeof field === "string" && field.trim().length > 0);
  if (fieldKeys.length === 0) {
    return null;
  }

  const kind = value.kind;
  if (
    kind !== "hero"
    && kind !== "content_band"
    && kind !== "metrics_grid"
    && kind !== "insight_stack"
    && kind !== "tag_groups"
    && kind !== "team_grid"
    && kind !== "resource_shelf"
  ) {
    return null;
  }

  return {
    id: value.id || `section-${index + 1}`,
    kind,
    title: typeof value.title === "string" && value.title.trim().length > 0 ? value.title.trim() : undefined,
    eyebrow: typeof value.eyebrow === "string" && value.eyebrow.trim().length > 0 ? value.eyebrow.trim() : undefined,
    layout:
      value.layout === "feature" || value.layout === "stack" || value.layout === "two-column" || value.layout === "grid"
        ? value.layout
        : undefined,
    fieldKeys,
  };
}

export const DEFAULT_ACCELERATOR_THEME: AcceleratorThemeTokens = {
  background: "radial-gradient(circle at top left, rgba(219, 112, 37, 0.2), transparent 26%), radial-gradient(circle at top right, rgba(25, 41, 63, 0.16), transparent 30%), linear-gradient(180deg, #f6efe2 0%, #fbf7ef 48%, #f4ede0 100%)",
  surface: "#fffbf4",
  surfaceAlt: "#efe3cf",
  text: "#1d1c1a",
  mutedText: "#62584b",
  accent: "#c25a1c",
  accentSoft: "#f3d9bf",
  border: "rgba(60, 45, 30, 0.14)",
  headingFont: "\"Fraunces\", \"Times New Roman\", serif",
  bodyFont: "\"DM Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif",
};

export const DEFAULT_ACCELERATOR_WIDGET_FAMILY: AcceleratorWidgetFamily = {
  heroStyle: "editorial",
  metricStyle: "cards",
  resourceStyle: "shelf",
};

export const STARTUP_PORTFOLIO_TEMPLATE: AcceleratorTemplate = {
  slug: "startup_portfolio",
  name: "Founder Networking Portfolio",
  section: "Portfolio",
  summary: "Networking-first founder portfolio for accelerator and incubator tenants.",
  schemaVersion: 1,
  vertical: ACCELERATOR_PORTAL_VERTICAL,
  sections: STARTUP_PORTFOLIO_SECTION_TEMPLATES,
  theme: DEFAULT_ACCELERATOR_THEME,
  widgetFamily: DEFAULT_ACCELERATOR_WIDGET_FAMILY,
  labels: {
    founders: "Founders",
    traction: "Traction",
    resources: "Resources",
  },
};

export const ACCELERATOR_TEMPLATES: AcceleratorTemplate[] = [
  STARTUP_PORTFOLIO_TEMPLATE,
];

export function getAcceleratorTemplate(slug: string): AcceleratorTemplate | null {
  return ACCELERATOR_TEMPLATES.find((template) => template.slug === slug) ?? null;
}

export function buildAcceleratorTemplateDraftFromTemplate(template: AcceleratorTemplate): AcceleratorTemplateDraft {
  return normalizeAcceleratorTemplateDraft(template);
}

export function normalizeAcceleratorTemplateDraft(value: unknown): AcceleratorTemplateDraft {
  const record = isRecord(value) ? value : {};
  const fallback = STARTUP_PORTFOLIO_TEMPLATE;

  const sections = Array.isArray(record.sections)
    ? record.sections
        .map((section, index) => normalizeTemplateSection(section, index))
        .filter((section): section is AcceleratorTemplateSection => Boolean(section))
    : fallback.sections;

  const themeSource = isRecord(record.theme) ? record.theme : {};
  const widgetFamilySource = isRecord(record.widgetFamily) ? record.widgetFamily : {};
  const labelsSource = isRecord(record.labels) ? record.labels : {};

  return {
    schemaVersion: 1,
    vertical: ACCELERATOR_PORTAL_VERTICAL,
    sections: sections.length > 0 ? sections : fallback.sections,
    theme: {
      background: readTrimmedString(themeSource.background, fallback.theme.background),
      surface: readTrimmedString(themeSource.surface, fallback.theme.surface),
      surfaceAlt: readTrimmedString(themeSource.surfaceAlt, fallback.theme.surfaceAlt),
      text: readTrimmedString(themeSource.text, fallback.theme.text),
      mutedText: readTrimmedString(themeSource.mutedText, fallback.theme.mutedText),
      accent: readTrimmedString(themeSource.accent, fallback.theme.accent),
      accentSoft: readTrimmedString(themeSource.accentSoft, fallback.theme.accentSoft),
      border: readTrimmedString(themeSource.border, fallback.theme.border),
      headingFont: readTrimmedString(themeSource.headingFont, fallback.theme.headingFont),
      bodyFont: readTrimmedString(themeSource.bodyFont, fallback.theme.bodyFont),
    },
    widgetFamily: {
      heroStyle: widgetFamilySource.heroStyle === "spotlight" ? "spotlight" : fallback.widgetFamily.heroStyle,
      metricStyle: widgetFamilySource.metricStyle === "rail" ? "rail" : fallback.widgetFamily.metricStyle,
      resourceStyle: widgetFamilySource.resourceStyle === "list" ? "list" : fallback.widgetFamily.resourceStyle,
    },
    labels: {
      founders: readTrimmedString(labelsSource.founders, fallback.labels.founders),
      traction: readTrimmedString(labelsSource.traction, fallback.labels.traction),
      resources: readTrimmedString(labelsSource.resources, fallback.labels.resources),
    },
  };
}

export function validateAcceleratorTemplateDraftShape(value: unknown) {
  try {
    const normalized = normalizeAcceleratorTemplateDraft(value);
    return normalized.sections.length > 0;
  } catch {
    return false;
  }
}

export function mergeAcceleratorTemplateDraft(base: unknown, patch: unknown): AcceleratorTemplateDraft {
  const mergedBase = normalizeAcceleratorTemplateDraft(base);
  const patchDraft = isRecord(patch) ? patch : {};

  return normalizeAcceleratorTemplateDraft({
    ...mergedBase,
    ...patchDraft,
    theme: {
      ...mergedBase.theme,
      ...(isRecord(patchDraft.theme) ? patchDraft.theme : {}),
    },
    widgetFamily: {
      ...mergedBase.widgetFamily,
      ...(isRecord(patchDraft.widgetFamily) ? patchDraft.widgetFamily : {}),
    },
    labels: {
      ...mergedBase.labels,
      ...(isRecord(patchDraft.labels) ? patchDraft.labels : {}),
    },
    sections: Array.isArray(patchDraft.sections) ? patchDraft.sections : mergedBase.sections,
  });
}
