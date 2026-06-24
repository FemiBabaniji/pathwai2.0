import { getChromeApi } from "./chrome-api";

export type StoredBrowserExtensionSession = {
  appOrigin: string;
  sessionToken: string;
  sessionExpiresAt: string;
};

const SESSION_STORAGE_KEY = "coarrayIrccBrowserExtensionSession";

export async function loadStoredBrowserExtensionSession(): Promise<StoredBrowserExtensionSession | null> {
  const chromeApi = getChromeApi();
  if (!chromeApi?.storage?.local) {
    return null;
  }

  const payload = await chromeApi.storage.local.get(SESSION_STORAGE_KEY);
  const record = payload?.[SESSION_STORAGE_KEY];
  if (!record || typeof record !== "object") {
    return null;
  }

  const sessionRecord = record as Partial<Record<keyof StoredBrowserExtensionSession, unknown>>;
  const appOrigin = typeof sessionRecord.appOrigin === "string" ? sessionRecord.appOrigin.trim() : "";
  const sessionToken = typeof sessionRecord.sessionToken === "string" ? sessionRecord.sessionToken.trim() : "";
  const sessionExpiresAt = typeof sessionRecord.sessionExpiresAt === "string" ? sessionRecord.sessionExpiresAt.trim() : "";
  if (!appOrigin || !sessionToken || !sessionExpiresAt) {
    return null;
  }

  return {
    appOrigin,
    sessionToken,
    sessionExpiresAt,
  };
}

export async function saveStoredBrowserExtensionSession(session: StoredBrowserExtensionSession) {
  const chromeApi = getChromeApi();
  if (!chromeApi?.storage?.local) {
    return;
  }

  await chromeApi.storage.local.set({
    [SESSION_STORAGE_KEY]: session,
  });
}

export async function clearStoredBrowserExtensionSession() {
  const chromeApi = getChromeApi();
  if (!chromeApi?.storage?.local) {
    return;
  }

  await chromeApi.storage.local.remove(SESSION_STORAGE_KEY);
}
