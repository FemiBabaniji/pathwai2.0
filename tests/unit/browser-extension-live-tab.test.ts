import { describe, expect, it, vi } from "vitest";
import type { ChromeApi, ChromeTab } from "@/browser-extension/chrome-api";
import { queryActiveBrowserTab, sendRuntimeMessageToTab } from "@/browser-extension/live-tab";

describe("browser extension live tab messaging", () => {
  it("returns the active tab when one is available", async () => {
    const tab: ChromeTab = { id: 7, url: "http://immigration-workspace-demo.lvh.me:3000/browser-extension-test" };
    const chromeApi: ChromeApi = {
      tabs: {
        query: vi.fn().mockResolvedValue([tab]),
        sendMessage: vi.fn(),
      },
    };

    await expect(queryActiveBrowserTab(chromeApi)).resolves.toEqual(tab);
  });

  it("injects the content script and retries when the initial tab message fails on a supported page", async () => {
    const sendMessage = vi.fn()
      .mockRejectedValueOnce(new Error("Could not establish connection. Receiving end does not exist."))
      .mockResolvedValueOnce({ fields: [{ fieldKey: "familyName" }] });
    const executeScript = vi.fn().mockResolvedValue(undefined);
    const tab: ChromeTab = { id: 7, url: "http://immigration-workspace-demo.lvh.me:3000/browser-extension-test" };
    const chromeApi: ChromeApi = {
      tabs: {
        query: vi.fn(),
        sendMessage,
      },
      scripting: {
        executeScript,
      },
    };

    const result = await sendRuntimeMessageToTab<{ fields: Array<{ fieldKey: string }> }>({
      chromeApi,
      tab,
      message: { type: "ircc.inspect-page" },
    });

    expect(result).toEqual({ fields: [{ fieldKey: "familyName" }] });
    expect(executeScript).toHaveBeenCalledWith({
      target: { tabId: 7 },
      files: ["content-script.js"],
    });
    expect(sendMessage).toHaveBeenCalledTimes(2);
  });

  it("does not attempt injection on unsupported pages", async () => {
    const sendMessage = vi.fn().mockRejectedValue(new Error("Could not establish connection. Receiving end does not exist."));
    const executeScript = vi.fn().mockResolvedValue(undefined);
    const tab: ChromeTab = { id: 7, url: "https://example.com/form" };
    const chromeApi: ChromeApi = {
      tabs: {
        query: vi.fn(),
        sendMessage,
      },
      scripting: {
        executeScript,
      },
    };

    const result = await sendRuntimeMessageToTab({
      chromeApi,
      tab,
      message: { type: "ircc.inspect-page" },
    });

    expect(result).toBeNull();
    expect(executeScript).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledTimes(1);
  });
});
