import { getPortalGridLayout } from "@/lib/accelerator/portal-builder";
import { PortalWidgetFrame } from "./PortalWidgetFrame";
import type { PortalBuilderWorkspaceModel } from "./portal-builder-model";

export function PortalBuilderCanvas({
  model,
  selectedInstanceId,
}: {
  model: PortalBuilderWorkspaceModel;
  selectedInstanceId: string | null;
}) {
  const layout = getPortalGridLayout(model.blueprint);
  const cells = layout.breakpoints.desktop;

  return (
    <section className="min-w-0 bg-[#F6F5F2] p-4 lg:min-h-[560px]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium uppercase text-[#87857C]">Responsive canvas</div>
          <div className="mt-1 text-sm text-[#46443E]">12-column grid / tablet 6 / mobile stack</div>
        </div>
        <span className="rounded-[6px] border border-[rgba(27,27,24,0.10)] bg-white px-2.5 py-1 text-xs text-[#46443E]">
          {model.previewProjectionCount} draft projection samples
        </span>
      </div>
      <div className="grid grid-cols-12 gap-3" data-layout-kind="grid_v1">
        {cells.map((cell) => {
          const instance = model.blueprint.blockInstances.find((candidate) => candidate.instanceId === cell.instanceId);
          const block = instance ? model.blocks.find((candidate) => candidate.blockId === instance.blockId) : null;
          if (!instance || !block) return null;
          return (
            <PortalWidgetFrame
              key={cell.instanceId}
              block={block}
              cell={cell}
              instance={instance}
              selected={selectedInstanceId === cell.instanceId}
            />
          );
        })}
      </div>
    </section>
  );
}
