import type { ReactNode } from "react";
import { Database, PanelLeftOpen, Square, SquareStack } from "lucide-react";
import {
  AcceleratorWorkspaceCollapsedEditorButton,
  AcceleratorWorkspaceCollapsedEditorItem,
  AcceleratorWorkspaceCollapsedEditorRail,
  AcceleratorWorkspaceCollapsedEditorWarning,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { BuilderState } from "./SolutionDesignQuestionnaireModel";

export function SolutionDesignEditorCollapsedRail({
  builder,
  onExpand,
}: {
  builder: BuilderState;
  onExpand?: () => void;
}) {
  return (
    <AcceleratorWorkspaceCollapsedEditorRail>
      <AcceleratorWorkspaceCollapsedEditorButton onClick={onExpand} title="Expand setup">
        <PanelLeftOpen size={17} />
      </AcceleratorWorkspaceCollapsedEditorButton>
      <CollapsedRailItem icon={<SquareStack size={16} />} label="Audience" value={String(builder.audienceFields.length)} />
      <CollapsedRailItem icon={<Database size={16} />} label="Intake" value={String(builder.sourceRows.length)} />
      <CollapsedRailItem icon={<Square size={16} />} label="Blocks" value={String(builder.blockRows.length)} />
      {builder.blockSummary.awaitingSchema > 0 ? (
        <AcceleratorWorkspaceCollapsedEditorWarning label="schema">
          {builder.blockSummary.awaitingSchema}
        </AcceleratorWorkspaceCollapsedEditorWarning>
      ) : null}
    </AcceleratorWorkspaceCollapsedEditorRail>
  );
}

function CollapsedRailItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <AcceleratorWorkspaceCollapsedEditorItem icon={icon} label={label} value={value} />
  );
}
