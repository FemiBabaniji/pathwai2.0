import { getChromeApi } from "./chrome-api";
import { fillIrccPage, inspectIrccPage } from "./content-script-core";
import type { BrowserExtensionRuntimeMessage } from "./messages";

const chromeApi = getChromeApi();
const contentScriptScope = globalThis as typeof globalThis & {
  __coarrayIrccAutofillContentScriptAttached?: boolean;
};

function isBrowserExtensionRuntimeMessage(message: unknown): message is BrowserExtensionRuntimeMessage {
  if (!message || typeof message !== "object") {
    return false;
  }

  const record = message as {
    type?: unknown;
    suggestions?: unknown;
  };
  if (record.type === "ircc.inspect-page") {
    return true;
  }

  return record.type === "ircc.fill-page" && Array.isArray(record.suggestions);
}

if (!contentScriptScope.__coarrayIrccAutofillContentScriptAttached && chromeApi?.runtime?.onMessage) {
  contentScriptScope.__coarrayIrccAutofillContentScriptAttached = true;
  chromeApi.runtime.onMessage.addListener((message: unknown, _sender: unknown, sendResponse: (value: unknown) => void) => {
    if (!isBrowserExtensionRuntimeMessage(message)) {
      return;
    }

    if (message?.type === "ircc.inspect-page") {
      sendResponse(inspectIrccPage(document, window.location.href));
      return;
    }

    if (message?.type === "ircc.fill-page") {
      sendResponse(fillIrccPage({
        document,
        pageUrl: window.location.href,
        suggestions: message.suggestions,
      }));
    }
  });
}
