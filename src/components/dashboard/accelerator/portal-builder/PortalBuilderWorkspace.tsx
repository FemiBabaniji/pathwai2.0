import { PortalBuilderCanvas } from "./PortalBuilderCanvas";
import { PortalBuilderTopBar } from "./PortalBuilderTopBar";
import { PortalPublishPanel } from "./PortalPublishPanel";
import { PortalWidgetInspector } from "./PortalWidgetInspector";
import { PortalWidgetLibraryRail } from "./PortalWidgetLibraryRail";
import type { PortalBuilderWorkspaceModel } from "./portal-builder-model";

export function PortalBuilderWorkspace({ model }: { model: PortalBuilderWorkspaceModel }) {
  const selectedInstance = model.blueprint.blockInstances[0] ?? null;
  const selectedBlock = selectedInstance
    ? model.blocks.find((block) => block.blockId === selectedInstance.blockId) ?? null
    : null;

  return (
    <section id="dynamic-portal-builder" className="overflow-hidden rounded-[8px] border border-[rgba(27,27,24,0.10)] bg-white">
      <PortalBuilderTopBar model={model} />
      <div className="grid min-w-0 border-t border-[rgba(27,27,24,0.08)] lg:grid-cols-[280px_minmax(0,1fr)_320px]">
        <PortalWidgetLibraryRail model={model} />
        <PortalBuilderCanvas model={model} selectedInstanceId={selectedInstance?.instanceId ?? null} />
        <PortalWidgetInspector block={selectedBlock} instance={selectedInstance} routePlan={model.primitiveRoutePlan} />
      </div>
      <PortalPublishPanel model={model} />
    </section>
  );
}
