"use client";

import { ArrowRight, Eye, Shield } from "lucide-react";
import {
  AcceleratorWorkspaceActionButton,
  AcceleratorWorkspaceActionLink,
  AcceleratorWorkspaceBuilderHeader,
  AcceleratorWorkspaceNotice,
  AcceleratorWorkspacePortalBuilderEditorPane,
  AcceleratorWorkspacePortalBuilderFrame,
  AcceleratorWorkspacePortalBuilderPreviewPane,
  AcceleratorWorkspaceQuestionnaireShell,
  AcceleratorWorkspaceStatusPill,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import { questionnaireWorkspaceStyles } from "@/components/dashboard/accelerator/questionnaires/questionnaire-workspace-styles";
import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { SolutionDesignEditorCanvas } from "./SolutionDesignEditorPrimitives";
import { SolutionDesignPreviewPanel } from "./SolutionDesignPreviewPrimitives";
import { SolutionDesignPortalTakeoverPreview } from "./SolutionDesignPortalTakeoverPreview";
import { SolutionSourceSetupPanel } from "./SolutionSourceSetupPanel";
import { emptyPortalEditorSelection } from "./SolutionDesignTokenInspector";
import { portalBuilderQuestionnaireStyles } from "./questionnaire/SolutionDesignQuestionnaireStyles";
import {
  useSolutionDesignWorkspaceState,
} from "./questionnaire/SolutionDesignWorkspaceState";

type ReadyDesignData = AcceleratorSolutionDesignWorkspacePageData & {
  builder: NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
  solution: NonNullable<AcceleratorSolutionDesignWorkspacePageData["solution"]>;
};

const solutionDesignWorkspaceStyles = `${questionnaireWorkspaceStyles}\n${portalBuilderQuestionnaireStyles}`;

export function SolutionDesignWorkspaceClient({ data }: { data: ReadyDesignData }) {
  const workspace = useSolutionDesignWorkspaceState(data);
  const builderIsBlank = workspace.builder.sourceRows.length === 0 && workspace.builder.blockRows.length === 0;

  return (
    <>
      {workspace.selectedSourceMappingId ? (
        <SolutionSourceSetupPanel
          builder={workspace.builder}
          busy={workspace.busy}
          onClose={workspace.closeSource}
          onSave={workspace.persistSourceBinding}
          selectedSourceMappingId={workspace.selectedSourceMappingId}
          solution={workspace.solution}
          tenantSlug={data.tenantSlug}
        />
      ) : (
        <QuestionnaireWorkspace data={data} builderIsBlank={builderIsBlank} workspace={workspace} />
      )}
      {workspace.statusMessage ? <AcceleratorWorkspaceNotice>{workspace.statusMessage}</AcceleratorWorkspaceNotice> : null}
    </>
  );
}

function QuestionnaireWorkspace({
  builderIsBlank,
  data,
  workspace,
}: {
  builderIsBlank: boolean;
  data: ReadyDesignData;
  workspace: ReturnType<typeof useSolutionDesignWorkspaceState>;
}) {
  if (workspace.portalPreviewOpen) {
    return (
      <AcceleratorWorkspaceQuestionnaireShell previewing styles={solutionDesignWorkspaceStyles}>
        <SolutionDesignPortalTakeoverPreview
          data={workspace.readyData}
          onBackToBuilder={workspace.closePortalPreview}
        />
      </AcceleratorWorkspaceQuestionnaireShell>
    );
  }

  return (
    <AcceleratorWorkspaceQuestionnaireShell blank={builderIsBlank} styles={solutionDesignWorkspaceStyles}>
      <WorkspaceHeader
        data={data}
        onPreview={workspace.openPortalPreview}
        previewActive={workspace.portalPreviewOpen}
        solutionStatus={workspace.solution.status}
        solutionTitle={workspace.solution.title}
      />
      <WorkspaceFrame availableWidgets={data.availableWidgets} workspace={workspace} />
    </AcceleratorWorkspaceQuestionnaireShell>
  );
}

function WorkspaceHeader({
  data,
  onPreview,
  previewActive,
  solutionStatus,
  solutionTitle,
}: {
  data: ReadyDesignData;
  onPreview: () => void;
  previewActive: boolean;
  solutionStatus: string;
  solutionTitle: string;
}) {
  return (
    <AcceleratorWorkspaceBuilderHeader
      actions={(
        <>
          <AcceleratorWorkspaceActionButton
            aria-controls="member-preview"
            aria-expanded={previewActive}
            onClick={onPreview}
            size="page"
          >
            <Eye size={16} />
            Preview
          </AcceleratorWorkspaceActionButton>
          <AcceleratorWorkspaceActionLink href={data.stageHrefs.contracts} size="page" variant="primary">
            Continue
            <ArrowRight size={16} />
            Contracts
          </AcceleratorWorkspaceActionLink>
        </>
      )}
      breadcrumbs={["Solutions"]}
      scopeIcon={<Shield size={14} />}
      scopeLabel="Superadmin"
      status={<AcceleratorWorkspaceStatusPill size="table">{statusLabel(solutionStatus)}</AcceleratorWorkspaceStatusPill>}
      title={solutionTitle}
    />
  );
}

function WorkspaceFrame({
  availableWidgets,
  workspace,
}: {
  availableWidgets: ReadyDesignData["availableWidgets"];
  workspace: ReturnType<typeof useSolutionDesignWorkspaceState>;
}) {
  const selectedWidgetId = workspace.selection.widgetId;
  return (
    <AcceleratorWorkspacePortalBuilderFrame editorExpanded={workspace.editorExpanded}>
      <AcceleratorWorkspacePortalBuilderEditorPane>
        <SolutionDesignEditorCanvas
          availableWidgets={availableWidgets}
          builder={workspace.builder}
          busy={workspace.busy}
          collapsed={!workspace.editorExpanded}
          onAddBlock={workspace.addBlock}
          onCollapse={() => workspace.setEditorExpanded(false)}
          onDragBlockStart={workspace.setDraggedWidgetId}
          onDropBlock={workspace.dropBlock}
          onExpand={() => workspace.setEditorExpanded(true)}
          onMoveBlock={workspace.moveBlock}
          onPersistQuestionCopy={workspace.persistQuestionCopyOverride}
          onRemoveBlock={workspace.removeBlock}
          onSelectBlock={workspace.selectWidget}
          onSelectSource={workspace.selectSource}
          persistedQuestionCopy={workspace.questionCopyOverrides}
          selectedSourceMappingId={workspace.selectedSourceMappingId}
          selectedWidgetId={selectedWidgetId}
        />
      </AcceleratorWorkspacePortalBuilderEditorPane>
      <AcceleratorWorkspacePortalBuilderPreviewPane>
        <SolutionDesignPreviewPanel
          busy={workspace.busy}
          data={workspace.readyData}
          onAddBlock={workspace.addBlock}
          onBackToWidget={workspace.backToWidget}
          onCloseInspector={() => workspace.setSelection(emptyPortalEditorSelection())}
          onDragBlockStart={workspace.setDraggedWidgetId}
          onDrillToken={(widgetId, token) => workspace.setSelection({
            drilledToken: token,
            mode: selectedWidgetId === widgetId ? workspace.selection.mode : "dashboard",
            widgetId,
          })}
          onDropBlock={workspace.dropBlock}
          onOpenWorkspace={workspace.openWorkspace}
          onSelectBlock={workspace.selectWidget}
          onViewportChange={workspace.setViewport}
          selection={workspace.selection}
          selectedWidgetId={selectedWidgetId}
          viewport={workspace.viewport}
        />
      </AcceleratorWorkspacePortalBuilderPreviewPane>
    </AcceleratorWorkspacePortalBuilderFrame>
  );
}

function statusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1);
}
