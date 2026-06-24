import { useMemo, useState } from "react";
import type {
  AcceleratorWorkspaceQuestionCopy,
  AcceleratorWorkspaceQuestionnaireTabKey,
} from "@/components/dashboard/accelerator/ui/AcceleratorWorkspacePrimitives";
import type { AcceleratorSolutionAvailableWidget } from "@/lib/accelerator/workspace-pages/solutions-client-contracts";
import {
  buildSolutionDesignQuestionnaireModel,
  filterQuestionGroups,
  findQuestionByKey,
  type BuilderState,
  type SolutionDesignQuestionModel,
} from "./SolutionDesignQuestionnaireModel";

type BuilderTab = AcceleratorWorkspaceQuestionnaireTabKey;

export function useSolutionDesignQuestionnaireController({
  availableWidgets,
  builder,
  onPersistQuestionCopy,
  persistedQuestionCopy,
}: {
  availableWidgets: readonly AcceleratorSolutionAvailableWidget[];
  builder: BuilderState;
  onPersistQuestionCopy?: (key: string, copy: AcceleratorWorkspaceQuestionCopy) => Promise<boolean>;
  persistedQuestionCopy: Record<string, AcceleratorWorkspaceQuestionCopy>;
}) {
  const [activeTab, setActiveTab] = useState<BuilderTab>("questions");
  const [query, setQuery] = useState("");
  const [openQuestionKey, setOpenQuestionKey] = useState<string | null>(null);
  const [questionCopyEdits, setQuestionCopyEdits] = useState<Record<string, AcceleratorWorkspaceQuestionCopy>>({});
  const [savingQuestionKey, setSavingQuestionKey] = useState<string | null>(null);
  const questionnaire = useMemo(
    () => buildSolutionDesignQuestionnaireModel(builder, availableWidgets),
    [availableWidgets, builder],
  );
  const visibleGroups = filterQuestionGroups(questionnaire.groups, query);
  const selectedQuestion = findQuestionByKey(questionnaire.groups, openQuestionKey);

  return {
    activeTab,
    getQuestionCopy: (question: SolutionDesignQuestionModel) => ({
      ...question.copy,
      ...persistedQuestionCopy[question.key],
      ...questionCopyEdits[question.key],
    }),
    isQuestionDirty: (question: SolutionDesignQuestionModel) => Boolean(questionCopyEdits[question.key]),
    openQuestionKey,
    query,
    questionCopyEdits,
    questionnaire,
    saveQuestionCopy: async (question: SolutionDesignQuestionModel, copy: AcceleratorWorkspaceQuestionCopy) => {
      await saveQuestionCopyDraft({
        copy,
        onPersistQuestionCopy,
        question,
        setQuestionCopyEdits,
        setSavingQuestionKey,
      });
    },
    savingQuestionKey,
    selectedQuestion,
    setActiveTab,
    setOpenQuestionKey,
    setQuery,
    updateQuestionCopy: (question: SolutionDesignQuestionModel, patch: Partial<AcceleratorWorkspaceQuestionCopy>) => {
      setQuestionCopyEdits((current) => ({
        ...current,
        [question.key]: { ...question.copy, ...current[question.key], ...patch },
      }));
    },
    discardQuestionCopy: (question: SolutionDesignQuestionModel) => {
      setQuestionCopyEdits((current) => {
        const next = { ...current };
        delete next[question.key];
        return next;
      });
    },
    visibleGroups,
  };
}

async function saveQuestionCopyDraft({
  copy,
  onPersistQuestionCopy,
  question,
  setQuestionCopyEdits,
  setSavingQuestionKey,
}: {
  copy: AcceleratorWorkspaceQuestionCopy;
  onPersistQuestionCopy?: (key: string, copy: AcceleratorWorkspaceQuestionCopy) => Promise<boolean>;
  question: SolutionDesignQuestionModel;
  setQuestionCopyEdits: (updater: (current: Record<string, AcceleratorWorkspaceQuestionCopy>) => Record<string, AcceleratorWorkspaceQuestionCopy>) => void;
  setSavingQuestionKey: (updater: string | null | ((current: string | null) => string | null)) => void;
}) {
  if (!onPersistQuestionCopy) return;
  setSavingQuestionKey(question.key);
  try {
    const saved = await onPersistQuestionCopy(question.key, copy);
    if (saved) {
      setQuestionCopyEdits((current) => {
        const currentCopy = current[question.key];
        if (currentCopy && (currentCopy.prompt !== copy.prompt || currentCopy.helper !== copy.helper)) {
          return current;
        }
        const next = { ...current };
        delete next[question.key];
        return next;
      });
    }
  } finally {
    setSavingQuestionKey((current) => current === question.key ? null : current);
  }
}

export type SolutionDesignQuestionnaireController = ReturnType<
  typeof useSolutionDesignQuestionnaireController
>;
