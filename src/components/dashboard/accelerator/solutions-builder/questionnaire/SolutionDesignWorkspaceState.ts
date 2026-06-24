import { useMemo, useState } from "react";
import { buildSolutionPortalBlockDesignerState } from "@/lib/accelerator/workspace-pages/solution-design-model";
import type { AcceleratorSolutionDesignWorkspacePageData } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import type {
  AcceleratorWorkspacePreviewViewport,
  AcceleratorWorkspaceQuestionCopy,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { SolutionSourceConnectorSaveInput } from "../SolutionSourceSetupPanel";
import {
  emptyPortalEditorSelection,
  type SolutionPortalEditorSelection,
} from "../SolutionDesignTokenInspector";
import {
  mergeSolutionQuestionCopyOverride,
  readSolutionQuestionCopyOverrides,
  SOLUTION_QUESTION_COPY_METADATA_KEY,
} from "./SolutionDesignQuestionnaireCopyState";

export type ReadyDesignData = AcceleratorSolutionDesignWorkspacePageData & {
  builder: NonNullable<AcceleratorSolutionDesignWorkspacePageData["builder"]>;
  solution: NonNullable<AcceleratorSolutionDesignWorkspacePageData["solution"]>;
};

export function useSolutionDesignWorkspaceState(data: ReadyDesignData) {
  const [solution, setSolution] = useState(data.solution);
  const [busy, setBusy] = useState(false);
  const [draggedWidgetId, setDraggedWidgetId] = useState<string | null>(null);
  const [editorExpanded, setEditorExpanded] = useState(true);
  const [portalPreviewOpen, setPortalPreviewOpen] = useState(data.initialPortalPreviewOpen);
  const [selectedSourceMappingId, setSelectedSourceMappingId] = useState<string | null>(null);
  const [selection, setSelection] = useState<SolutionPortalEditorSelection>(() => emptyPortalEditorSelection());
  const [viewport, setViewport] = useState<AcceleratorWorkspacePreviewViewport>("desktop");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const builder = useMemo(() => buildSolutionPortalBlockDesignerState({
    solution,
    tenantName: data.tenantName,
    previewObject: data.previewObject,
    widgets: data.availableWidgets,
  }), [data.availableWidgets, data.previewObject, data.tenantName, solution]);
  const questionCopyOverrides = useMemo(
    () => readSolutionQuestionCopyOverrides(solution.metadata),
    [solution.metadata],
  );

  const persistence = useWorkspacePersistence({
    data,
    questionCopyOverrides,
    setBusy,
    setSolution,
    setStatusMessage,
    solution,
  });
  const selectWidgetForBuilder = (widgetId: string) => {
    setPortalPreviewOpen(false);
    selectWidget(widgetId, { setSelectedSourceMappingId, setSelection });
  };

  return {
    addBlock: (widgetId: string) => addBlock(widgetId, {
      persistSelectedWidgets: persistence.persistSelectedWidgets,
      selectWidget: selectWidgetForBuilder,
      solution,
    }),
    backToWidget: () => setSelection((current) => ({ ...current, drilledToken: null })),
    builder,
    busy,
    closeSource: () => setSelectedSourceMappingId(null),
    dropBlock: (targetWidgetId: string) => dropBlock(targetWidgetId, {
      draggedWidgetId,
      persistSelectedWidgets: persistence.persistSelectedWidgets,
      setDraggedWidgetId,
      solution,
    }),
    editorExpanded,
    closePortalPreview: () => {
      setPortalPreviewOpen(false);
      setEditorExpanded(true);
    },
    moveBlock: (widgetId: string, direction: "down" | "up") => moveBlock(widgetId, direction, {
      persistSelectedWidgets: persistence.persistSelectedWidgets,
      solution,
    }),
    openWorkspace: (widgetId: string) => setSelection({ drilledToken: null, mode: "workspace", widgetId }),
    openPortalPreview: () => {
      setSelectedSourceMappingId(null);
      setSelection(emptyPortalEditorSelection());
      setPortalPreviewOpen(true);
    },
    persistQuestionCopyOverride: persistence.persistQuestionCopyOverride,
    persistSourceBinding: persistence.persistSourceBinding,
    portalPreviewOpen,
    questionCopyOverrides,
    readyData: { ...data, builder, solution },
    removeBlock: (widgetId: string) => removeBlock(widgetId, {
      persistSelectedWidgets: persistence.persistSelectedWidgets,
      selection,
      setSelection,
      solution,
    }),
    selectSource: (sourceMappingId: string) => {
      setPortalPreviewOpen(false);
      setEditorExpanded(true);
      setSelectedSourceMappingId(sourceMappingId);
      setSelection(emptyPortalEditorSelection());
    },
    selectWidget: selectWidgetForBuilder,
    selectedSourceMappingId,
    selection,
    setDraggedWidgetId,
    setEditorExpanded,
    setSelection,
    setViewport,
    solution,
    statusMessage,
    viewport,
  };
}

function useWorkspacePersistence({
  data,
  questionCopyOverrides,
  setBusy,
  setSolution,
  setStatusMessage,
  solution,
}: {
  data: ReadyDesignData;
  questionCopyOverrides: Record<string, AcceleratorWorkspaceQuestionCopy>;
  setBusy: (busy: boolean) => void;
  setSolution: (solution: ReadyDesignData["solution"]) => void;
  setStatusMessage: (message: string | null) => void;
  solution: ReadyDesignData["solution"];
}) {
  return {
    persistQuestionCopyOverride: async (key: string, nextCopy: AcceleratorWorkspaceQuestionCopy) => {
      const nextOverrides = mergeSolutionQuestionCopyOverride({ current: questionCopyOverrides, key, nextCopy });
      return persistSolutionChange({
        fallback: "Failed to save question text.",
        run: () => patchMetadata({
          data,
          metadata: {
            [SOLUTION_QUESTION_COPY_METADATA_KEY]: nextOverrides,
            updatedFromSurface: "solution_member_intake_question_editor",
          },
          solution,
        }),
        setBusy,
        setSolution,
        setStatusMessage,
        start: "Saving member-facing question text to the solution draft...",
        success: "Question text saved to the solution draft.",
      });
    },
    persistSelectedWidgets: async (selectedWidgetIds: readonly string[]) => {
      await persistSolutionChange({
        fallback: "Failed to save portal blocks.",
        run: () => patchSelectedWidgets({ data, selectedWidgetIds, solution }),
        setBusy,
        setSolution,
        setStatusMessage,
        start: "Saving portal blocks through accelerator.portal.block.configure...",
        success: "Portal blocks saved to accelerator_solution_design_sessions.",
      });
    },
    persistSourceBinding: async (input: SolutionSourceConnectorSaveInput) => {
      await persistSolutionChange({
        fallback: "Failed to save source binding.",
        run: () => patchSourceBinding({ data, input, solution }),
        setBusy,
        setSolution,
        setStatusMessage,
        start: `Saving ${input.sourceKind} questionnaire through accelerator.solution.update_source_mapping...`,
        success: "Source questionnaire saved. The release gate will use its request-block contract and connector state.",
      });
    },
  };
}

async function persistSolutionChange({
  fallback,
  run,
  setBusy,
  setSolution,
  setStatusMessage,
  start,
  success,
}: {
  fallback: string;
  run: () => Promise<ReadyDesignData["solution"]>;
  setBusy: (busy: boolean) => void;
  setSolution: (solution: ReadyDesignData["solution"]) => void;
  setStatusMessage: (message: string | null) => void;
  start: string;
  success: string;
}) {
  setBusy(true);
  setStatusMessage(start);
  try {
    setSolution(await run());
    setStatusMessage(success);
    return true;
  } catch (error) {
    setStatusMessage(error instanceof Error ? error.message : fallback);
    return false;
  } finally {
    setBusy(false);
  }
}

async function patchSelectedWidgets({
  data,
  selectedWidgetIds,
  solution,
}: {
  data: ReadyDesignData;
  selectedWidgetIds: readonly string[];
  solution: ReadyDesignData["solution"];
}) {
  const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}`, {
    body: JSON.stringify({
      metadata: { portalBuilderStarted: true, updatedFromSurface: "solution_portal_block_builder" },
      selectedWidgetIds,
      tenantSlug: data.tenantSlug,
    }),
    headers: { "Content-Type": "application/json" },
    method: "PATCH",
  });
  return readSolutionResponse(response, "Failed to save portal blocks.");
}

async function patchSourceBinding({
  data,
  input,
  solution,
}: {
  data: ReadyDesignData;
  input: SolutionSourceConnectorSaveInput;
  solution: ReadyDesignData["solution"];
}) {
  const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}`, {
    body: JSON.stringify({
      connectorBindings: input.connectorBindings,
      metadata: { updatedFromSurface: "solution_source_questionnaire_builder" },
      sourceIntakeSections: input.sourceIntakeSections,
      sourceMappings: input.sourceMappings,
      tenantSlug: data.tenantSlug,
    }),
    headers: { "Content-Type": "application/json" },
    method: "PATCH",
  });
  return readSolutionResponse(response, "Failed to save source binding.");
}

