export type AcceleratorIdentityToneKey =
  | "bfn_blue"
  | "royal_plum"
  | "deep_ocean"
  | "forest_jade"
  | "sunset_bronze";

export type AcceleratorIdentityCardTone = {
  shellBorder: string;
  shellSurface: string;
  widgetSurface: string;
  text: string;
  muted: string;
  softText: string;
  avatarSurface: string;
  avatarText: string;
  avatarBorder: string;
  chipSurface: string;
  chipText: string;
  chipBorder: string;
  panelSurface: string;
  panelBorder: string;
  actionSurface: string;
  actionBorder: string;
  actionText: string;
};

const BASE_TONE: Omit<AcceleratorIdentityCardTone, "avatarSurface"> = {
  shellBorder: "transparent",
  shellSurface: "#F4F4F1",
  widgetSurface: "linear-gradient(135deg, #F8FBFF 0%, #EEF4FF 100%)",
  text: "#111215",
  muted: "#6B6D73",
  softText: "#8A8C92",
  avatarText: "#FDFCFC",
  avatarBorder: "transparent",
  chipSurface: "rgba(4, 71, 255, 0.05)",
  chipText: "#17439D",
  chipBorder: "rgba(4, 71, 255, 0.12)",
  panelSurface: "#FFFFFF",
  panelBorder: "transparent",
  actionSurface: "#FFFFFF",
  actionBorder: "rgba(4, 71, 255, 0.12)",
  actionText: "#17439D",
};

export const DEFAULT_ACCELERATOR_IDENTITY_TONE_KEY: AcceleratorIdentityToneKey = "bfn_blue";

export const ACCELERATOR_IDENTITY_GRADIENT_OPTIONS = [
  {
    key: "bfn_blue",
    label: "BFN blue",
    avatarSurface: "linear-gradient(135deg, #2358C8 0%, #153A8D 100%)",
    shellSurface: "#F4F7FB",
    widgetSurface: "linear-gradient(135deg, #F8FBFF 0%, #EEF4FF 100%)",
  },
  {
    key: "royal_plum",
    label: "Royal plum",
    avatarSurface: "linear-gradient(135deg, #5A46C8 0%, #2D246C 100%)",
    shellSurface: "#F7F4FB",
    widgetSurface: "linear-gradient(135deg, #FBF9FF 0%, #F1ECFF 100%)",
  },
  {
    key: "deep_ocean",
    label: "Deep ocean",
    avatarSurface: "linear-gradient(135deg, #0F6C8D 0%, #12344F 100%)",
    shellSurface: "#F1F7FA",
    widgetSurface: "linear-gradient(135deg, #F6FBFD 0%, #EAF4F8 100%)",
  },
  {
    key: "forest_jade",
    label: "Forest jade",
    avatarSurface: "linear-gradient(135deg, #1B7A63 0%, #123D35 100%)",
    shellSurface: "#F2F8F5",
    widgetSurface: "linear-gradient(135deg, #F6FCFA 0%, #EAF6F2 100%)",
  },
  {
    key: "sunset_bronze",
    label: "Sunset bronze",
    avatarSurface: "linear-gradient(135deg, #9C5A2B 0%, #553117 100%)",
    shellSurface: "#F8F4EE",
    widgetSurface: "linear-gradient(135deg, #FCFAF7 0%, #F6EEE4 100%)",
  },
] as const satisfies ReadonlyArray<{
  key: AcceleratorIdentityToneKey;
  label: string;
  avatarSurface: string;
  shellSurface: string;
  widgetSurface: string;
}>;

const IDENTITY_CARD_TONES = ACCELERATOR_IDENTITY_GRADIENT_OPTIONS.reduce<Record<AcceleratorIdentityToneKey, AcceleratorIdentityCardTone>>((accumulator, option) => {
  accumulator[option.key] = {
    ...BASE_TONE,
    avatarSurface: option.avatarSurface,
    shellSurface: option.shellSurface,
    widgetSurface: option.widgetSurface,
  };
  return accumulator;
}, {} as Record<AcceleratorIdentityToneKey, AcceleratorIdentityCardTone>);

function hashSeed(seed: string) {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = ((hash << 5) - hash) + seed.charCodeAt(index);
    hash |= 0;
  }
  return Math.abs(hash);
}

export function resolveAcceleratorIdentityCardTone(seed: string | null | undefined) {
  const normalizedSeed = typeof seed === "string" && seed.trim().length > 0 ? seed.trim().toLowerCase() : "bfn-founder";
  const toneIndex = hashSeed(normalizedSeed) % ACCELERATOR_IDENTITY_GRADIENT_OPTIONS.length;
  const toneKey = ACCELERATOR_IDENTITY_GRADIENT_OPTIONS[toneIndex]?.key ?? DEFAULT_ACCELERATOR_IDENTITY_TONE_KEY;
  return IDENTITY_CARD_TONES[toneKey];
}

export function isAcceleratorIdentityToneKey(value: unknown): value is AcceleratorIdentityToneKey {
  return ACCELERATOR_IDENTITY_GRADIENT_OPTIONS.some((option) => option.key === value);
}

export function resolveAcceleratorIdentityToneKey(
  seed: string | null | undefined,
  preferredKey?: string | null,
): AcceleratorIdentityToneKey {
  if (isAcceleratorIdentityToneKey(preferredKey)) {
    return preferredKey;
  }

  const normalizedSeed = typeof seed === "string" && seed.trim().length > 0 ? seed.trim().toLowerCase() : "bfn-founder";
  const toneIndex = hashSeed(normalizedSeed) % ACCELERATOR_IDENTITY_GRADIENT_OPTIONS.length;
  return ACCELERATOR_IDENTITY_GRADIENT_OPTIONS[toneIndex]?.key ?? DEFAULT_ACCELERATOR_IDENTITY_TONE_KEY;
}

export function resolveAcceleratorIdentityCardToneWithKey(
  seed: string | null | undefined,
  preferredKey?: string | null,
) {
  const toneKey = resolveAcceleratorIdentityToneKey(seed, preferredKey);
  return {
    toneKey,
    tone: IDENTITY_CARD_TONES[toneKey],
  };
}
