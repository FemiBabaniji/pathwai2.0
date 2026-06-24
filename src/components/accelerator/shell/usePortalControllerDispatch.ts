"use client";

import { useState } from "react";
import type { PortalControllerContext } from "@/lib/controller/types";

export function usePortalControllerDispatch(controllerContext?: PortalControllerContext | null) {
  const [pendingAction, setPendingAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function dispatchInteraction(args: {
    interaction: string;
    payload?: Record<string, unknown>;
    successMessage?: string;
  }) {
    if (!controllerContext?.dispatchUrl) {
      setStatusMessage("This sample view is running without live interaction logging.");
      return;
    }

    setPendingAction(args.interaction);
    setStatusMessage(null);

    try {
      const response = await fetch(controllerContext.dispatchUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          packetId: controllerContext.packetId,
          portalId: controllerContext.portalId ?? null,
          portalSlug: controllerContext.portalSlug ?? null,
          token: controllerContext.token ?? null,
          invite: controllerContext.invite ?? null,
          type: "CLIENT_INTERACTION",
          actor: {
            type: "client",
          },
          payload: {
            interaction: args.interaction,
            ...(args.payload ?? {}),
          },
          visibilityImpact: "internal_only",
          requiresApproval: false,
        }),
      });

      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to record portal interaction.");
      }

      setStatusMessage(args.successMessage ?? "Interaction recorded.");
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : "Failed to record portal interaction.");
    } finally {
      setPendingAction(null);
    }
  }

  return {
    pendingAction,
    statusMessage,
    dispatchInteraction,
  };
}
