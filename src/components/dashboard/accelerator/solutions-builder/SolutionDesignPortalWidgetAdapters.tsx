import { FileText, LineChart, Plug, Send, Square, Wallet } from "lucide-react";
import {
  PortalWidgetCardMechanism,
  PortalWidgetWorkspaceMechanism,
  type AcceleratorWorkspacePreviewViewport,
  type PortalWidgetCardModel,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  AcceleratorWorkspaceIconKey,
  AcceleratorWorkspacePreviewBlock,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import {
  buildPortalWidgetCompactDraft,
  buildPortalWidgetSidebarSurface,
  buildPortalWidgetWorkspaceModel,
  tokensForPortalWidgetBlock,
} from "./SolutionDesignPortalWidgetRegistry";
import { SolutionTokenizedText } from "./SolutionTokenizedText";
import type { SolutionPortalEditorSelection } from "./SolutionDesignTokenInspector";

export function SolutionDesignPortalWidgetCard({
  activeToken,
  block,
  onDrillToken,
  onOpenWorkspace,
  onSelectBlock,
  selected,
  viewport,
}: {
  activeToken?: string | null;
  block: AcceleratorWorkspacePreviewBlock;
  onDrillToken?: (widgetId: string, token: string) => void;
  onOpenWorkspace?: (widgetId: string) => void;
  onSelectBlock?: (widgetId: string) => void;
  selected: boolean;
  viewport: AcceleratorWorkspacePreviewViewport;
}) {
  const selection = previewSelection(activeToken, "dashboard", block.widgetId);
  const onClick = onOpenWorkspace || onSelectBlock
    ? () => {
        if (selected && block.surfaceBehavior.supportsExpandedSurface) {
          onOpenWorkspace?.(block.widgetId);
          return;
        }
        onSelectBlock?.(block.widgetId);
      }
    : undefined;

  return (
    <PortalWidgetCardMechanism
      model={cardModelForBlock(block, selected, viewport)}
      onClick={onClick}
      renderToken={(value) => tokenNode(value, block.widgetId, selection, onDrillToken)}
    />
  );
}

export function SolutionDesignPortalWidgetWorkspace({
  activeToken,
  block,
  onDrillToken,
}: {
  activeToken?: string | null;
  block: AcceleratorWorkspacePreviewBlock;
  onDrillToken?: (widgetId: string, token: string) => void;
}) {
  const selection = previewSelection(activeToken, "workspace", block.widgetId);
  return (
    <PortalWidgetWorkspaceMechanism
      model={buildPortalWidgetWorkspaceModel(block)}
      renderToken={(value) => tokenNode(value, block.widgetId, selection, onDrillToken)}
    />
  );
}

export function sidebarSurfaceForPreviewBlock(
  block: AcceleratorWorkspacePreviewBlock,
  discoveredTokens: readonly string[],
) {
  return buildPortalWidgetSidebarSurface(block, discoveredTokens);
}

export function tokensForPreviewBlock(block: AcceleratorWorkspacePreviewBlock) {
  return tokensForPortalWidgetBlock(block);
}

function cardModelForBlock(
  block: AcceleratorWorkspacePreviewBlock,
  selected: boolean,
  viewport: AcceleratorWorkspacePreviewViewport,
): PortalWidgetCardModel {
  const draft = buildPortalWidgetCompactDraft(block);
  return {
    ...draft,
    caption: selected ? block.mappingSummary : draft.caption,
    icon: iconFor(block.iconKey, 18),
    selected,
    viewport,
  };
}

function previewSelection(
  activeToken: string | null | undefined,
  mode: SolutionPortalEditorSelection["mode"],
  widgetId: string,
): SolutionPortalEditorSelection {
  return { drilledToken: activeToken ?? null, mode, widgetId };
}

function tokenNode(
  value: string | undefined,
  widgetId: string | undefined,
  selection: SolutionPortalEditorSelection,
  onDrillToken?: (widgetId: string, token: string) => void,
) {
  if (!value) return null;
  return (
    <SolutionTokenizedText
      activeToken={selection.drilledToken}
      onTokenClick={onDrillToken}
      widgetId={widgetId}
    >
      {value}
    </SolutionTokenizedText>
  );
}

function iconFor(iconKey: AcceleratorWorkspaceIconKey, size: number) {
  if (iconKey === "activity") return <LineChart size={size} />;
  if (iconKey === "document") return <FileText size={size} />;
  if (iconKey === "metric") return <Square size={size} />;
  if (iconKey === "plug") return <Plug size={size} />;
  if (iconKey === "wallet") return <Wallet size={size} />;
  if (iconKey === "square") return <Square size={size} />;
  return <Send size={size} />;
}
