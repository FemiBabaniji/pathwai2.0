// src/browser-extension/chrome-api.ts
function getChromeApi() {
  const chromeValue = globalThis.chrome;
  return chromeValue ? chromeValue : null;
}

// src/browser-extension/session-store.ts
var SESSION_STORAGE_KEY = "coarrayIrccBrowserExtensionSession";
async function loadStoredBrowserExtensionSession() {
  const chromeApi2 = getChromeApi();
  if (!chromeApi2?.storage?.local) {
    return null;
  }
  const payload = await chromeApi2.storage.local.get(SESSION_STORAGE_KEY);
  const record = payload?.[SESSION_STORAGE_KEY];
  if (!record || typeof record !== "object") {
    return null;
  }
  const appOrigin = typeof record.appOrigin === "string" ? record.appOrigin.trim() : "";
  const sessionToken = typeof record.sessionToken === "string" ? record.sessionToken.trim() : "";
  const sessionExpiresAt = typeof record.sessionExpiresAt === "string" ? record.sessionExpiresAt.trim() : "";
  if (!appOrigin || !sessionToken || !sessionExpiresAt) {
    return null;
  }
  return {
    appOrigin,
    sessionToken,
    sessionExpiresAt
  };
}
async function clearStoredBrowserExtensionSession() {
  const chromeApi2 = getChromeApi();
  if (!chromeApi2?.storage?.local) {
    return;
  }
  await chromeApi2.storage.local.remove(SESSION_STORAGE_KEY);
}

// src/browser-extension/popup.ts
var chromeApi = getChromeApi();
async function openSidePanelFromPopup() {
  if (!chromeApi?.tabs?.query || !chromeApi?.sidePanel?.open) {
    return false;
  }
  const [activeTab] = await chromeApi.tabs.query({ active: true, currentWindow: true });
  if (!activeTab?.id) {
    return false;
  }
  await chromeApi.sidePanel.open({ tabId: activeTab.id });
  return true;
}
function renderPopup(container, session) {
  const sessionLabel = session ? `Connected to ${session.appOrigin}` : "No active CoArray browser-extension session";
  container.innerHTML = `
    <div style="display:grid;gap:12px;font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;color:#172033;">
      <div style="display:grid;gap:4px;">
        <div style="font-size:13px;font-weight:700;">CoArray IRCC Autofill</div>
        <div style="font-size:12px;line-height:1.5;color:#5F6675;">${sessionLabel}</div>
      </div>
      <div style="display:flex;gap:8px;">
        <button data-action="open" style="flex:1;border:0;border-radius:10px;background:#172033;color:#fff;padding:10px 12px;font-size:12px;font-weight:600;cursor:pointer;">
          Open side panel
        </button>
        ${session ? `
          <button data-action="disconnect" style="border:1px solid #D6DCE8;border-radius:10px;background:#fff;color:#172033;padding:10px 12px;font-size:12px;font-weight:600;cursor:pointer;">
            Reset
          </button>
        ` : ""}
      </div>
    </div>
  `;
  const openButton = container.querySelector('button[data-action="open"]');
  openButton?.addEventListener("click", () => {
    void (async () => {
      try {
        const opened = await openSidePanelFromPopup();
        if (opened) {
          window.close();
        }
      } catch (error) {
        console.error("Failed to open browser-extension side panel from popup:", error);
      }
    })();
  });
  const disconnectButton = container.querySelector('button[data-action="disconnect"]');
  disconnectButton?.addEventListener("click", async () => {
    await clearStoredBrowserExtensionSession();
    renderPopup(container, null);
  });
}
async function bootstrapPopup() {
  const container = document.getElementById("root");
  if (!container) {
    return;
  }
  const session = await loadStoredBrowserExtensionSession();
  renderPopup(container, session);
}
void bootstrapPopup();