async function patchMetadata({
  data,
  metadata,
  solution,
}: {
  data: ReadyDesignData;
  metadata: Record<string, unknown>;
  solution: ReadyDesignData["solution"];
}) {
  const response = await fetch(`${data.backend.apiBasePath}/${encodeURIComponent(solution.solutionSlug)}`, {
    body: JSON.stringify({
      metadata,
      tenantSlug: data.tenantSlug,
    }),
    headers: { "Content-Type": "application/json" },
    method: "PATCH",
  });
  return readSolutionResponse(response, "Failed to save solution metadata.");
}

async function readSolutionResponse(response: Response, fallbackMessage: string): Promise<ReadyDesignData["solution"]> {
  const payload = await response.json() as { error?: string; solution?: ReadyDesignData["solution"] };
  if (!response.ok || !payload.solution) throw new Error(payload.error ?? fallbackMessage);
  return payload.solution;
}

function addBlock(
  widgetId: string,
  args: {
    persistSelectedWidgets: (selectedWidgetIds: readonly string[]) => void;
    selectWidget: (widgetId: string) => void;
    solution: ReadyDesignData["solution"];
  },
) {
  if (args.solution.selectedWidgetIds.includes(widgetId)) return;
  args.selectWidget(widgetId);
  args.persistSelectedWidgets([...args.solution.selectedWidgetIds, widgetId]);
}

