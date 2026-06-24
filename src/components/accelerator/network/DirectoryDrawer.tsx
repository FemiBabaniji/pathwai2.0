"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { InternalPrefetchAnchor } from "@/components/shared/InternalPrefetchAnchor";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import type { AcceleratorNetworkDirectoryMatch } from "@/lib/accelerator/network-directory/types";
import type { NetworkDirectoryBranding } from "./directory-branding";
import { buildProfilePortalHref } from "./directory-page-helpers";
import { readVisibleWebsite } from "./directory-page-view-helpers";
import { useEscapeToClose, useLockDocumentScroll } from "./directory-overlay-hooks";
import { DirectoryDetailSections } from "./DirectoryDrawerDetailSections";
import { DirectoryFounderWorkspaceOverlay } from "./DirectoryFounderWorkspaceOverlay";

type DirectoryDrilldownVariant = "profile_drawer" | "founder_workspace";

function DrawerCloseButton({
  className,
  iconClassName = "h-[16px] w-[16px]",
  onClick,
  srLabel,
}: {
  className: string;
  iconClassName?: string;
  onClick: () => void;
  srLabel: string;
}) {
  return (
    <button type="button" onClick={onClick} className={className}>
      <X className={iconClassName} strokeWidth={1.8} />
      <span className="sr-only">{srLabel}</span>
    </button>
  );
}

export function DirectoryDrawer({
  accessPortalSlug,
  accessToken,
  accessiblePortalSlugs,
  allowCrossPortalNavigation = false,
  branding,
  inviteToken,
  close,
  drilldownVariant = "profile_drawer",
  match,
  open,
}: {
  accessPortalSlug?: string | null;
  accessToken?: string | null;
  accessiblePortalSlugs?: readonly string[] | null;
  allowCrossPortalNavigation?: boolean;
  branding: NetworkDirectoryBranding;
  inviteToken?: string | null;
  close: () => void;
  drilldownVariant?: DirectoryDrilldownVariant;
  match: AcceleratorNetworkDirectoryMatch | null;
  open: boolean;
}) {
  const router = useRouter();
  useEscapeToClose(open, close);
  useLockDocumentScroll(open, { mobileOnly: drilldownVariant !== "founder_workspace" });

  const profile = match?.profile ?? null;
  const portalHref = profile
    ? buildProfilePortalHref({
        accessPortalSlug,
        accessToken,
        accessiblePortalSlugs,
        allowCrossPortalNavigation,
        inviteToken,
        profile,
      })
    : null;
  const website = profile ? readVisibleWebsite(profile) : null;

  useEffect(() => {
    if (!match || !open || !portalHref) {
      return;
    }

    prefetchInternalRouteOnce({
      href: portalHref,
      router,
    });
  }, [match, open, portalHref, router]);

  if (!match) return null;

  if (drilldownVariant === "founder_workspace") {
    return (
      <DirectoryFounderWorkspaceOverlay
        branding={branding}
        close={close}
        match={match}
        open={open}
        website={website}
      />
    );
  }

  return (
    <DirectoryProfileDrawerOverlay
      branding={branding}
      close={close}
      match={match}
      open={open}
      portalHref={portalHref}
      website={website}
    />
  );
}

