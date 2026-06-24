import { useEffect, useMemo, useRef, useState } from "react";
import {
  AcceleratorWorkspacePortalPreviewSurface,
  AcceleratorWorkspacePortalWidgetLibraryDropdown,
  AcceleratorWorkspacePreviewInspectorGrid,
  AcceleratorWorkspaceNotice,
  AcceleratorWorkspaceRuntimePortalPreview,
  AcceleratorWorkspaceDragGrid,
  AcceleratorWorkspaceDragGridCell,
  type AcceleratorWorkspacePreviewViewport,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type {
  AcceleratorSolutionDesignWorkspacePageData,
} from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import {
  emptyPortalEditorSelection,
  SolutionDesignTokenInspector,
  type SolutionPortalEditorSelection,
} from "./SolutionDesignTokenInspector";
import {
  SolutionDesignPortalWidgetCard,
  SolutionDesignPortalWidgetWorkspace,
  tokensForPreviewBlock,
} from "./SolutionDesignPortalWidgetAdapters";
import { SolutionTokenizedText } from "./SolutionTokenizedText";

type ReadyDesignData = AcceleratorSolutionDesignWorkspacePageData & {
  builder: NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
  solution: NonNullable<AcceleratorSolutionDesignWorkspacePageData["solution"]>;
};

export function SolutionDesignPreviewPanel({
  busy = false,
  data,
  onAddBlock,
  onBackToWidget,
  onCloseInspector,
  onDragBlockStart,
  onDropBlock,
  onOpenWorkspace,
  onDrillToken,
  onViewportChange,
  selectedWidgetId,
  onSelectBlock,
  selection,
  viewport = "desktop",
}: {
  busy?: boolean;
  data: ReadyDesignData;
  onAddBlock?: (widgetId: string) => void;
  onBackToWidget?: () => void;
  onCloseInspector?: () => void;
  onDragBlockStart?: (widgetId: string) => void;
  onDropBlock?: (targetWidgetId: string, sourceWidgetId?: string | null) => void;
  onDrillToken?: (widgetId: string, token: string) => void;
  onOpenWorkspace?: (widgetId: string) => void;
  onViewportChange?: (viewport: AcceleratorWorkspacePreviewViewport) => void;
  onSelectBlock?: (widgetId: string) => void;
  selection?: SolutionPortalEditorSelection;
  selectedWidgetId?: string | null;
  viewport?: AcceleratorWorkspacePreviewViewport;
}) {
  const editorSelection = selection ?? {
    ...emptyPortalEditorSelection(),
    widgetId: selectedWidgetId ?? null,
  };
  const activeWidgetId = editorSelection.widgetId ?? selectedWidgetId ?? null;
  const activeBlock = data.builder.previewBlocks.find((block) => block.widgetId === activeWidgetId) ?? null;
  const activeBlockRow = data.builder.blockRows.find((block) => block.widgetId === activeWidgetId) ?? null;
  const fallbackTokens = useMemo(() => activeBlock ? tokensForPreviewBlock(activeBlock) : [], [activeBlock]);
  const widgetRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [discoveredTokens, setDiscoveredTokens] = useState<string[]>([...fallbackTokens]);
  const frameWidgetId = activeWidgetId ?? data.builder.previewBlocks[0]?.widgetId;
  const widgetLibraryOptions = useMemo(() => data.builder.availableBlockRows.map((block) => ({
    category: block.appCategoryLabel,
    id: block.id,
    instantiationQuestionGroups: block.instantiationQuestionGroups,
    label: block.label,
    primitive: block.primitive,
    surfaceConfigurations: block.surfaceConfigurations,
    surfaces: block.allowedSurfaces,
  })), [data.builder.availableBlockRows]);

  useEffect(() => {
    const node = activeWidgetId ? widgetRefs.current[activeWidgetId] : null;
    const domTokens = node
      ? [...new Set([...node.querySelectorAll<HTMLElement>("[data-token]")].map((element) => element.dataset.token).filter(Boolean) as string[])]
      : [];
    const frameId = window.requestAnimationFrame(() => {
      setDiscoveredTokens(domTokens.length ? domTokens : [...fallbackTokens]);
    });
    return () => window.cancelAnimationFrame(frameId);
  }, [activeWidgetId, fallbackTokens, editorSelection.mode]);

  const frame = {
    ...data.builder.portalPreview,
    memberName: tokenNode(data.builder.portalPreview.memberName, frameWidgetId, editorSelection, onDrillToken),
    title: tokenNode(data.builder.portalPreview.title, frameWidgetId, editorSelection, onDrillToken),
  };

  if (data.builder.previewBlocks.length === 0) {
    return (
      <AcceleratorWorkspacePortalPreviewSurface
        blueprintHash={data.builder.previewRun.blueprintHash}
        headerAction={(
          <AcceleratorWorkspacePortalWidgetLibraryDropdown
            buttonLabel="Add widget from library"
            busy={busy}
            onAdd={onAddBlock}
            options={widgetLibraryOptions}
          />
        )}
        instantiatePrimitive={data.builder.runtimeRoutes.instantiatePrimitiveId}
        onViewportChange={onViewportChange}
        previewRunId={data.builder.previewRun.previewRunId}
        runtimeSnapshotPrimitive={data.builder.runtimeRoutes.readRuntimeSnapshotPrimitiveId}
        sampleObjectId={data.builder.previewRun.sampleObjectId}
        viewport={viewport}
      >
        <AcceleratorWorkspaceNotice>No portal widgets selected.</AcceleratorWorkspaceNotice>
      </AcceleratorWorkspacePortalPreviewSurface>
    );
  }

  return (
    <AcceleratorWorkspacePreviewInspectorGrid open={Boolean(activeWidgetId)}>
      <AcceleratorWorkspacePortalPreviewSurface
        blueprintHash={data.builder.previewRun.blueprintHash}
        headerAction={(
            <AcceleratorWorkspacePortalWidgetLibraryDropdown
              buttonLabel="Add widget from library"
              busy={busy}
            onAdd={onAddBlock}
            options={widgetLibraryOptions}
          />
        )}
        instantiatePrimitive={data.builder.runtimeRoutes.instantiatePrimitiveId}
        onViewportChange={onViewportChange}
        previewRunId={data.builder.previewRun.previewRunId}
        runtimeSnapshotPrimitive={data.builder.runtimeRoutes.readRuntimeSnapshotPrimitiveId}
        sampleObjectId={data.builder.previewRun.sampleObjectId}
        viewport={viewport}
      >
        <AcceleratorWorkspaceRuntimePortalPreview frame={frame} mode={editorSelection.mode}>
          {editorSelection.mode === "workspace" && activeBlock ? (
            <SolutionDesignPortalWidgetWorkspace
              activeToken={editorSelection.drilledToken}
              block={activeBlock}
              onDrillToken={onDrillToken}
            />
          ) : (
            <AcceleratorWorkspaceDragGrid
              itemIds={data.builder.previewBlocks.map((block) => block.widgetId)}
              onDragStart={onDragBlockStart}
              onReorder={(sourceWidgetId, targetWidgetId) => onDropBlock?.(targetWidgetId, sourceWidgetId)}
              viewport={viewport}
            >
              {data.builder.previewBlocks.map((block) => (
                <AcceleratorWorkspaceDragGridCell
                  cell={{
                    contractSummary: block.gridCell.contractLanguage.summary,
                    id: block.widgetId,
                    languageHash: block.gridCell.contractLanguage.language_hash,
                    order: block.gridCell.order,
                    sizePreset: block.gridCell.sizePreset,
                    spans: block.gridCell.spans,
                  }}
                  key={block.id}
                  selected={activeWidgetId === block.widgetId}
                  viewport={viewport}
                >
                  <div ref={(node) => { widgetRefs.current[block.widgetId] = node; }}>
                    <SolutionDesignPortalWidgetCard
                      activeToken={editorSelection.drilledToken}
                      block={block}
                      onDrillToken={onDrillToken}
                      onOpenWorkspace={onOpenWorkspace}
                      onSelectBlock={onSelectBlock}
                      selected={activeWidgetId === block.widgetId}
                      viewport={viewport}
                    />
                  </div>
                </AcceleratorWorkspaceDragGridCell>
              ))}
            </AcceleratorWorkspaceDragGrid>
          )}
        </AcceleratorWorkspaceRuntimePortalPreview>
      </AcceleratorWorkspacePortalPreviewSurface>
      <SolutionDesignTokenInspector
        block={activeBlock}
        blockRow={activeBlockRow}
        discoveredTokens={discoveredTokens}
        onBackToWidget={onBackToWidget}
        onClose={onCloseInspector}
        onOpenWorkspace={onOpenWorkspace}
        onSelectToken={(token) => {
          if (activeWidgetId) onDrillToken?.(activeWidgetId, token);
        }}
        runtimeRoutes={data.builder.runtimeRoutes}
        selection={editorSelection}
        sourceRows={data.builder.sourceRows}
        temporalRoute={data.builder.temporalRoute}
      />
    </AcceleratorWorkspacePreviewInspectorGrid>
  );
}

function tokenNode(
  value: string | undefined,
  widgetId: string | undefined,
  selection: { drilledToken: string | null },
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
