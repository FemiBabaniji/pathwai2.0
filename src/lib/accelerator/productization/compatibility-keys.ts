import type {
  AcceleratorShellPresetKey,
  AcceleratorTenantPresetKey,
  AcceleratorTenantProductConfigRecord,
  AcceleratorThemePresetKey,
  AcceleratorWidgetSetKey,
  ResolvedAcceleratorTenantProductConfig,
} from "./schema";
import {
  normalizeFounderPortalShellRendererKey,
} from "./shell-renderer-keys";
import { resolveAcceleratorWidgetSetComposition } from "./widget-composition";
import { getAcceleratorWidgetSet } from "./widget-sets";
import {
  ACCELERATOR_WORKSPACE_PAGE_KEYS,
  normalizeAcceleratorWorkspacePageKeys,
} from "@/lib/accelerator/workspace-pages";

const SHELL_PRESET_ALIASES = {
  bfn_networking_shell: "accelerator_editorial_shell",
  accelerator_editorial_shell: "accelerator_editorial_shell",
  shared_founder_portfolio_shell: "shared_founder_portfolio_shell",
} as const satisfies Record<string, AcceleratorShellPresetKey>;

const THEME_PRESET_ALIASES = {
  bfn_editorial: "accelerator_editorial",
  accelerator_editorial: "accelerator_editorial",
  generic_founder_portfolio: "generic_founder_portfolio",
} as const satisfies Record<string, AcceleratorThemePresetKey>;

const TENANT_PRESET_ALIASES = {
  bfn_networking: "bfn_networking",
  immigration_workspace_accelerator_v1: "immigration_workspace_accelerator_v1",
  generic_accelerator: "generic_accelerator",
} as const satisfies Record<string, AcceleratorTenantPresetKey>;

const WIDGET_SET_ALIASES = {
  bfn_founder_portfolio_v2: "accelerator_portfolio_editorial_v1",
  accelerator_founder_portfolio_editorial_v1: "accelerator_portfolio_editorial_v1",
  accelerator_portfolio_editorial_v1: "accelerator_portfolio_editorial_v1",
  accelerator_founder_portfolio_v1: "accelerator_portfolio_v1",
  accelerator_portfolio_v1: "accelerator_portfolio_v1",
  immigration_workspace_founder_portfolio_v1: "immigration_workspace_portfolio_v1",
  immigration_workspace_portfolio_v1: "immigration_workspace_portfolio_v1",
  immigration_workspace_matter_v2: "immigration_workspace_matter_v2",
} as const satisfies Record<string, AcceleratorWidgetSetKey>;

