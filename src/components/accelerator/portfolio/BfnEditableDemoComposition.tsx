"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { buildFounderPortalPatchFromDraft, buildFounderProfileDraft, type FounderEditableWidgetId, type FounderProfileDraft } from "@/lib/accelerator/founder-profile-draft";
import {
  buildBfnSamplePortalDataPack,
  buildBfnSamplePortalPresentation,
  buildBfnSamplePortalTemplate,
} from "@/lib/accelerator/demo/bfn-sample-portal";
import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { AcceleratorResourceCard } from "@/components/accelerator/sections/types";
import { SkeletonCircle, SkeletonLine, SkeletonSurface } from "@/components/accelerator/loading";
import { BfnStartupPortfolioShell } from "@/components/accelerator/shell/BfnStartupPortfolioShell";
import {
  resolveAcceleratorDocumentPortalGroup,
  type AcceleratorDocumentContentOrigin,
} from "@/lib/accelerator/document-metadata";
import {
  WidgetLibraryDemoEditingProvider,
  type WidgetLibraryDemoDocumentInput,
} from "@/components/accelerator/shell/WidgetLibraryDemoEditingContext";
import {
  DEFAULT_BFN_COMPOSER_LAYOUT,
  normalizeBfnComposerLayout,
  type BfnComposerLayout,
} from "@/components/accelerator/shell/bfn-composer-layout";
import type { PortalControllerContext } from "@/lib/controller/types";

const SESSION_ROUTE = "/api/widget-library-demo/session";
const ASSET_ROUTE = "/api/widget-library-demo/assets";
const DEMO_PORTAL_SLUG = "widget-library-demo";

function readStoredComposerLayout(sessionToken: string | null) {
  if (!sessionToken || typeof window === "undefined") {
    return DEFAULT_BFN_COMPOSER_LAYOUT;
  }

  try {
    const raw = window.localStorage.getItem(`widget-library-demo-layout:${sessionToken}`);
    if (!raw) return DEFAULT_BFN_COMPOSER_LAYOUT;
    return normalizeBfnComposerLayout(JSON.parse(raw) as {
      left?: unknown;
      right?: unknown;
    });
  } catch {
    return DEFAULT_BFN_COMPOSER_LAYOUT;
  }
}

function isDocumentLikeResource(resource: AcceleratorResourceCard) {
  const href = (resource.href ?? "").toLowerCase();
  const label = `${(resource.label ?? "").toLowerCase()} ${(resource.description ?? "").toLowerCase()}`;

  return resource.kind === "deck"
    || resource.kind === "document"
    || href.endsWith(".pdf")
    || href.endsWith(".doc")
    || href.endsWith(".docx")
    || href.endsWith(".ppt")
    || href.endsWith(".pptx")
    || label.includes("deck")
    || label.includes("one pager")
    || label.includes("one-pager")
    || label.includes("brief")
    || label.includes("pdf");
}

function isVideoResource(resource: AcceleratorResourceCard) {
  const href = (resource.href ?? "").toLowerCase();
  const label = `${(resource.label ?? "").toLowerCase()} ${(resource.description ?? "").toLowerCase()}`;

  return href.includes("youtube.com")
    || href.includes("youtu.be")
    || href.includes("vimeo.com")
    || href.includes("loom.com")
    || label.includes("video")
    || label.includes("demo");
}

function createDocumentResource(item: WidgetLibraryDemoDocumentInput) {
  const label = item.label.trim() || "Untitled document";
  const description = item.description.trim() || null;
  const href = item.href.trim() || null;
  const contentOrigin = item.contentOrigin ?? (href ? "external" : null) as AcceleratorDocumentContentOrigin | null;

  return {
    label,
    description,
    href,
    kind: item.kind,
    portalGroup: resolveAcceleratorDocumentPortalGroup({
      label,
      description,
      href,
      kind: item.kind,
    }),
    ...(contentOrigin ? { contentOrigin } : {}),
    ...(item.contentType ? { contentType: item.contentType } : {}),
  } satisfies AcceleratorResourceCard;
}

