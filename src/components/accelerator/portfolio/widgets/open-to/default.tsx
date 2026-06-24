"use client";

import { useMemo, useState, type ReactNode } from "react";
import { ArrowUpRight, Loader2 } from "lucide-react";
import { OpenToCard } from "@/components/accelerator/portfolio/widgets/open-to/primitives/OpenToCard";
import { buildOpenToCardPrimitivesFromRows } from "@/lib/accelerator/open-to-card-primitives";
import type { OpenToRenderEntry } from "@/lib/accelerator/portfolio";
import type { PortalControllerContext } from "@/lib/controller/types";
import { useFounderPortalEditing } from "@/components/accelerator/shell/FounderPortalEditingContext";
import { WidgetChrome } from "../../WidgetChrome";

export function OpenToDefault({
  widget,
  actions,
  controllerContext,
  isPreviewSurface = false,
}: {
  widget: OpenToRenderEntry;
  actions?: ReactNode;
  controllerContext?: PortalControllerContext | null;
  isPreviewSurface?: boolean;
}) {
  const founderEditing = useFounderPortalEditing();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [requestedKeys, setRequestedKeys] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const isActionable = useMemo(
    () => Boolean(controllerContext?.dispatchUrl) && (isPreviewSurface || !founderEditing.canEdit),
    [controllerContext?.dispatchUrl, founderEditing.canEdit, isPreviewSurface],
  );
  const cards = useMemo(
    () => buildOpenToCardPrimitivesFromRows(widget.defaultState.previewRows),
    [widget.defaultState.previewRows],
  );

  async function requestConnection(row: OpenToRenderEntry["defaultState"]["previewRows"][number]) {
    if (!controllerContext?.dispatchUrl) return;

    const requestKey = `${row.label}:${row.value}`;
    setPendingKey(requestKey);
    setError(null);
    setFeedback(null);

    try {
      const response = await fetch(controllerContext.dispatchUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          packetId: controllerContext.packetId,
          portalId: controllerContext.portalId ?? null,
          portalSlug: controllerContext.portalSlug ?? null,
          token: controllerContext.token ?? null,
          invite: controllerContext.invite ?? null,
          type: "CLIENT_INTERACTION",
          actor: {
            type: "client",
            id: null,
          },
          visibilityImpact: "internal_only",
          requiresApproval: false,
          payload: {
            interaction: "open_to_connection_requested",
            widgetId: "open_to",
            connectionLabel: row.label,
            connectionValue: row.value,
            sourceLabel: row.sourceLabel ?? null,
            surface: isPreviewSurface ? "preview" : "public",
          },
        }),
      });

      const payload = await response.json().catch(() => null) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to request a connection.");
      }

      setRequestedKeys((current) => (current.includes(requestKey) ? current : [...current, requestKey]));
      setFeedback(`Connection request sent for ${row.label.toLowerCase()}. The founder will see it in their portal activity.`);
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("widget-library-demo-session-refresh"));
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to request a connection.");
    } finally {
      setPendingKey(null);
    }
  }

  return (
    <WidgetChrome
      eyebrow={widget.defaultState.eyebrow}
      title={widget.defaultState.title}
      surface="default"
      headerless
      actions={actions}
      cardStyle={{
        background: "transparent",
        boxShadow: "none",
        border: "none",
        padding: 0,
        gap: 0,
        borderRadius: 0,
        overflow: "visible",
      }}
    >
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8B9099]">
              {widget.defaultState.eyebrow}
            </div>
            <div className="mt-1 text-[14px] leading-[1.45] text-[#666B75]">
              Members can tap a lane below to request a warm introduction.
            </div>
          </div>

          {actions ? (
            <div className="flex items-center gap-2">{actions}</div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          {cards.map((card) => {
            const requestKey = `${card.label}:${card.description}`;
            const isPending = pendingKey === requestKey;
            const isRequested = requestedKeys.includes(requestKey);
            const statusLabel = isPending
              ? "Sending"
              : isRequested
                ? "Requested"
                : "Connect";

            return (
              <OpenToCard
                key={card.id}
                card={card}
                onClick={isActionable && !isPending && !isRequested
                  ? () => {
                      void requestConnection({
                        label: card.label,
                        sourceLabel: card.sourceLabel ?? undefined,
                        value: card.description,
                      });
                    }
                  : null}
                accessory={(
                  <span
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E1E4EA] bg-white px-3 text-[13px] font-semibold text-[#111318] transition ${
                      isActionable ? "group-hover:border-[#D5D9E1]" : ""
                    } ${isActionable && (isPending || isRequested) ? "opacity-75" : ""}`}
                  >
                    {isPending ? <Loader2 size={13} className="animate-spin" /> : null}
                    {statusLabel}
                    {!isPending ? <ArrowUpRight size={11} /> : null}
                  </span>
                )}
              />
            );
          })}
        </div>
      </div>
      {feedback ? (
        <div className="mt-2 text-[13px] leading-6 text-[#5F5547]">
          {feedback}
        </div>
      ) : null}
      {error ? (
        <div className="mt-2 text-[13px] leading-6 text-[#8A3A2A]">
          {error}
        </div>
      ) : null}
    </WidgetChrome>
  );
}
