import { Braces, ChevronLeft, Database, Eye, Layout, Maximize2, X, Zap } from "lucide-react";
import {
  PortalWidgetSidebarLine,
  PortalWidgetSidebarList,
  PortalWidgetSidebarSection,
  PortalWidgetSidebarTokenButton,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { workspaceTokenEditorClassNames } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspaceBuilderTokens";
import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { sidebarSurfaceForPreviewBlock } from "./SolutionDesignPortalWidgetAdapters";

type BuilderState = NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
type BlockRow = BuilderState["blockRows"][number];
type PreviewBlock = BuilderState["previewBlocks"][number];

export type SolutionPortalEditorSelection = {
  drilledToken: string | null;
  mode: "dashboard" | "workspace";
  widgetId: string | null;
};

export function emptyPortalEditorSelection(): SolutionPortalEditorSelection {
  return { drilledToken: null, mode: "dashboard", widgetId: null };
}

export function SolutionDesignTokenInspector({
  block,
  blockRow,
  discoveredTokens,
  onBackToWidget,
  onClose,
  onOpenWorkspace,
  onSelectToken,
  runtimeRoutes,
  selection,
  sourceRows,
  temporalRoute,
}: {
  block?: PreviewBlock | null;
  blockRow?: BlockRow | null;
  discoveredTokens: readonly string[];
  onBackToWidget?: () => void;
  onClose?: () => void;
  onOpenWorkspace?: (widgetId: string) => void;
  onSelectToken?: (token: string) => void;
  runtimeRoutes: BuilderState["runtimeRoutes"];
  selection: SolutionPortalEditorSelection;
  sourceRows: BuilderState["sourceRows"];
  temporalRoute: BuilderState["temporalRoute"];
}) {
  const open = Boolean(selection.widgetId && block && blockRow);
  const activeToken = selection.drilledToken;

  return (
    <aside
      className={[
        workspaceTokenEditorClassNames.inspectorShell,
        open ? workspaceTokenEditorClassNames.inspectorVisible : workspaceTokenEditorClassNames.inspectorHidden,
      ].join(" ")}
      data-editor-state={selection.mode}
      data-selected-widget-id={selection.widgetId ?? ""}
      data-temporal-workflow={temporalRoute.workflowType}
    >
      {open && block && blockRow ? (
        <>
          {activeToken ? (
            <TokenDrillHeader onBack={onBackToWidget} token={activeToken} />
          ) : (
            <WidgetInspectorHeader block={block} blockRow={blockRow} onClose={onClose} />
          )}
          {!activeToken ? <InspectorTabs /> : null}
          <div className={workspaceTokenEditorClassNames.inspectorBody}>
            {activeToken ? (
              <TokenBindingDrill
                blockRow={blockRow}
                runtimeRoutes={runtimeRoutes}
                sourceRows={sourceRows}
                temporalRoute={temporalRoute}
                token={activeToken}
              />
            ) : (
              <WidgetContractSummary
                block={block}
                blockRow={blockRow}
                discoveredTokens={discoveredTokens}
                onOpenWorkspace={onOpenWorkspace}
                onSelectToken={onSelectToken}
                runtimeRoutes={runtimeRoutes}
                temporalRoute={temporalRoute}
              />
            )}
          </div>
        </>
      ) : null}
    </aside>
  );
}

function WidgetInspectorHeader({
  block,
  blockRow,
  onClose,
}: {
  block: PreviewBlock;
  blockRow: BlockRow;
  onClose?: () => void;
}) {
  return (
    <div className={workspaceTokenEditorClassNames.inspectorHeader}>
      <Braces size={16} />
      <div className={workspaceTokenEditorClassNames.inspectorHeaderBody}>
        <div className={workspaceTokenEditorClassNames.inspectorName}>{block.title}</div>
        <div className={workspaceTokenEditorClassNames.inspectorId}>{blockRow.renderBoundary} · {block.widgetId}</div>
      </div>
      <button className={workspaceTokenEditorClassNames.inspectorClose} onClick={onClose} type="button">
        <X size={15} />
      </button>
    </div>
  );
}

function TokenDrillHeader({ onBack, token }: { onBack?: () => void; token: string }) {
  return (
    <button className={workspaceTokenEditorClassNames.inspectorHeader} onClick={onBack} type="button">
      <ChevronLeft size={15} />
      <div className={workspaceTokenEditorClassNames.inspectorHeaderText}>
        <div className={workspaceTokenEditorClassNames.inspectorName}>Token binding</div>
        <div className={workspaceTokenEditorClassNames.inspectorId}>{token}</div>
      </div>
    </button>
  );
}

function InspectorTabs() {
  const tabs = [
    ["Data", Braces],
    ["Layout", Layout],
    ["Visibility", Eye],
    ["Actions", Zap],
  ] as const;
  return (
    <div className={workspaceTokenEditorClassNames.inspectorTabs}>
      {tabs.map(([label, Icon], index) => (
        <span
          className={[
            workspaceTokenEditorClassNames.inspectorTab,
            index === 0 ? workspaceTokenEditorClassNames.inspectorTabActive : "",
          ].filter(Boolean).join(" ")}
          key={label}
        >
          <Icon size={12} />
          {label}
        </span>
      ))}
    </div>
  );
}

function WidgetContractSummary({
  block,
  blockRow,
  discoveredTokens,
  onOpenWorkspace,
  onSelectToken,
  runtimeRoutes,
  temporalRoute,
}: {
  block: PreviewBlock;
  blockRow: BlockRow;
  discoveredTokens: readonly string[];
  onOpenWorkspace?: (widgetId: string) => void;
  onSelectToken?: (token: string) => void;
  runtimeRoutes: BuilderState["runtimeRoutes"];
  temporalRoute: BuilderState["temporalRoute"];
}) {
  const sidebarSurface = sidebarSurfaceForPreviewBlock(block, discoveredTokens);
  return (
    <>
      <PortalWidgetSidebarSection label={`Data tokens · ${sidebarSurface.tokenSchema.length}`}>
        <PortalWidgetSidebarList>
          {sidebarSurface.tokenSchema.map((token) => (
            <PortalWidgetSidebarTokenButton
              key={token}
              meta={bindingNamespace(token)}
              onClick={() => onSelectToken?.(token)}
              token={token}
            />
          ))}
        </PortalWidgetSidebarList>
      </PortalWidgetSidebarSection>
      {sidebarSurface.workspaceEnabled ? (
        <PortalWidgetSidebarSection label={sidebarSurface.renderLabel}>
          <button
            className={workspaceTokenEditorClassNames.tokenButton}
            onClick={() => onOpenWorkspace?.(block.widgetId)}
            type="button"
          >
            <span className={workspaceTokenEditorClassNames.tokenCode}>compact {"->"} workspace</span>
            <Maximize2 size={14} />
          </button>
        </PortalWidgetSidebarSection>
      ) : null}
      <ContractSection blockRow={blockRow} runtimeRoutes={runtimeRoutes} temporalRoute={temporalRoute} />
    </>
  );
}

function TokenBindingDrill({
  blockRow,
  runtimeRoutes,
  sourceRows,
  temporalRoute,
  token,
}: {
  blockRow: BlockRow;
  runtimeRoutes: BuilderState["runtimeRoutes"];
  sourceRows: BuilderState["sourceRows"];
  temporalRoute: BuilderState["temporalRoute"];
  token: string;
}) {
  return (
    <>
      <PortalWidgetSidebarSection label="Source binding">
        <div className={workspaceTokenEditorClassNames.tokenList}>
          {sourceRows.map((source, index) => (
            <div
              className={[
                workspaceTokenEditorClassNames.bindingCard,
                index === 0 ? workspaceTokenEditorClassNames.bindingCardActive : "",
              ].filter(Boolean).join(" ")}
              key={source.id}
            >
              <div className={workspaceTokenEditorClassNames.sourceRow}>
                <Database className={workspaceTokenEditorClassNames.sourceIcon} size={14} />
                <div className={workspaceTokenEditorClassNames.sourceText}>
                  <div className={workspaceTokenEditorClassNames.bindingName}>{source.label}</div>
                  <div className={workspaceTokenEditorClassNames.bindingMeta}>{source.metadata}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </PortalWidgetSidebarSection>
      <PortalWidgetSidebarSection label="Binding contract">
        <PortalWidgetSidebarLine label="token" value={`{${token}}`} />
        <PortalWidgetSidebarLine label="input" value={blockRow.contractLanguage.input} />
        <PortalWidgetSidebarLine label="data_bank" value={blockRow.contractLanguage.data_bank} />
      </PortalWidgetSidebarSection>
      <ContractSection blockRow={blockRow} runtimeRoutes={runtimeRoutes} temporalRoute={temporalRoute} />
    </>
  );
}

function ContractSection({
  blockRow,
  runtimeRoutes,
  temporalRoute,
}: {
  blockRow: BlockRow;
  runtimeRoutes: BuilderState["runtimeRoutes"];
  temporalRoute: BuilderState["temporalRoute"];
}) {
  return (
    <PortalWidgetSidebarSection label="Primitive contract">
      <div className={workspaceTokenEditorClassNames.contractGrid}>
        <PortalWidgetSidebarLine label="input" value={blockRow.contractLanguage.input} />
        <PortalWidgetSidebarLine label="schema" value={blockRow.contractLanguage.schema} />
        <PortalWidgetSidebarLine label="hash" value={blockRow.contractLanguage.language_hash} />
        <PortalWidgetSidebarLine label="data_bank" value={blockRow.contractLanguage.data_bank} />
        <PortalWidgetSidebarLine label="runtime" value={blockRow.contractLanguage.projection_runtime} />
        <PortalWidgetSidebarLine label="render" value={blockRow.contractLanguage.render} />
        <PortalWidgetSidebarLine label="surfaces" value={blockRow.contractLanguage.render_surfaces.join(" + ")} />
        <PortalWidgetSidebarLine
          label="subblocks"
          value={blockRow.contractLanguage.subblocks.map((subblock) => subblock.path).join(" + ")}
        />
        <PortalWidgetSidebarLine label="action" value={blockRow.contractLanguage.action} />
        <PortalWidgetSidebarLine label="canon" value={blockRow.contractLanguage.canon_bank} />
        <PortalWidgetSidebarLine label="dsl" value={blockRow.contractLanguage.runtime_dsl} />
        <PortalWidgetSidebarLine label="instantiate" value={blockRow.contractLanguage.compiled.instantiationPrimitiveId} />
        <PortalWidgetSidebarLine label="snapshot" value={runtimeRoutes.readRuntimeSnapshotPrimitiveId} />
        <PortalWidgetSidebarLine label="temporal" value={blockRow.contractLanguage.compiled.temporalWorkflowType} />
        <PortalWidgetSidebarLine label="manifest" value={temporalRoute.contractLanguageManifestHash} />
      </div>
    </PortalWidgetSidebarSection>
  );
}

function bindingNamespace(token: string) {
  return token.split(".")[0] ?? "token";
}