function DirectoryProfileDrawerOverlay({
  branding,
  close,
  match,
  open,
  portalHref,
  website,
}: {
  branding: NetworkDirectoryBranding;
  close: () => void;
  match: AcceleratorNetworkDirectoryMatch;
  open: boolean;
  portalHref: string | null;
  website: ReturnType<typeof readVisibleWebsite>;
}) {
  return (
    <>
      <button
        type="button"
        onClick={close}
        className={`fixed inset-0 z-[100] bg-[rgba(20,20,18,0.32)] backdrop-blur-[2px] transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <MobileProfileDrawerActions branding={branding} close={close} match={match} open={open} portalHref={portalHref} website={website} />
      <aside className={`fixed inset-y-0 right-0 z-[101] hidden w-[min(560px,92vw)] flex-col border-l border-[rgba(27,27,24,0.14)] bg-[#FBFBFA] shadow-[-16px_0_40px_rgba(0,0,0,0.06)] transition-transform sm:flex ${open ? "translate-x-0" : "translate-x-full"}`}>
        <DesktopProfileDrawerHeader close={close} portalHref={portalHref} website={website} />
        <div className="flex-1 overflow-y-auto px-6 py-[22px]">
          <DirectoryDetailSections branding={branding} match={match} viewport="desktop" />
        </div>
        <div className="flex justify-end border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-5 py-3">
          {portalHref ? (
            <InternalPrefetchAnchor href={portalHref} className="text-[13px] font-[450] text-[#46443E] transition hover:text-[#1B1B18]">
              View full profile →
            </InternalPrefetchAnchor>
          ) : null}
        </div>
      </aside>
    </>
  );
}

function MobileProfileDrawerActions({
  branding,
  close,
  match,
  open,
  portalHref,
  website,
}: {
  branding: NetworkDirectoryBranding;
  close: () => void;
  match: AcceleratorNetworkDirectoryMatch;
  open: boolean;
  portalHref: string | null;
  website: ReturnType<typeof readVisibleWebsite>;
}) {
  return (
    <aside className={`fixed inset-x-0 bottom-0 z-[101] flex max-h-[92dvh] flex-col rounded-t-[14px] bg-[#FBFBFA] shadow-[0_-8px_24px_rgba(0,0,0,0.1)] transition-transform sm:hidden ${open ? "translate-y-0" : "translate-y-full"}`}>
      <div className="grid place-items-center px-4 pb-[6px] pt-3">
        <div className="h-[5px] w-9 rounded-full bg-[#B6B3A8]/70" />
      </div>
      <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] px-4 pb-[14px] pt-[6px]">
        <span className="text-[13px] text-[#87857C]">Member profile</span>
        <DrawerCloseButton className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] text-[#46443E]" onClick={close} srLabel="Close member profile" />
      </div>
      <div className="flex-1 overflow-y-auto px-[18px] py-[18px] pb-[calc(86px+env(safe-area-inset-bottom,0px))]">
        <DirectoryDetailSections branding={branding} match={match} viewport="mobile" />
      </div>
      <div className="absolute inset-x-0 bottom-0 flex gap-2 border-t border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] px-4 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-3">
        {website ? (
          <a href={website.href} target="_blank" rel="noreferrer" className="inline-flex h-11 flex-1 items-center justify-center rounded-[12px] border border-[rgba(27,27,24,0.14)] bg-white px-4 text-[14px] font-medium text-[#46443E] shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
            Website
          </a>
        ) : (
          <button type="button" onClick={close} className="inline-flex h-11 flex-1 items-center justify-center rounded-[12px] border border-[rgba(27,27,24,0.14)] bg-white px-4 text-[14px] font-medium text-[#46443E] shadow-[0_1px_2px_rgba(27,27,24,0.04)]">
            Close
          </button>
        )}
        {portalHref ? (
          <InternalPrefetchAnchor href={portalHref} className="inline-flex h-11 flex-1 items-center justify-center rounded-[12px] bg-[#1B1B18] px-4 text-[14px] font-medium text-white shadow-[0_1px_0_rgba(0,0,0,0.1)]">
            View full profile
          </InternalPrefetchAnchor>
        ) : null}
      </div>
    </aside>
  );
}

function DesktopProfileDrawerHeader({
  close,
  portalHref,
  website,
}: {
  close: () => void;
  portalHref: string | null;
  website: ReturnType<typeof readVisibleWebsite>;
}) {
  return (
    <div className="flex items-center justify-between border-b border-[rgba(27,27,24,0.08)] px-5 py-[14px]">
      <div className="flex items-center gap-[10px] text-[13px] text-[#87857C]">
        <DrawerCloseButton className="grid h-[26px] w-[26px] place-items-center rounded-[6px] text-[#87857C] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]" iconClassName="h-4 w-4" onClick={close} srLabel="Close member profile" />
        <span>Member profile</span>
      </div>
      <div className="flex gap-[6px]">
        {website ? <a href={website.href} target="_blank" rel="noreferrer" className="inline-flex h-7 items-center gap-[6px] rounded-[6px] px-[11px] text-[13px] font-[450] text-[#46443E] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]">Website</a> : null}
        {portalHref ? <InternalPrefetchAnchor href={portalHref} className="inline-flex h-7 items-center gap-[6px] rounded-[6px] bg-white px-[11px] text-[13px] font-[450] text-[#46443E] shadow-[0_1px_0_rgba(27,27,24,0.02)] ring-[0.5px] ring-[rgba(27,27,24,0.14)] transition hover:bg-[#F1F0EC] hover:text-[#1B1B18]">View portal</InternalPrefetchAnchor> : null}
      </div>
    </div>
  );
}
