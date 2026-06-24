import { isAllowedIrccPageUrl } from "@/lib/immigration/browser-extension/registry";
import type { ChromeApi, ChromeTab } from "./chrome-api";
import type { BrowserExtensionRuntimeMessage } from "./messages";

export async function queryActiveBrowserTab(chromeApi: ChromeApi | null): Promise<ChromeTab | null> {
  if (!chromeApi?.tabs?.query) {
    return null;
  }

  const [activeTab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
  return activeTab ?? null;
}

async function injectContentScript(chromeApi: ChromeApi | null, tabId: number) {
  if (!chromeApi?.scripting?.executeScript) {
    return false;
  }

  try {
    await chromeApi.scripting.executeScript({
      target: { tabId },
      files: ["content-script.js"],
    });
    return true;
  } catch {
    return false;
  }
}

export async function sendRuntimeMessageToTab<T>(args: {
  chromeApi: ChromeApi | null;
  message: BrowserExtensionRuntimeMessage;
  tab: ChromeTab | null;
}): Promise<T | null> {
  const tabId = args.tab?.id;
  if (!tabId || !args.chromeApi?.tabs?.sendMessage) {
    return null;
  }

  try {
    return await args.chromeApi.tabs.sendMessage(tabId, args.message) as T;
  } catch {
    const pageUrl = typeof args.tab?.url === "string" ? args.tab.url : null;
    if (!pageUrl || !isAllowedIrccPageUrl(pageUrl)) {
      return null;
    }

    const injected = await injectContentScript(args.chromeApi, tabId);
    if (!injected) {
      return null;
    }

    try {
      return await args.chromeApi.tabs.sendMessage(tabId, args.message) as T;
    } catch {
      return null;
    }
  }
}
