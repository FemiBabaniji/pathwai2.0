"use client";

import { ArrowUpRight, ExternalLink } from "lucide-react";
import type { DocumentsExplorerModel } from "@/lib/accelerator/portfolio/render-model";
import type { PortalControllerContext } from "@/lib/controller/types";
import { usePortalControllerDispatch } from "@/components/accelerator/shell/usePortalControllerDispatch";
import { buildDisplayName } from "./document-utils";
import { DocumentPreview } from "./primitives/DocumentPreview";
import { DOCUMENT_SURFACE } from "./surface";

export function DocumentsCompactSummary({
  explorer,
  controllerContext,
}: {
  explorer: DocumentsExplorerModel;
  controllerContext?: PortalControllerContext | null;
}) {
  void controllerContext;
  const { dispatchInteraction } = usePortalControllerDispatch(controllerContext);
  const featured = explorer.groups[0]?.items[0] ?? null;
  const secondaryItems = explorer.groups.flatMap((group) => group.items).slice(0, 3);

  if (!featured) {
    return (
      <div className="grid h-full place-items-center rounded-[14px] px-5 py-6 text-center" style={{ background: DOCUMENT_SURFACE.surfaceAlt }}>
        <div className="max-w-[18ch] text-[15px] leading-[1.7]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
          No public founder documents have been attached yet.
        </div>
      </div>
    );
  }

  return (
    <div className="grid h-full gap-4">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <a
          href={featured.href ?? "#"}
          target={featured.href ? "_blank" : undefined}
          rel={featured.href ? "noreferrer" : undefined}
          onClick={(event) => {
            event.stopPropagation();
            if (!featured.href) {
              event.preventDefault();
              return;
            }
            void dispatchInteraction({
              interaction: "document_opened",
              payload: { href: featured.href, kind: featured.kind, label: featured.label },
            });
          }}
          className="rounded-[14px] border p-4 transition hover:bg-[#FCFCFA]"
          style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surface }}
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="text-[11px] font-medium uppercase tracking-[0.12em]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
              Featured
            </div>
            <ArrowUpRight size={14} color={DOCUMENT_SURFACE.ink4} />
          </div>
          <DocumentPreview item={featured} />
          <div className="mt-4 grid gap-1">
            <div className="text-[14px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
              {featured.label}
            </div>
            <div className="text-[12px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
              {featured.typeLabel}
            </div>
          </div>
        </a>

        <div className="grid gap-3">
          <div className="rounded-[14px] border px-4 py-3" style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surfaceAlt }}>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
              Library
            </div>
            <div className="mt-2 text-[18px] font-medium tracking-[-0.02em]" style={{ color: DOCUMENT_SURFACE.ink }}>
              {explorer.totalCount} {explorer.totalCount === 1 ? "file" : "files"}
            </div>
            <div className="mt-1 text-[12px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
              Grouped automatically from the packet.
            </div>
          </div>

          <div className="grid gap-2">
            {explorer.compactSummaryRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between rounded-[12px] border px-3 py-2.5"
                style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surface }}
              >
                <span className="text-[12px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
                  {row.label}
                </span>
                <span className="text-[11px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          <div className="grid gap-2">
            {secondaryItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 rounded-[12px] border px-3 py-2.5"
                style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surface }}
              >
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
                    {item.label}
                  </div>
                  <div className="mt-0.5 text-[11px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                    {item.typeLabel}
                  </div>
                </div>
                {item.href ? (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(event) => {
                      event.stopPropagation();
                      void dispatchInteraction({
                        interaction: "document_opened",
                        payload: { href: item.href, kind: item.kind, label: item.label },
                      });
                    }}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full"
                    style={{ background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink2 }}
                    aria-label={`Open ${item.label}`}
                  >
                    <ExternalLink size={14} />
                  </a>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function DocumentsGroupedOverview({ explorer }: { explorer: DocumentsExplorerModel }) {
  if (explorer.totalCount === 0) {
    return (
      <div
        className="rounded-[14px] border px-4 py-5 text-[14px]"
        style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surfaceAlt, color: DOCUMENT_SURFACE.ink3 }}
      >
        No public founder documents have been attached yet.
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      {explorer.groups.map((group) => (
        <div
          key={group.id}
          className="rounded-[14px] border px-4 py-4"
          style={{ borderColor: DOCUMENT_SURFACE.line, background: DOCUMENT_SURFACE.surface }}
        >
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-[13px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
              {group.label}
            </div>
            <div className="text-[11px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
              {group.count} {group.count === 1 ? "file" : "files"}
            </div>
          </div>
          <div className="mt-3 grid gap-2">
            {group.items.slice(0, 3).map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-medium" style={{ color: DOCUMENT_SURFACE.ink }}>
                    {item.label}
                  </div>
                  <div className="mt-0.5 truncate text-[11px]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
                    {item.typeLabel}
                  </div>
                </div>
                <span className="text-[11px]" style={{ color: DOCUMENT_SURFACE.ink4 }}>
                  {buildDisplayName(item)}
                </span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
