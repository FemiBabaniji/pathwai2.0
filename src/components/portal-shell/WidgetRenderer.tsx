import { widgetRegistry } from "@/lib/widgets/registry";
import { resolveWidgetProps, type WidgetRenderContext } from "@/lib/widgets/resolve-widget-props";
import type { DataPacket, PacketViewer, WidgetInstance } from "@/lib/packets/types";

export function WidgetRenderer({
  widget,
  packet,
  viewer,
  context,
}: {
  widget: WidgetInstance;
  packet: DataPacket;
  viewer: PacketViewer;
  context?: WidgetRenderContext;
}) {
  const entry = widgetRegistry[widget.widgetType];
  if (!entry) return null;

  const props = resolveWidgetProps({
    widget,
    packet,
    viewer,
    context,
  });

  if (!props) return null;

  const Component = entry.component;
  return <Component {...props} />;
}
