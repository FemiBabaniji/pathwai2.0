"use client";

import { useAcceleratorPortalSkin } from "./accelerator-portal-skin";
import { EditorialControlFrame } from "./editorial-control/EditorialControlFrame";
import { useEditorialControlController } from "./editorial-control/useEditorialControlController";

export function AcceleratorEditorialFounderContentControl() {
  const { theme } = useAcceleratorPortalSkin();
  const controller = useEditorialControlController();

  return <EditorialControlFrame controller={controller} theme={theme} />;
}
