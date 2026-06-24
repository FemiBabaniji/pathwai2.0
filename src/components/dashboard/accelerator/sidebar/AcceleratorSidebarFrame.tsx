"use client";

import Link from "next/link";
import { createContext, useContext, type MouseEvent, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { prefetchInternalRouteOnce } from "@/lib/navigation/client-route-prefetch";
import { AcceleratorWorkspaceBrandLockup } from "./AcceleratorWorkspaceBrandLockup";
import {
  listAcceleratorWorkspacePages,
  type AcceleratorSidebarCountKey,
  type AcceleratorWorkspacePageKey,
} from "./accelerator-workspace-page-registry";

export type { AcceleratorSidebarCountKey } from "./accelerator-workspace-page-registry";

export type AcceleratorSidebarSavedSearch = {
  href: string;
  label: string;
};

export type WorkspaceSidebarNavItem = {
  countKey?: AcceleratorSidebarCountKey;
  href: string;
  icon: LucideIcon;
  label: string;
  matchHrefs?: readonly string[];
  trailingContent?: ReactNode;
};

export type WorkspaceSidebarFrameProps = {
  counts?: Partial<Record<AcceleratorSidebarCountKey, number | string>>;
  footer?: ReactNode;
  isNavigationOpen?: boolean;
  onInternalNavigation?: (href: string) => void;
  onNavigate?: () => void;
  primaryItems: readonly WorkspaceSidebarNavItem[];
  secondaryItems?: readonly WorkspaceSidebarNavItem[];
  sidebarSections?: ReactNode;
  tenantName: string;
  tenantSlug?: string | null;
  workspaceSubtitle?: ReactNode;
};

type WorkspaceSidebarFrameContextValue = {
  currentLocationHref: string;
  isLinkActive: (hrefs: readonly string[]) => boolean;
  onLinkClick: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
};

const WorkspaceSidebarFrameContext = createContext<WorkspaceSidebarFrameContextValue | null>(null);

function isActivePath(pathname: string, hrefs: readonly string[]) {
  return hrefs.some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

function formatCount(value: number | string | null | undefined) {
  if (value === null || value === undefined) return null;
  if (typeof value === "number") return value.toLocaleString("en-US");
  return value;
}

function isPlainLeftClick(event: MouseEvent<HTMLAnchorElement>) {
  return !(event.metaKey || event.altKey || event.ctrlKey || event.shiftKey || event.button !== 0);
}

function renderSidebarLinkClasses(active: boolean) {
  return {
    background: active ? "#FFFFFF" : "transparent",
    boxShadow: active ? "0 0 0 0.5px rgba(27,27,24,0.14), 0 1px 2px rgba(27,27,24,0.04)" : "none",
    color: active ? "#1B1B18" : "#46443E",
  };
}

function renderSidebarLinkText(item: WorkspaceSidebarNavItem, counts: WorkspaceSidebarFrameProps["counts"]) {
  if (item.trailingContent !== undefined) {
    return item.trailingContent;
  }

  const count = formatCount(item.countKey ? counts?.[item.countKey] : null);
  if (!count) return null;

  return (
    <span className="ml-auto text-[11px] text-[#87857C] [font-variant-numeric:tabular-nums]">
      {count}
    </span>
  );
}

function WorkspaceSidebarSection({
  counts,
  items,
}: {
  counts: WorkspaceSidebarFrameProps["counts"];
  items: readonly WorkspaceSidebarNavItem[];
}) {
  const frame = useWorkspaceSidebarFrame();
  const router = useRouter();

  function prefetchRoute(href: string) {
    prefetchInternalRouteOnce({
      href,
      router,
    });
  }

  return (
    <div className="flex flex-col gap-[1px]">
      {items.map((item) => {
        const active = frame.isLinkActive(item.matchHrefs ?? [item.href]);
        const Icon = item.icon;

        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={(event) => frame.onLinkClick(event, item.href)}
            onFocus={() => prefetchRoute(item.href)}
            onMouseEnter={() => prefetchRoute(item.href)}
            onTouchStart={() => prefetchRoute(item.href)}
            aria-current={active ? "page" : undefined}
            className="flex items-center gap-[9px] rounded-[6px] px-[10px] py-[5px] text-[13px] font-[450] no-underline transition"
            style={renderSidebarLinkClasses(active)}
          >
            <Icon className="h-[14px] w-[14px] shrink-0 opacity-85" strokeWidth={1.6} />
            <span className="min-w-0 truncate">{item.label}</span>
            {renderSidebarLinkText(item, counts)}
          </Link>
        );
      })}
    </div>
  );
}

export function useWorkspaceSidebarFrame() {
  const context = useContext(WorkspaceSidebarFrameContext);
  if (!context) {
    throw new Error("useWorkspaceSidebarFrame must be used within a WorkspaceSidebarFrame.");
  }
  return context;
}

export function buildAcceleratorWorkspaceSidebarPrimaryItems(args: {
  askHref?: string | null;
  askTrailingContent?: ReactNode;
  campaignsHref?: string | null;
  directoryHref: string;
  enabledPages?: readonly AcceleratorWorkspacePageKey[];
  solutionsHref?: string | null;
  recordsHref?: string | null;
  questionnairesHref?: string | null;
  requestsHref?: string | null;
  resultsHref?: string | null;
  smartIntakesHref?: string | null;
}) {
  const hrefByPageKey: Partial<Record<AcceleratorWorkspacePageKey, string | null | undefined>> = {
    ask: args.askHref,
    campaigns: args.campaignsHref,
    directory: args.directoryHref,
    solutions: args.solutionsHref,
    records: args.recordsHref,
    questionnaires: args.questionnairesHref,
    requests: args.requestsHref,
    results: args.resultsHref,
    smartIntakes: args.smartIntakesHref,
  };

  return listAcceleratorWorkspacePages("primary", args.enabledPages)
    .flatMap((page) => {
      const href = hrefByPageKey[page.key];
      if (!href) {
        return [];
      }

      return [{
        countKey: page.countKey,
        href,
        icon: page.icon,
        label: page.label,
        trailingContent: page.key === "ask" ? args.askTrailingContent : undefined,
      } satisfies WorkspaceSidebarNavItem];
    });
}

export function buildAcceleratorWorkspaceSidebarSecondaryItems(args: {
  enabledPages?: readonly AcceleratorWorkspacePageKey[];
  settingsMatchHrefs?: readonly string[];
  settingsHref?: string | null;
}) {
  const hrefByPageKey: Partial<Record<AcceleratorWorkspacePageKey, string | null | undefined>> = {
    settings: args.settingsHref,
  };

  return listAcceleratorWorkspacePages("secondary", args.enabledPages)
    .flatMap((page) => {
      const href = hrefByPageKey[page.key];
      if (!href) {
        return [];
      }

      return [{
        countKey: page.countKey,
        href,
        icon: page.icon,
        label: page.label,
        matchHrefs: page.key === "settings"
          ? [href, ...(args.settingsMatchHrefs ?? [])]
          : undefined,
      } satisfies WorkspaceSidebarNavItem];
    });
}

export function WorkspaceSidebarFrameBody({
  counts = {},
  footer,
  onInternalNavigation,
  onNavigate,
  primaryItems,
  secondaryItems = [],
  sidebarSections,
  tenantName,
  workspaceSubtitle,
}: WorkspaceSidebarFrameProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentSearch = searchParams.toString();
  const currentLocationHref = currentSearch ? `${pathname}?${currentSearch}` : pathname;

  function handleLinkClick(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (!isPlainLeftClick(event)) return;
    if (href !== currentLocationHref) {
      onInternalNavigation?.(href);
    }
    onNavigate?.();
  }

  return (
    <WorkspaceSidebarFrameContext.Provider
      value={{
        currentLocationHref,
        isLinkActive: (hrefs) => isActivePath(pathname, hrefs),
        onLinkClick: handleLinkClick,
      }}
    >
      <div className="flex h-full flex-col gap-[18px] px-[10px] py-[14px] text-[13.5px] text-[#1B1B18]">
        <AcceleratorWorkspaceBrandLockup
          className="cursor-default rounded-[6px] px-[8px] py-[6px]"
          subtitle={workspaceSubtitle}
          title={tenantName}
        />

        <WorkspaceSidebarSection counts={counts} items={primaryItems} />

        {sidebarSections}

        {secondaryItems.length > 0 ? (
          <WorkspaceSidebarSection counts={counts} items={secondaryItems} />
        ) : null}

        <div className="mt-auto">
          {footer}
        </div>
      </div>
    </WorkspaceSidebarFrameContext.Provider>
  );
}

export function WorkspaceSidebarFrame({
  isNavigationOpen = false,
  ...props
}: WorkspaceSidebarFrameProps) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-[121] flex h-screen w-[280px] max-w-[calc(100vw-32px)] flex-col border-r border-[rgba(27,27,24,0.08)] bg-[#FBFBFA] shadow-[0_16px_48px_rgba(15,15,14,0.18)] transition-transform duration-200 ease-out ${
        isNavigationOpen ? "translate-x-0" : "-translate-x-full"
      } lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:w-full lg:max-w-none lg:self-start lg:translate-x-0 lg:overflow-y-auto lg:shadow-none`}
    >
      <WorkspaceSidebarFrameBody {...props} />
    </aside>
  );
}
