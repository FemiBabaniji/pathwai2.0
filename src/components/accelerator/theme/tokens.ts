import { DEFAULT_ACCELERATOR_THEME, type AcceleratorThemeTokens } from "@/lib/accelerator/templates";

export function resolveAcceleratorTheme(theme?: Partial<AcceleratorThemeTokens> | null) {
  return {
    ...DEFAULT_ACCELERATOR_THEME,
    ...(theme ?? {}),
  };
}
