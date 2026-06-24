// src/browser-extension/chrome-api.ts
function getChromeApi() {
  const chromeValue = globalThis.chrome;
  return chromeValue ? chromeValue : null;
}

// src/browser-extension/background.ts
var chromeApi = getChromeApi();
async function configureSidePanelBehavior() {
  if (!chromeApi?.sidePanel?.setPanelBehavior) {
    return;
  }
  await chromeApi.sidePanel.setPanelBehavior({
    openPanelOnActionClick: false
  });
}
chromeApi?.runtime?.onInstalled?.addListener(() => {
  void configureSidePanelBehavior();
});
chromeApi?.runtime?.onStartup?.addListener(() => {
  void configureSidePanelBehavior();
});