export function BfnEditableDemoComposition() {
  const searchParams = useSearchParams();
  const template = useMemo(() => buildBfnSamplePortalTemplate(), []);
  const [dataPack, setDataPack] = useState<AcceleratorDataPack>(() => buildBfnSamplePortalDataPack());
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [composerLayout, setComposerLayout] = useState<BfnComposerLayout>(DEFAULT_BFN_COMPOSER_LAYOUT);
  const [latestChanges, setLatestChanges] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingWidgetId, setSavingWidgetId] = useState<"venture_website" | "documents" | "intro_video" | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const presentation = useMemo(
    () => buildBfnSamplePortalPresentation(template, dataPack),
    [dataPack, template],
  );
  const founderProfile = useMemo(() => buildFounderProfileDraft(dataPack), [dataPack]);
  const controllerContext = useMemo<PortalControllerContext | null>(() => {
    if (!sessionToken) return null;
    return {
      dispatchUrl: "/api/widget-library-demo/interactions",
      packetId: sessionToken,
      portalSlug: DEMO_PORTAL_SLUG,
      token: sessionToken,
    };
  }, [sessionToken]);

  const loadSessionSnapshot = useCallback(async (quiet = false) => {
    try {
      if (!quiet) {
        setLoading(true);
      }

      const response = await fetch(SESSION_ROUTE, {
        method: "GET",
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => null)) as {
        error?: string;
        dataPack?: AcceleratorDataPack;
        recentActivity?: string[];
        session?: { token?: string | null };
      } | null;

      if (!response.ok) {
        throw new Error(payload?.error || "Failed to load widget-library demo session.");
      }

      setDataPack(payload?.dataPack ?? buildBfnSamplePortalDataPack());
      setLatestChanges(Array.isArray(payload?.recentActivity) ? payload.recentActivity : []);
      const nextToken = payload?.session?.token ?? null;
      setSessionToken(nextToken);
      setComposerLayout(readStoredComposerLayout(nextToken));
      setSaveError(null);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Failed to load widget-library demo session.");
    } finally {
      if (!quiet) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let ignore = false;

    async function loadSession() {
      await loadSessionSnapshot();
      if (ignore) return;
    }

    void loadSession();
    return () => {
      ignore = true;
    };
  }, [loadSessionSnapshot]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    const handleRefresh = () => {
      void loadSessionSnapshot(true);
    };

    window.addEventListener("widget-library-demo-session-refresh", handleRefresh);
    return () => {
      window.removeEventListener("widget-library-demo-session-refresh", handleRefresh);
    };
  }, [loadSessionSnapshot]);

  useEffect(() => {
    if (!sessionToken || typeof window === "undefined") return;
    if (searchParams.get("reset") !== "1") return;

    window.localStorage.removeItem(`widget-library-demo-layout:${sessionToken}`);
    setComposerLayout(DEFAULT_BFN_COMPOSER_LAYOUT);

    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.delete("reset");
    window.history.replaceState({}, "", nextUrl.toString());
  }, [searchParams, sessionToken]);

  const persistPatch = useCallback(async (patch: unknown) => {
    const response = await fetch(SESSION_ROUTE, {
      method: "PATCH",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ patch }),
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      dataPack?: AcceleratorDataPack;
      recentActivity?: string[];
      session?: { token?: string | null };
    } | null;

    if (!response.ok) {
      throw new Error(payload?.error || "Failed to save widget-library demo session.");
    }

    const nextDataPack = payload?.dataPack ?? dataPack;
    setDataPack(nextDataPack);
    setLatestChanges(Array.isArray(payload?.recentActivity) ? payload.recentActivity : []);
    setSessionToken(payload?.session?.token ?? sessionToken);
    setSaveError(null);
    return nextDataPack;
  }, [dataPack, sessionToken]);

  const saveFounderWidget = useCallback(async (args: {
    widgetId: FounderEditableWidgetId;
    updates: Partial<FounderProfileDraft>;
    successMessage?: string;
  }) => {
    const nextDraft = {
      ...founderProfile,
      ...args.updates,
    };
    const nextDataPack = await persistPatch(buildFounderPortalPatchFromDraft(nextDraft));
    setStatusMessage(args.successMessage ?? "Founder widget updated.");
    return buildFounderProfileDraft(nextDataPack);
  }, [founderProfile, persistPatch]);

  const uploadAsset = useCallback(async (file: File) => {
    const formData = new FormData();
    formData.set("file", file);

    const response = await fetch(ASSET_ROUTE, {
      method: "POST",
      credentials: "same-origin",
      body: formData,
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      url?: string;
      fileName?: string;
      contentType?: string;
      size?: number;
    } | null;

    if (!response.ok || !payload?.url || !payload.fileName || !payload.contentType || typeof payload.size !== "number") {
      throw new Error(payload?.error || "Failed to upload asset.");
    }

    return {
      url: payload.url,
      fileName: payload.fileName,
      contentType: payload.contentType,
      size: payload.size,
    };
  }, []);

  const saveWebsite = useCallback(async (args: { href: string }) => {
    setSavingWidgetId("venture_website");
    setStatusMessage(null);

    try {
      await persistPatch({
        startup: {
          website: args.href.trim() || null,
        },
      });
      setStatusMessage("Website embed updated.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Failed to save website embed.");
      throw error;
    } finally {
      setSavingWidgetId(null);
    }
  }, [persistPatch]);

  const saveDocuments = useCallback(async (args: { items: WidgetLibraryDemoDocumentInput[] }) => {
    setSavingWidgetId("documents");
    setStatusMessage(null);

    try {
      const preservedResources = dataPack.documents.resources.filter((resource) => !isDocumentLikeResource(resource));
      const normalizedItems = args.items
        .map(createDocumentResource)
        .filter((item) => Boolean(item.href));
      const deck = normalizedItems.find((item) => item.kind === "deck") ?? null;
      const documentResources = normalizedItems.filter((item) => item.kind !== "deck");

      await persistPatch({
        documents: {
          deck,
          resources: [...preservedResources, ...documentResources],
        },
      });
      setStatusMessage("Document widget updated.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Failed to save documents.");
      throw error;
    } finally {
      setSavingWidgetId(null);
    }
  }, [dataPack.documents.resources, persistPatch]);

  const saveIntroVideo = useCallback(async (args: {
    href: string;
    label: string;
    description: string;
  }) => {
    setSavingWidgetId("intro_video");
    setStatusMessage(null);

    try {
      const preservedResources = dataPack.documents.resources.filter((resource) => !isVideoResource(resource));
      const href = args.href.trim();
      const label = args.label.trim() || "Intro video";
      const description = args.description.trim() || null;

      await persistPatch({
        startup: {
          demoUrl: href || null,
        },
        documents: {
          resources: href
            ? [
                ...preservedResources,
                {
                  label,
                  description,
                  href,
                  kind: "link",
                } satisfies AcceleratorResourceCard,
              ]
            : preservedResources,
        },
      });
      setStatusMessage("Video embed updated.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Failed to save intro video.");
      throw error;
    } finally {
      setSavingWidgetId(null);
    }
  }, [dataPack.documents.resources, persistPatch]);

  return (
    <WidgetLibraryDemoEditingProvider
      value={{
        enabled: true,
        dataPack,
        savingWidgetId,
        statusMessage: saveError ?? statusMessage,
        saveWebsite,
        saveDocuments,
        saveIntroVideo,
        uploadAsset,
      }}
    >
      <BfnStartupPortfolioShell
        template={template}
        dataPack={dataPack}
        presentation={presentation}
        composerMode
        controllerContext={controllerContext}
        latestChanges={latestChanges}
        composerLayout={composerLayout}
        onComposerLayoutChange={(nextLayout) => {
          const normalizedLayout = normalizeBfnComposerLayout(nextLayout);
          setComposerLayout(normalizedLayout);
          if (sessionToken && typeof window !== "undefined") {
            window.localStorage.setItem(
              `widget-library-demo-layout:${sessionToken}`,
              JSON.stringify(normalizedLayout),
            );
          }
        }}
        demoEditing={{
          profile: founderProfile,
          statusMessage: saveError ?? statusMessage,
          saveWidget: saveFounderWidget,
        }}
      />
      {loading ? (
        <div className="fixed bottom-4 left-4 z-20 w-[min(320px,calc(100vw-2rem))]">
          <SkeletonSurface className="rounded-[18px] border-[rgba(27,27,24,0.08)] bg-[rgba(255,255,255,0.96)] px-4 py-4 shadow-[0_18px_40px_rgba(24,23,20,0.12)] backdrop-blur">
            <div className="flex items-start gap-3">
              <SkeletonCircle className="h-9 w-9 rounded-[10px]" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-[#87857C]">
                  Widget library demo
                </div>
                <div className="mt-1 text-[13px] font-medium text-[#1B1B18]">
                  Loading demo session…
                </div>
                <div className="mt-3 space-y-2">
                  <SkeletonLine className="w-[78%]" />
                  <SkeletonLine className="w-[52%]" />
                </div>
              </div>
            </div>
          </SkeletonSurface>
        </div>
      ) : null}
    </WidgetLibraryDemoEditingProvider>
  );
}
