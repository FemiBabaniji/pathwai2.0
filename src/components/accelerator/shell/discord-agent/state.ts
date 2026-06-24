import { buildDefaultAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/defaults";
import { normalizeAcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/schema";
import type { AcceleratorDiscordAgentConfig } from "@/lib/accelerator/discord-agent/types";

export type DiscordAgentEditorPersistenceScope = "session" | "local_browser";

type DiscordAgentEditorStateRecord = {
  draftConfig?: unknown;
  publishedConfig?: unknown;
  lastSavedAt?: unknown;
  lastPublishedAt?: unknown;
};

export type ResolvedDiscordAgentEditorState = {
  draftConfig: AcceleratorDiscordAgentConfig;
  publishedConfig: AcceleratorDiscordAgentConfig;
  lastSavedAt: string | null;
  lastPublishedAt: string | null;
  persistenceScope: DiscordAgentEditorPersistenceScope;
};

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readTimestamp(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

export function buildDiscordAgentEditorStorageKey(portalKey: string | null | undefined) {
  const normalizedPortalKey = typeof portalKey === "string" && portalKey.trim().length > 0
    ? portalKey.trim()
    : "draft";
  return `coarray:accelerator:discord-agent:${normalizedPortalKey}`;
}

export function areDiscordAgentConfigsEqual(
  left: AcceleratorDiscordAgentConfig,
  right: AcceleratorDiscordAgentConfig,
) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export function resolveDiscordAgentEditorState(args: {
  publishedConfig?: unknown;
  storedState?: unknown;
}): ResolvedDiscordAgentEditorState {
  const sessionPublishedConfig = normalizeAcceleratorDiscordAgentConfig(
    args.publishedConfig ?? buildDefaultAcceleratorDiscordAgentConfig(),
  );
  const storedRecord = asRecord(args.storedState) as DiscordAgentEditorStateRecord | null;

  if (!storedRecord) {
    return {
      draftConfig: sessionPublishedConfig,
      publishedConfig: sessionPublishedConfig,
      lastSavedAt: null,
      lastPublishedAt: null,
      persistenceScope: "session",
    };
  }

  const publishedConfig = storedRecord.publishedConfig !== undefined
    ? normalizeAcceleratorDiscordAgentConfig(storedRecord.publishedConfig)
    : sessionPublishedConfig;
  const draftConfig = storedRecord.draftConfig !== undefined
    ? normalizeAcceleratorDiscordAgentConfig(storedRecord.draftConfig)
    : publishedConfig;

  return {
    draftConfig,
    publishedConfig,
    lastSavedAt: readTimestamp(storedRecord.lastSavedAt),
    lastPublishedAt: readTimestamp(storedRecord.lastPublishedAt),
    persistenceScope: "local_browser",
  };
}

export function readDiscordAgentEditorStateFromStorage(
  storage: Pick<Storage, "getItem">,
  key: string,
) {
  try {
    const raw = storage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function writeDiscordAgentEditorStateToStorage(
  storage: Pick<Storage, "setItem">,
  key: string,
  state: Omit<ResolvedDiscordAgentEditorState, "persistenceScope">,
) {
  storage.setItem(key, JSON.stringify({
    draftConfig: state.draftConfig,
    publishedConfig: state.publishedConfig,
    lastSavedAt: state.lastSavedAt,
    lastPublishedAt: state.lastPublishedAt,
  }));
}
