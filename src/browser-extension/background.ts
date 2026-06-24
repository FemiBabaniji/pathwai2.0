import { getChromeApi } from "./chrome-api";

const chromeApi = getChromeApi();

async function configureSidePanelBehavior() {
  if (!chromeApi?.sidePanel?.setPanelBehavior) {
    return;
  }

  await chromeApi.sidePanel.setPanelBehavior({
    openPanelOnActionClick: false,
  });
}

chromeApi?.runtime?.onInstalled?.addListener(() => {
  void configureSidePanelBehavior();
});

chromeApi?.runtime?.onStartup?.addListener(() => {
  void configureSidePanelBehavior();
});
