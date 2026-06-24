"use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles } from "lucide-react";
import type { PortalControllerContext } from "@/lib/controller/types";
import {
  resolveAcceleratorAiHighlightTokens,
} from "@/lib/accelerator/ai-highlight";
import { WidgetLibraryDemoChatAssistant } from "@/components/accelerator/shell/WidgetLibraryDemoChatAssistant";
import type { PortalAssistantNextAction } from "@/lib/portal-ai/core/response";
import { PortalSidebarLayer } from "@/components/portal-system/PortalSidebarPrimitives";

export function PortalLiveAssistantDrawer(props: {
  founderName: string;
  startupName: string;
  assistantTenantLabel?: string | null;
  readinessScore?: number;
  controllerContext?: PortalControllerContext | null;
  aiHighlightColor?: string | null;
  showClosedShortcut?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onAssistantAction?: ((action: PortalAssistantNextAction) => Promise<void> | void) | null;
}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const open = props.open ?? internalOpen;
  const aiHighlight = useMemo(() => resolveAcceleratorAiHighlightTokens({
    configuredColor: props.aiHighlightColor,
    fallbackAccent: "#002A5C",
  }), [props.aiHighlightColor]);

  const setOpen = (nextOpen: boolean) => {
    if (props.open === undefined) {
      setInternalOpen(nextOpen);
    }
    props.onOpenChange?.(nextOpen);
  };

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <>
      {!open && props.showClosedShortcut !== false ? (
        <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border bg-white px-4 py-3 text-[11px] font-semibold shadow-[0_18px_38px_rgba(10,19,49,0.12)]"
            style={{
              borderColor: aiHighlight.accentBorder,
              color: aiHighlight.accent,
            }}
          >
            <Sparkles className="size-4" />
            Ask AI
          </button>
        </div>
      ) : null}

      {open ? (
        <PortalSidebarLayer
          open={open}
          zIndex={60}
          onDismiss={() => setOpen(false)}
        >
          <div className="min-h-0 flex-1 overflow-hidden p-3">
            <WidgetLibraryDemoChatAssistant
              founderName={props.founderName}
              startupName={props.startupName}
              assistantTenantLabel={props.assistantTenantLabel}
              readinessScore={props.readinessScore ?? 82}
              controllerContext={props.controllerContext}
              onAssistantAction={props.onAssistantAction}
              onClose={() => setOpen(false)}
            />
          </div>
        </PortalSidebarLayer>
      ) : null}
    </>
  );
}
