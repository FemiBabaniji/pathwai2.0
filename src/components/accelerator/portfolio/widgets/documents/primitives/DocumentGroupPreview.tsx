"use client";

import type { DocumentsExplorerItem } from "@/lib/accelerator/portfolio/render-model";
import { DOCUMENT_SURFACE } from "../surface";

function PreviewCell({ item }: { item: DocumentsExplorerItem }) {
  if (item.thumbnailUrl) {
    return (
      <div className="overflow-hidden rounded-[16px] border bg-white" style={{ borderColor: DOCUMENT_SURFACE.line2 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.thumbnailUrl} alt={item.label} className="h-full w-full object-cover" />
      </div>
    );
  }

  return (
    <div className="grid place-items-center rounded-[16px] border px-3 text-center" style={{ borderColor: DOCUMENT_SURFACE.line2, background: DOCUMENT_SURFACE.surface }}>
      <span className="line-clamp-2 text-[10px] font-medium uppercase tracking-[0.08em]" style={{ color: DOCUMENT_SURFACE.ink3 }}>
        {item.typeLabel}
      </span>
    </div>
  );
}

export function DocumentGroupPreview({
  items,
}: {
  items: readonly DocumentsExplorerItem[];
}) {
  const previewItems = items.slice(0, 3);

  return (
    <div
      className="relative overflow-hidden rounded-[22px] border p-3"
      style={{
        aspectRatio: "1 / 1",
        background: DOCUMENT_SURFACE.surfaceAlt,
        borderColor: DOCUMENT_SURFACE.line2,
      }}
    >
      <div className="grid h-full grid-cols-2 grid-rows-2 gap-2.5">
        {previewItems.map((item, index) => (
          <div key={item.id} className={index === 0 && previewItems.length === 3 ? "row-span-2" : ""}>
            <PreviewCell item={item} />
          </div>
        ))}
        {previewItems.length === 1 ? (
          <div className="rounded-[16px] border border-dashed" style={{ borderColor: DOCUMENT_SURFACE.line2, background: DOCUMENT_SURFACE.surface }} />
        ) : null}
      </div>
    </div>
  );
}
