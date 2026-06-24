import crypto from "node:crypto";
import { pickPortalBannerName } from "@/lib/accelerator/display";
import { resolveFounderDocumentUrls } from "@/lib/accelerator/founder-document-access";
import { buildFounderPortalWorkspaceLinks } from "@/lib/accelerator/founder-workspace-links";
import type { AcceleratorPortalPageCanvasState } from "@/lib/accelerator/public-page-types";
import {
  resolveFounderPortalSurfaceContract,
} from "@/lib/accelerator/productization";
import {
  buildLoadedAcceleratorTemplateFromPublishedSnapshot,
  type AcceleratorPublishedSnapshot,
} from "@/lib/accelerator/published-snapshot";
import { buildBfnPortfolioRenderModel } from "@/lib/accelerator/portfolio/render-model";
import { projectAcceleratorPublishedSnapshotForViewer } from "@/lib/accelerator/portfolio/viewer-state";
import type { PublicPortalBoundaryResolution } from "@/lib/portal/public-boundary";

export type Params = Promise<{ slug: string }>;

export type ResolvedPublicPortalBoundary = Extract<PublicPortalBoundaryResolution, { ok: true }>;

export function humanizeEventType(eventType: string) {
  return eventType.replace(/_/g, " ");
}

export function isExpired(value?: string | null) {
  if (!value) return false;
  const expiresAt = new Date(value).getTime();
  if (Number.isNaN(expiresAt)) return false;
  return expiresAt < Date.now();
}

export function generateViewerToken(args: {
  forwardedFor?: string | null;
  realIp?: string | null;
  userAgent?: string | null;
}): string {
  const ip = args.forwardedFor?.split(",")[0].trim()
    || args.realIp
    || "unknown";
  const ua = args.userAgent || "unknown";
  return crypto.createHash("sha256").update(`${ip}:${ua}`).digest("hex").slice(0, 32);
}

export function buildAcceleratorPortalCanvasState(args: {
  portalName: string;
  slug: string;
  token?: string | null;
  invite?: string | null;
  latestChanges: string[];
  snapshot: AcceleratorPublishedSnapshot;
}): AcceleratorPortalPageCanvasState {
  const projectedSnapshot = projectAcceleratorPublishedSnapshotForViewer({
    snapshot: args.snapshot,
    viewer: {
      scopes: [],
      accessGates: [],
    },
  }).snapshot;
  const template = buildLoadedAcceleratorTemplateFromPublishedSnapshot(projectedSnapshot);
  const founderSurface = resolveFounderPortalSurfaceContract(
    template.productConfig ?? {
      runtimeFamily: projectedSnapshot.runtimeFamily,
    },
  );
  const dataPack = resolveFounderDocumentUrls({
    dataPack: projectedSnapshot.acceleratorDataPack,
    slug: args.slug,
    token: args.token ?? null,
    invite: args.invite ?? null,
    runtimeFamily: founderSurface.runtimeFamily,
    productPresetKey: template.productConfig?.presetKey ?? null,
  });
  const { directoryHref } = buildFounderPortalWorkspaceLinks({
    runtimeFamily: founderSurface.runtimeFamily,
    slug: args.slug,
    token: args.token ?? null,
    invite: args.invite ?? null,
  });
  const bannerRoomName = pickPortalBannerName({
    portalName: args.portalName,
    startupName: dataPack.startup.name,
    founderName: dataPack.founder.name,
  });

  return {
    shellRendererKey: founderSurface.shellRendererKey,
    runtimeFamily: founderSurface.runtimeFamily,
    bannerRoomName,
    directoryHref,
    tenantLabel: template.productConfig?.brandName ?? dataPack.branding.tenantName ?? null,
    template,
    dataPack,
    presentation: projectedSnapshot.acceleratorPresentation,
    portfolioState: projectedSnapshot.portfolioState ?? null,
    model: founderSurface.shellRendererKey === "accelerator_editorial_portfolio"
      ? buildBfnPortfolioRenderModel({
          dataPack,
          presentation: projectedSnapshot.acceleratorPresentation,
          portfolioState: projectedSnapshot.portfolioState ?? null,
          latestChanges: args.latestChanges,
          productConfig: template.productConfig ?? null,
        })
      : null,
  };
}
