"use client";

import { useCallback, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import type {
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import {
  persistRequestsWorkspaceState,
  sendManualRequestsWorkspaceCycle,
  type RequestsWorkspaceTransport,
} from "./requests-client";
import {
  buildRequestsWorkspacePresentationModel,
  type FrameBuilderState,
  type FrameWindow,
} from "./requests-workspace-shared";
import { buildRequestsFramePatchScript } from "./requests-frame-patch-script";

export function useAcceleratorRequestsController(args: {
  defaultDescription: string;
  founders: readonly AcceleratorRequestFounderOption[];
  initialFocusCycleKey?: string | null;
  initialFocusRequestSlug?: string | null;
  initialRequests: readonly AcceleratorRequestWorkspaceItem[];
  questionnairesHref?: string | null;
  sourceReference: string;
  transport: RequestsWorkspaceTransport;
}) {
  const router = useRouter();
  const pendingFocusSlugRef = useRef<string | null>(args.initialFocusRequestSlug ?? null);
  const pendingFocusCycleRef = useRef<string | null>(args.initialFocusCycleKey ?? null);
  const presentationModel = useMemo(
    () => buildRequestsWorkspacePresentationModel({
      founders: args.founders,
      requests: args.initialRequests,
    }),
    [args.founders, args.initialRequests],
  );

  const afterMutation = useCallback(() => {
    router.refresh();
  }, [router]);

  const persistRequest = useCallback(async (
    state: FrameBuilderState,
    mode: "draft" | "publish",
  ) => {
    const result = await persistRequestsWorkspaceState({
      mode,
      sourceReference: args.sourceReference,
      state,
      transport: args.transport,
    });
    if (result.ok && mode === "publish") {
      pendingFocusSlugRef.current = result.slug ?? null;
      pendingFocusCycleRef.current = null;
    }
    return result;
  }, [args.sourceReference, args.transport]);

  const sendManualRequest = useCallback(async (slug: string) => {
    const result = await sendManualRequestsWorkspaceCycle({
      slug,
      transport: args.transport,
    });
    if (result.ok) {
      pendingFocusSlugRef.current = slug;
      pendingFocusCycleRef.current = null;
    }
    return result;
  }, [args.transport]);

  const handleFrameReady = useCallback((frameWindow: FrameWindow) => {
    frameWindow.__parentBridge = {
      publishRequest: (state) => persistRequest(state, "publish"),
      saveDraft: (state) => persistRequest(state, "draft"),
      sendManualRequest,
      openLegacyEditor: (slug) => {
        if (!args.questionnairesHref) {
          return;
        }
        router.push(`${args.questionnairesHref}?request=${encodeURIComponent(slug)}`);
      },
      afterMutation,
    };
    frameWindow.__seedRequests = presentationModel.mappedRequests;
    frameWindow.__seedCompanies = presentationModel.mappedCompanies;
    frameWindow.__requestStats = presentationModel.requestStats;
    frameWindow.__requestDetailsById = presentationModel.requestDetailsById;
    frameWindow.__cycleFoundersById = presentationModel.cycleFoundersById;
    frameWindow.__pendingFocusSlug = pendingFocusSlugRef.current;
    frameWindow.__pendingFocusCycle = pendingFocusCycleRef.current;
    frameWindow.eval(buildRequestsFramePatchScript(args.defaultDescription));
  }, [
    afterMutation,
    args.defaultDescription,
    args.questionnairesHref,
    presentationModel.cycleFoundersById,
    presentationModel.mappedCompanies,
    presentationModel.mappedRequests,
    presentationModel.requestDetailsById,
    presentationModel.requestStats,
    persistRequest,
    router,
    sendManualRequest,
  ]);

  useEffect(() => {
    if (!args.questionnairesHref) {
      return;
    }

    prefetchInternalRouteOnce({
      href: args.questionnairesHref,
      router,
    });
  }, [args.questionnairesHref, router]);

  useEffect(() => {
    pendingFocusSlugRef.current = args.initialFocusRequestSlug ?? null;
    pendingFocusCycleRef.current = args.initialFocusCycleKey ?? null;
  }, [args.initialFocusCycleKey, args.initialFocusRequestSlug]);

  return {
    handleFrameReady,
  };
}
