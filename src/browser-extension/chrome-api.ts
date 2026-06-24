export type ChromeStorageArea = {
  get: (key: string) => Promise<Record<string, unknown>>;
  set: (value: Record<string, unknown>) => Promise<void>;
  remove: (key: string) => Promise<void>;
};

export type ChromeTab = {
  active?: boolean | null;
  id?: number | null;
  status?: string | null;
  title?: string | null;
  url?: string | null;
} & Record<string, unknown>;

export type ChromeApi = {
  storage?: {
    local?: ChromeStorageArea;
  };
  tabs?: {
    query: (queryInfo: Record<string, unknown>) => Promise<ChromeTab[]>;
    sendMessage: <T>(tabId: number, message: unknown) => Promise<T>;
    onActivated?: {
      addListener: (listener: (activeInfo: { tabId: number; windowId: number }) => void | Promise<void>) => void;
    };
    onUpdated?: {
      addListener: (
        listener: (
          tabId: number,
          changeInfo: { status?: string; url?: string } & Record<string, unknown>,
          tab: ChromeTab,
        ) => void | Promise<void>,
      ) => void;
    };
  };
  sidePanel?: {
    open: (options: { tabId: number }) => Promise<void>;
    setPanelBehavior: (options: { openPanelOnActionClick: boolean }) => Promise<void>;
  };
  scripting?: {
    executeScript: (injection: {
      files: string[];
      target: {
        allFrames?: boolean;
        tabId: number;
      };
    }) => Promise<unknown>;
  };
  runtime?: {
    onInstalled?: { addListener: (listener: () => void | Promise<void>) => void };
    onStartup?: { addListener: (listener: () => void | Promise<void>) => void };
    onMessage?: {
      addListener: (listener: (message: unknown, sender: unknown, sendResponse: (value: unknown) => void) => void) => void;
    };
    sendMessage?: (message: unknown) => void;
  };
};

export function getChromeApi(): ChromeApi | null {
  const chromeValue = (globalThis as typeof globalThis & { chrome?: unknown }).chrome;
  return chromeValue ? chromeValue as ChromeApi : null;
}
