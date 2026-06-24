import type { DragEventHandler, KeyboardEvent, ReactNode } from "react";
import { AcceleratorWorkspacePreviewIcon, type AcceleratorWorkspacePreviewTone } from "./AcceleratorWorkspacePreview";
import { workspaceBuilderClassNames } from "./AcceleratorWorkspaceBuilderTokens";

export function AcceleratorWorkspaceWidgetContractRow({
  actions,
  active = false,
  contractLanguage,
  contractLanguageHash,
  contractPrimitive,
  draggable = false,
  icon,
  iconTone,
  label,
  onClick,
  onDragOver,
  onDragStart,
  onDrop,
  order,
  registryLine,
  surfaces,
  subblockLine,
  subblocks,
  temporalLine,
  tokenCount,
  widgetId,
}: {
  actions?: ReactNode;
  active?: boolean;
  contractLanguage: string;
  contractLanguageHash: string;
  contractPrimitive: string;
  draggable?: boolean;
  icon: ReactNode;
  iconTone: AcceleratorWorkspacePreviewTone;
  label: ReactNode;
  onClick?: () => void;
  onDragOver?: DragEventHandler<HTMLDivElement>;
  onDragStart?: DragEventHandler<HTMLDivElement>;
  onDrop?: DragEventHandler<HTMLDivElement>;
  order: ReactNode;
  registryLine: ReactNode;
  surfaces: string;
  subblockLine: ReactNode;
  subblocks: string;
  temporalLine: ReactNode;
  tokenCount: ReactNode;
  widgetId: string;
}) {
  const rowClassName = active
    ? `${workspaceBuilderClassNames.contractRow} ${workspaceBuilderClassNames.contractRowActive}`
    : workspaceBuilderClassNames.contractRow;

  function selectFromKeyboard(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onClick?.();
    }
  }

  return (
    <div
      className={rowClassName}
      data-contract-language={contractLanguage}
      data-contract-language-hash={contractLanguageHash}
      data-primitive-contract={contractPrimitive}
      data-render-surfaces={surfaces}
      data-subblocks={subblocks}
      data-widget-library-contract="react_component_registry"
      data-widget-library-row={widgetId}
      draggable={draggable}
      onClick={onClick}
      onDragOver={onDragOver}
      onDragStart={onDragStart}
      onDrop={onDrop}
      onKeyDown={selectFromKeyboard}
      role="button"
      tabIndex={0}
    >
      <div className={workspaceBuilderClassNames.contractRowHeaderGrid}>
        <span className={workspaceBuilderClassNames.contractRowOrder}>{order}</span>
        <span className={workspaceBuilderClassNames.contractRowIconColumn}>
          <AcceleratorWorkspacePreviewIcon tone={iconTone}>{icon}</AcceleratorWorkspacePreviewIcon>
        </span>
        <span className={workspaceBuilderClassNames.contractRowText}>
          <span className={workspaceBuilderClassNames.contractRowTitleRow}>
            <span className={workspaceBuilderClassNames.contractRowTitle}>{label}</span>
            <span className={workspaceBuilderClassNames.contractRowTokenPill}>{tokenCount} tokens</span>
          </span>
          <span className={workspaceBuilderClassNames.contractRowRegistry}>{registryLine}</span>
        </span>
      </div>
      <div className={workspaceBuilderClassNames.contractRowMeta}>
        <div className={workspaceBuilderClassNames.contractRowPills}>
          <span className={workspaceBuilderClassNames.contractRowPill}>{surfaces}</span>
          <span className={workspaceBuilderClassNames.contractRowPill}>{contractLanguage}</span>
        </div>
        <div className={workspaceBuilderClassNames.contractRowPipeline}>{contractPrimitive}</div>
        <div className={workspaceBuilderClassNames.contractRowSubblocks}>{subblockLine}</div>
        <div className={workspaceBuilderClassNames.contractRowFooter}>
          <span className={workspaceBuilderClassNames.contractRowTemporal}>{temporalLine}</span>
          <span className={workspaceBuilderClassNames.contractRowActions} onClick={(event) => event.stopPropagation()}>
            {actions}
          </span>
        </div>
      </div>
    </div>
  );
}
