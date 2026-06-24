export type FounderPortalShellRendererKey =
  | "accelerator_editorial_portfolio"
  | "accelerator_shared_portfolio"
  | "immigration_workspace";

export type FounderPortalLegacyShellRendererKey =
  | "bfn_startup_portfolio"
  | "generic_startup_portfolio";

export type FounderPortalShellRendererCompatibilityKey =
  | FounderPortalShellRendererKey
  | FounderPortalLegacyShellRendererKey;

const SHELL_RENDERER_ALIASES = {
  accelerator_editorial_portfolio: "accelerator_editorial_portfolio",
  accelerator_shared_portfolio: "accelerator_shared_portfolio",
  immigration_workspace: "immigration_workspace",
  bfn_startup_portfolio: "accelerator_editorial_portfolio",
  generic_startup_portfolio: "accelerator_shared_portfolio",
} as const satisfies Record<string, FounderPortalShellRendererKey>;

export function normalizeFounderPortalShellRendererKey(
  value: string | null | undefined,
): FounderPortalShellRendererKey | null {
  if (!value) {
    return null;
  }

  return SHELL_RENDERER_ALIASES[value as keyof typeof SHELL_RENDERER_ALIASES] ?? null;
}