function removeBlock(
  widgetId: string,
  args: {
    persistSelectedWidgets: (selectedWidgetIds: readonly string[]) => void;
    selection: SolutionPortalEditorSelection;
    setSelection: (selection: SolutionPortalEditorSelection) => void;
    solution: ReadyDesignData["solution"];
  },
) {
  if (args.selection.widgetId === widgetId) args.setSelection(emptyPortalEditorSelection());
  args.persistSelectedWidgets(args.solution.selectedWidgetIds.filter((id) => id !== widgetId));
}

function moveBlock(
  widgetId: string,
  direction: "down" | "up",
  args: {
    persistSelectedWidgets: (selectedWidgetIds: readonly string[]) => void;
    solution: ReadyDesignData["solution"];
  },
) {
  const currentIndex = args.solution.selectedWidgetIds.indexOf(widgetId);
  const nextIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
  if (currentIndex < 0 || nextIndex < 0 || nextIndex >= args.solution.selectedWidgetIds.length) return;
  const nextWidgetIds = [...args.solution.selectedWidgetIds];
  nextWidgetIds.splice(currentIndex, 1);
  nextWidgetIds.splice(nextIndex, 0, widgetId);
  args.persistSelectedWidgets(nextWidgetIds);
}

function dropBlock(
  targetWidgetId: string,
  args: {
    draggedWidgetId: string | null;
    persistSelectedWidgets: (selectedWidgetIds: readonly string[]) => void;
    setDraggedWidgetId: (widgetId: string | null) => void;
    solution: ReadyDesignData["solution"];
  },
) {
  if (!args.draggedWidgetId || args.draggedWidgetId === targetWidgetId) return;
  const nextWidgetIds = args.solution.selectedWidgetIds.filter((id) => id !== args.draggedWidgetId);
  const targetIndex = nextWidgetIds.indexOf(targetWidgetId);
  if (targetIndex < 0) return;
  nextWidgetIds.splice(targetIndex, 0, args.draggedWidgetId);
  args.setDraggedWidgetId(null);
  args.persistSelectedWidgets(nextWidgetIds);
}

function selectWidget(
  widgetId: string,
  args: {
    setSelectedSourceMappingId: (sourceMappingId: string | null) => void;
    setSelection: (selection: SolutionPortalEditorSelection) => void;
  },
) {
  args.setSelectedSourceMappingId(null);
  args.setSelection({ drilledToken: null, mode: "dashboard", widgetId });
}
