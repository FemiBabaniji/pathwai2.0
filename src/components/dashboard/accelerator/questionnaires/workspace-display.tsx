import { FileText, Mail, PanelsTopLeft, Sparkles, Table2, UserRound } from "lucide-react";
import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireQuestion,
  AcceleratorQuestionnaireSection,
  AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates-shared";
import {
  buildQuestionnaireBlockSequence,
  buildQuestionnaireQuestionSequence,
  findQuestionnaireBlockSequenceItem,
  findQuestionnaireQuestionSequenceItem,
} from "@/lib/accelerator/questionnaire-block-sequence";
import type { AcceleratorQuestionnaireWorkspaceResponseRow } from "@/lib/accelerator/questionnaire-workspace-types";
import { countQuestions } from "./workspace-template-utils";

export function formatStatusLabel(status: AcceleratorQuestionnaireTemplateRecord["status"]) {
  return status === "live" ? "Live" : status === "archived" ? "Archived" : "Draft";
}

export function statusClassName(status: AcceleratorQuestionnaireTemplateRecord["status"]) {
  return status === "live" ? "live" : status === "archived" ? "archived" : "draft";
}

export function responseStatusLabel(row: AcceleratorQuestionnaireWorkspaceResponseRow) {
  switch (row.status) {
    case "approved": return "Approved";
    case "needs_changes": return "Needs changes";
    case "rejected": return "Rejected";
    case "in_review": return "In review";
    case "submitted": return "Submitted";
    case "scheduled": return "Scheduled";
    case "draft": return "Draft";
    case "sent": return "Sent";
    default: return "Pending";
  }
}

export function responseStatusTone(row: AcceleratorQuestionnaireWorkspaceResponseRow) {
  switch (row.status) {
    case "approved":
    case "submitted":
      return "ok";
    case "needs_changes":
    case "rejected":
      return "warn";
    default:
      return "neutral";
  }
}

export function questionTypeLabel(question: AcceleratorQuestionnaireQuestion) {
  switch (question.type) {
    case "textarea": return "Long text";
    case "single_select": return "Single select";
    case "multi_select": return "Multi-select";
    case "number": return "Number";
    case "date": return "Date";
    default: return "Short text";
  }
}

export function questionBindingLabel(question: AcceleratorQuestionnaireQuestion) {
  if (question.saveTarget.kind === "mapped_field") {
    return question.saveTarget.draftKey;
  }

  return question.saveTarget.fieldKey ?? question.id;
}

export function questionIcon(question: AcceleratorQuestionnaireQuestion) {
  if (question.saveTarget.kind === "mapped_field") return Sparkles;
  if (question.saveTarget.kind === "intake_field") return Table2;
  if (question.type === "single_select" || question.type === "multi_select") return PanelsTopLeft;
  if (question.validation?.format === "email") return Mail;
  if (question.validation?.format === "name") return UserRound;
  return FileText;
}

export function visibleSections(template: AcceleratorQuestionnaireTemplateRecord) {
  const visibleIds = template.ui.builderVisibleSectionIds;
  if (visibleIds.length === 0) {
    return template.sections;
  }

  const sectionSet = new Set(visibleIds);
  return template.sections.filter((section) => sectionSet.has(section.id));
}

export function flattenQuestions(sections: readonly AcceleratorQuestionnaireSection[]) {
  return buildQuestionnaireQuestionSequence(sections).map((item) => ({
    section: item.section,
    question: item.block.field,
  }));
}

export function flattenBlocks(sections: readonly AcceleratorQuestionnaireSection[]) {
  return buildQuestionnaireBlockSequence(sections).map((item) => ({
    section: item.section,
    block: item.block,
  }));
}

export function findQuestionById(template: AcceleratorQuestionnaireTemplateRecord, questionId: string | null) {
  const item = findQuestionnaireQuestionSequenceItem(template.sections, questionId);
  return item ? { section: item.section, question: item.block.field } : null;
}

export function findBlockById(template: AcceleratorQuestionnaireTemplateRecord, blockId: string | null) {
  const item = findQuestionnaireBlockSequenceItem(template.sections, blockId);
  return item ? {
    section: item.section,
    block: item.block,
  } satisfies {
    section: AcceleratorQuestionnaireSection;
    block: AcceleratorQuestionnaireBlock;
  } : null;
}

export function buildVisibleQuestionPairs(template: AcceleratorQuestionnaireTemplateRecord) {
  const pairs = buildQuestionnaireQuestionSequence(visibleSections(template)).map((item) => ({
    section: item.section,
    question: item.block.field,
  }));
  const visibleCount = template.ui.builderVisibleQuestionCount;
  if (!visibleCount || pairs.length <= visibleCount) {
    return { pairs, hiddenCount: 0 };
  }

  return { pairs: pairs.slice(0, visibleCount), hiddenCount: pairs.length - visibleCount };
}

export function StatusPill({
  onClick,
  status,
}: {
  onClick?: (() => void) | null;
  status: AcceleratorQuestionnaireTemplateRecord["status"];
}) {
  return (
    <span
      className={`status-pill ${statusClassName(status)}`}
      onClick={onClick ?? undefined}
      role={onClick ? "button" : undefined}
      title={onClick ? "Click to change questionnaire status." : undefined}
    >
      <span className="dot" />
      {formatStatusLabel(status)}
    </span>
  );
}

export { countQuestions };
