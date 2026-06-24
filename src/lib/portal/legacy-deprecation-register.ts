export type LegacySeamKind = "route" | "fallback" | "adapter";
export type LegacySeamPhase = "observe" | "drain" | "delete";
export type LegacySeamOwner =
  | "public-runtime"
  | "hospitality-runtime"
  | "founder-runtime"
  | "ops-preview";

export type LegacySeamEntry = {
  id: string;
  kind: LegacySeamKind;
  phase: LegacySeamPhase;
  owner: LegacySeamOwner;
  files: string[];
  summary: string;
  replacement: string;
  telemetryKey: string;
  deleteWhen: string;
  notes?: string;
};

export const LEGACY_DEPRECATION_REGISTER: readonly LegacySeamEntry[] = [];

export type LegacySeamId = typeof LEGACY_DEPRECATION_REGISTER[number]["id"];

export const LEGACY_DEPRECATION_REGISTER_MAP: Readonly<Record<LegacySeamId, LegacySeamEntry>> = Object.freeze(
  {} as Record<LegacySeamId, LegacySeamEntry>,
);
