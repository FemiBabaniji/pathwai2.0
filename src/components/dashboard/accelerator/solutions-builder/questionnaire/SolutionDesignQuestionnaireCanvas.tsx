import { Blocks, Database } from "lucide-react";
import {
  AcceleratorWorkspaceQuestionnaireTabs,
  type AcceleratorWorkspaceQuestionnaireTabKey,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { AcceleratorSolutionAvailableWidget } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import { SolutionDesignEditorCollapsedRail } from "./SolutionDesignEditorCollapsedRail";
import type { AcceleratorWorkspaceQuestionCopy } from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { BuilderState } from "./SolutionDesignQuestionnaireModel";
import { useSolutionDesignQuestionnaireController } from "./SolutionDesignQuestionnaireController";
import { SolutionDesignQuestionnaireQuestionsPanel } from "./SolutionDesignQuestionnaireQuestionsPanel";
import { MinimizePanel, SourcesPanel } from "./SolutionDesignQuestionnairePanels";

type BuilderTab = AcceleratorWorkspaceQuestionnaireTabKey;
type SolutionDesignEditorCanvasProps = {
  availableWidgets?: readonly AcceleratorSolutionAvailableWidget[];
  builder: BuilderState;
  busy?: boolean;
  collapsed?: boolean;
  onAddBlock?: (widgetId: string) => void;
  onCollapse?: () => void;
  onDragBlockStart?: (widgetId: string) => void;
  onDropBlock?: (targetWidgetId: string) => void;
  onExpand?: () => void;
  onMoveBlock?: (widgetId: string, direction: "down" | "up") => void;
  onPersistQuestionCopy?: (key: string, copy: AcceleratorWorkspaceQuestionCopy) => Promise<boolean>;
  onRemoveBlock?: (widgetId: string) => void;
  onSelectSource?: (sourceMappingId: string) => void;
  onSelectBlock?: (widgetId: string) => void;
  persistedQuestionCopy?: Record<string, AcceleratorWorkspaceQuestionCopy>;
  selectedSourceMappingId?: string | null;
  selectedWidgetId?: string | null;
};

export function SolutionDesignEditorCanvas({
  availableWidgets = [],
  builder,
  busy = false,
  collapsed = false,
  onAddBlock,
  onCollapse,
  onDragBlockStart,
  onDropBlock,
  onExpand,
  onMoveBlock,
  onPersistQuestionCopy,
  onRemoveBlock,
  onSelectSource,
  onSelectBlock,
  persistedQuestionCopy = {},
  selectedSourceMappingId,
  selectedWidgetId,
}: SolutionDesignEditorCanvasProps) {
  const controller = useSolutionDesignQuestionnaireController({
    availableWidgets,
    builder,
    onPersistQuestionCopy,
    persistedQuestionCopy,
  });

  if (collapsed) {
    return <SolutionDesignEditorCollapsedRail builder={builder} onExpand={onExpand} />;
  }

  return (
    <main className="builder-main">
      <QuestionnaireTabs
        activeTab={controller.activeTab}
        onCollapse={onCollapse}
        onTabChange={controller.setActiveTab}
        questionCount={controller.questionnaire.questionCount}
        sourceCount={controller.questionnaire.sourceCount}
      />
      <div className="builder-body narrow">
        {controller.activeTab === "questions" ? (
          <SolutionDesignQuestionnaireQuestionsPanel
            busy={busy}
            controller={controller}
            onAddBlock={onAddBlock}
            onDragBlockStart={onDragBlockStart}
            onDropBlock={onDropBlock}
            onMoveBlock={onMoveBlock}
            onRemoveBlock={onRemoveBlock}
            onSelectBlock={onSelectBlock}
            selectedWidgetId={selectedWidgetId}
          />
        ) : null}
        {controller.activeTab === "sources" ? <SourcesPanel builder={builder} onSelectSource={onSelectSource} selectedSourceMappingId={selectedSourceMappingId} /> : null}
        {controller.activeTab === "minimize" ? <MinimizePanel questionCount={controller.questionnaire.questionCount} sourceCount={controller.questionnaire.sourceCount} /> : null}
      </div>
    </main>
  );
}

function QuestionnaireTabs({
  activeTab,
  onCollapse,
  onTabChange,
  questionCount,
  sourceCount,
}: {
  activeTab: BuilderTab;
  onCollapse?: () => void;
  onTabChange: (tab: BuilderTab) => void;
  questionCount: number;
  sourceCount: number;
}) {
  return (
    <AcceleratorWorkspaceQuestionnaireTabs
      activeTab={activeTab}
      collapseAction={onCollapse ? <button className="btab btab-quiet" onClick={onCollapse} type="button">Collapse</button> : null}
      onTabChange={onTabChange}
      tabs={[
        { count: questionCount, icon: <Blocks size={12} />, key: "questions", label: "Questions" },
        { count: sourceCount, icon: <Database size={12} />, key: "sources", label: "Sources" },
        { key: "minimize", label: "Minimize" },
      ]}
    />
  );
}
