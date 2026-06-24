import {
  AcceleratorWorkspaceQuestionEditor,
  AcceleratorWorkspaceQuestionInspectorPanel,
  type AcceleratorWorkspaceQuestionCopy,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { SolutionDesignQuestionModel } from "./SolutionDesignQuestionnaireModel";

export function SolutionDesignQuestionInspector({
  onClose,
  onCopyChange,
  onDiscard,
  onSave,
  question,
  questionCopy,
  questionDirty,
  saving,
}: {
  onClose: () => void;
  onCopyChange: (patch: Partial<AcceleratorWorkspaceQuestionCopy>) => void;
  onDiscard: () => void;
  onSave: (copy: AcceleratorWorkspaceQuestionCopy) => void | Promise<void>;
  question: SolutionDesignQuestionModel;
  questionCopy: AcceleratorWorkspaceQuestionCopy;
  questionDirty: boolean;
  saving: boolean;
}) {
  return (
    <AcceleratorWorkspaceQuestionInspectorPanel
      eyebrow={question.widgetLabel}
      onClose={onClose}
      subtitle={question.fieldPath}
      title={question.label}
    >
      <div className="question-copy-actions">
        <button className="btn btn-ghost" disabled={!questionDirty || saving} onClick={onDiscard} type="button">Discard</button>
        <button className="btn btn-primary" disabled={!questionDirty || saving} onClick={() => onSave(questionCopy)} type="button">
          {saving ? "Saving..." : "Save text"}
        </button>
      </div>
      <AcceleratorWorkspaceQuestionEditor
        copy={questionCopy}
        disabled={saving}
        dirty={questionDirty}
        onCopyChange={(patch) => onCopyChange({ ...questionCopy, ...patch })}
        question={question}
      />
    </AcceleratorWorkspaceQuestionInspectorPanel>
  );
}

export function updateQuestionCopyDraft(
  setQuestionCopyEdits: (updater: (current: Record<string, AcceleratorWorkspaceQuestionCopy>) => Record<string, AcceleratorWorkspaceQuestionCopy>) => void,
  question: SolutionDesignQuestionModel,
  patch: Partial<AcceleratorWorkspaceQuestionCopy>,
) {
  setQuestionCopyEdits((current) => ({
    ...current,
    [question.key]: { ...question.copy, ...current[question.key], ...patch },
  }));
}

export function clearQuestionCopyDraft(
  setQuestionCopyEdits: (updater: (current: Record<string, AcceleratorWorkspaceQuestionCopy>) => Record<string, AcceleratorWorkspaceQuestionCopy>) => void,
  question: SolutionDesignQuestionModel,
) {
  setQuestionCopyEdits((current) => {
    const next = { ...current };
    delete next[question.key];
    return next;
  });
}
