"use client";

import { useEffect, useRef, useState } from "react";
import type { FrameWindow } from "./requests-workspace-shared";

export function AcceleratorRequestsFrame({
  onFrameReady,
  referenceHtml,
  title,
}: {
  onFrameReady: (frameWindow: FrameWindow) => void;
  referenceHtml: string;
  title: string;
}) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [frameLoaded, setFrameLoaded] = useState(false);

  useEffect(() => {
    if (!frameLoaded) return;
    const frameWindow = iframeRef.current?.contentWindow as FrameWindow | null;
    if (frameWindow) {
      onFrameReady(frameWindow);
    }
  }, [frameLoaded, onFrameReady]);

  return (
    <div className="h-full min-h-0 overflow-hidden bg-[#FBFBFA]">
      <iframe
        ref={iframeRef}
        srcDoc={referenceHtml}
        title={title}
        className="block h-full min-h-0 w-full border-0 bg-white"
        onLoad={() => {
          setFrameLoaded(true);
          const frameWindow = iframeRef.current?.contentWindow as FrameWindow | null;
          if (frameWindow) {
            onFrameReady(frameWindow);
          }
        }}
      />
    </div>
  );
}