function asRecord(value: unknown) {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

export function normalizeAcceleratorShellPresetKey(
  value: string | null | undefined,
): AcceleratorShellPresetKey | null {
  if (!value) return null;
  return SHELL_PRESET_ALIASES[value as keyof typeof SHELL_PRESET_ALIASES] ?? null;
}

export function normalizeAcceleratorThemePresetKey(
  value: string | null | undefined,
): AcceleratorThemePresetKey | null {
  if (!value) return null;
  return THEME_PRESET_ALIASES[value as keyof typeof THEME_PRESET_ALIASES] ?? null;
}

export function normalizeAcceleratorTenantPresetKey(
  value: string | null | undefined,
): AcceleratorTenantPresetKey | null {
  if (!value) return null;
  const normalized = value.trim();
  if (normalized.length === 0) {
    return null;
  }

  return TENANT_PRESET_ALIASES[normalized as keyof typeof TENANT_PRESET_ALIASES] ?? normalized;
}

export function normalizeAcceleratorWidgetSetKey(
  value: string | null | undefined,
): AcceleratorWidgetSetKey | null {
  if (!value) return null;
  const normalized = value.trim();
  if (normalized.length === 0) {
    return null;
  }

  return WIDGET_SET_ALIASES[normalized as keyof typeof WIDGET_SET_ALIASES] ?? normalized;
}

export function normalizeAcceleratorTenantProductConfigRecord(
  record: AcceleratorTenantProductConfigRecord | null | undefined,
): AcceleratorTenantProductConfigRecord | null {
  if (!record) {
    return null;
  }

  return {
    ...record,
    presetKey: normalizeAcceleratorTenantPresetKey(record.presetKey ?? null),
    overrides: record.overrides
      ? {
          ...record.overrides,
          enabledPages: normalizeAcceleratorWorkspacePageKeys(record.overrides.enabledPages),
          shellPresetKey: normalizeAcceleratorShellPresetKey(record.overrides.shellPresetKey ?? null),
          shellRendererKey: normalizeFounderPortalShellRendererKey(record.overrides.shellRendererKey ?? null),
          themePresetKey: normalizeAcceleratorThemePresetKey(record.overrides.themePresetKey ?? null),
          widgetSetKey: normalizeAcceleratorWidgetSetKey(record.overrides.widgetSetKey ?? null),
        }
      : null,
  } satisfies AcceleratorTenantProductConfigRecord;
}

export function normalizeResolvedAcceleratorTenantProductConfig(
  config: ResolvedAcceleratorTenantProductConfig | null | undefined,
): ResolvedAcceleratorTenantProductConfig | null {
  if (!config) {
    return null;
  }

  const normalizedWidgetSetKey = normalizeAcceleratorWidgetSetKey(config.widgetSetKey);
  const presetWidgetSetKey = normalizeAcceleratorWidgetSetKey(config.preset?.widgetSetKey ?? null);
  const widgetSetKey = normalizedWidgetSetKey && getAcceleratorWidgetSet(normalizedWidgetSetKey)
    ? normalizedWidgetSetKey
    : presetWidgetSetKey && getAcceleratorWidgetSet(presetWidgetSetKey)
      ? presetWidgetSetKey
      : "accelerator_portfolio_editorial_v1";
  const enabledPages = normalizeAcceleratorWorkspacePageKeys(
    config.enabledPages ?? config.preset?.enabledPages ?? ACCELERATOR_WORKSPACE_PAGE_KEYS,
  ) ?? ACCELERATOR_WORKSPACE_PAGE_KEYS;
  const presetEnabledPages = normalizeAcceleratorWorkspacePageKeys(
    config.preset?.enabledPages ?? enabledPages,
  ) ?? enabledPages;

  return {
    ...config,
    enabledPages,
    preset: {
      ...config.preset,
      enabledPages: presetEnabledPages,
    },
    shellPresetKey: normalizeAcceleratorShellPresetKey(config.shellPresetKey) ?? "accelerator_editorial_shell",
    shellRendererKey: normalizeFounderPortalShellRendererKey(config.shellRendererKey) ?? "accelerator_editorial_portfolio",
    themePresetKey: normalizeAcceleratorThemePresetKey(config.themePresetKey) ?? "accelerator_editorial",
    widgetSetKey,
    resolvedWidgetSet: config.resolvedWidgetSet ?? resolveAcceleratorWidgetSetComposition({
      widgetSet: widgetSetKey,
      widgetComposition: config.widgetComposition ?? null,
    }),
  };
}

export function canonicalizeAcceleratorTenantProductContainer(
  value: unknown,
): {
  changed: boolean;
  value: unknown;
} {
  const root = asRecord(value);
  if (!root) {
    return { changed: false, value };
  }

  const accelerator = asRecord(root.accelerator);
  const product = asRecord(accelerator?.product);
  if (!accelerator || !product) {
    return { changed: false, value };
  }

  const nextOverrides = asRecord(product.overrides);
  const nextPresetKey = normalizeAcceleratorTenantPresetKey(
    typeof product.presetKey === "string" ? product.presetKey : null,
  );
  const nextShellPresetKey = normalizeAcceleratorShellPresetKey(
    typeof nextOverrides?.shellPresetKey === "string" ? nextOverrides.shellPresetKey : null,
  );
  const nextThemePresetKey = normalizeAcceleratorThemePresetKey(
    typeof nextOverrides?.themePresetKey === "string" ? nextOverrides.themePresetKey : null,
  );
  const nextWidgetSetKey = normalizeAcceleratorWidgetSetKey(
    typeof nextOverrides?.widgetSetKey === "string" ? nextOverrides.widgetSetKey : null,
  );

  const changed = (
    (nextPresetKey !== null && nextPresetKey !== product.presetKey)
    ||
    (nextShellPresetKey !== null && nextShellPresetKey !== nextOverrides?.shellPresetKey)
    || (nextThemePresetKey !== null && nextThemePresetKey !== nextOverrides?.themePresetKey)
    || (nextWidgetSetKey !== null && nextWidgetSetKey !== nextOverrides?.widgetSetKey)
  );

  if (!changed) {
    return { changed: false, value };
  }

  return {
    changed: true,
    value: {
      ...root,
      accelerator: {
        ...accelerator,
        product: {
          ...product,
          ...(nextPresetKey ? { presetKey: nextPresetKey } : null),
          overrides: nextOverrides
            ? {
                ...nextOverrides,
                ...(nextShellPresetKey ? { shellPresetKey: nextShellPresetKey } : null),
                ...(nextThemePresetKey ? { themePresetKey: nextThemePresetKey } : null),
                ...(nextWidgetSetKey ? { widgetSetKey: nextWidgetSetKey } : null),
              }
            : product.overrides,
        },
      },
    },
  };
}
