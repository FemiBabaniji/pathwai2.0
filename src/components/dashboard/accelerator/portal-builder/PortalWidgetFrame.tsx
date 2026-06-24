import { Copy, GripVertical, Maximize2, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import type { PortalBuilderBlock, PortalBlockInstance, PortalLayoutCell } from "@/lib/accelerator/portal-builder";

export function PortalWidgetFrame({
  block,
  cell,
  instance,
  selected,
}: {
  block: PortalBuilderBlock;
  cell: PortalLayoutCell;
  instance: PortalBlockInstance;
  selected: boolean;
}) {
  return (
    <article
      className={`rounded-[8px] border bg-white p-3 ${selected ? "border-[#1B1B18]" : "border-[rgba(27,27,24,0.08)]"}`}
      data-size-preset={cell.sizePreset}
      data-widget-instance={instance.instanceId}
      style={{ gridColumn: `span ${cell.w} / span ${cell.w}`, minHeight: `${Math.max(120, cell.h * 56)}px` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <GripVertical size={15} className="shrink-0 text-[#87857C]" />
            <h3 className="truncate text-sm font-semibold text-[#1B1B18]">{block.label}</h3>
          </div>
          <div className="mt-1 truncate text-xs text-[#87857C]">{block.projectionPrimitiveId}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <IconButton label="duplicate"><Copy size={13} /></IconButton>
          <IconButton label="resize"><Maximize2 size={13} /></IconButton>
          <IconButton label="remove"><Trash2 size={13} /></IconButton>
        </div>
      </div>
      <div className="mt-4 grid gap-2 text-xs text-[#46443E]">
        <div className="rounded-[6px] bg-[#F6F5F2] px-2.5 py-2">
          Binding: {instance.dataBinding?.sourceBindingKind ?? "unbound"} / release scoped
        </div>
        <div className="rounded-[6px] bg-[#F6F5F2] px-2.5 py-2">
          Size: {cell.sizePreset} / {cell.w}x{cell.h}
        </div>
      </div>
    </article>
  );
}

function IconButton({ children, label }: { children: ReactNode; label: string }) {
  return (
    <button aria-label={label} className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] border border-[rgba(27,27,24,0.10)] text-[#46443E]">
      {children}
    </button>
  );
}
