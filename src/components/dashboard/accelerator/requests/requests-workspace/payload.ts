import type {
  AcceleratorQuestionnaireBlock,
  AcceleratorQuestionnaireBlockAnswerType,
  AcceleratorQuestionnaireQuestion,
} from "@/lib/accelerator/questionnaire-templates";
import type {
  BuilderBlock,
  FrameBuilderState,
} from "./types";
import {
  readString,
  slugify,
} from "./utils";

function extractReminderOffset(label: string) {
  const lower = label.toLowerCase();
  if (lower.includes("day of")) return 0;
  if (lower.includes("overdue")) {
    const match = label.match(/(\d+)/);
    return match ? -Number.parseInt(match[1] ?? "0", 10) : -1;
  }
  const match = label.match(/(\d+)/);
  return match ? Number.parseInt(match[1] ?? "0", 10) : null;
}

function buildChoiceOptionId(label: string, index: number) {
  const normalized = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return normalized ? `${normalized}_${index + 1}` : `option_${index + 1}`;
}

function readBuilderBlockOptions(block: BuilderBlock) {
  if (block.type === "yesno") {
    return [{ id: "yes", label: "Yes" }, { id: "no", label: "No" }] as const;
  }

  if (block.type !== "select" && block.type !== "multi") {
    return [] as const;
  }

  const options = (block.options ?? [])
    .map((option, index) => ({
      id: option.id || buildChoiceOptionId(option.label, index),
      label: option.label,
    }))
    .filter((option) => option.label.trim().length > 0);

  if (options.length > 0) {
    return options;
  }

  return [
    { id: "option_1", label: "Option 1" },
    { id: "option_2", label: "Option 2" },
  ] as const;
}

function readBuilderBlockAnswerType(block: BuilderBlock): AcceleratorQuestionnaireBlockAnswerType | null {
  if (block.type === "text") return "text";
  if (block.type === "long-text") return "long-text";
  if (block.type === "select") return "select";
  if (block.type === "multi") return "multi";
  if (block.type === "yesno") return "yesno";
  if (block.type === "metric") return "metric";
  if (block.type === "scale") return "scale";
  if (block.type === "date") return "date";
  if (block.type === "property" && block.metadata?.questionType !== "request") return "long-text";
  return null;
}

function buildBuilderBlockMetadata(block: BuilderBlock) {
  const answerType = readBuilderBlockAnswerType(block);
  if (!block.metadata && !answerType) {
    return null;
  }

  if (!answerType) {
    return block.metadata ?? null;
  }

  return {
    ...(block.metadata ?? {}),
    questionType: block.metadata?.questionType ?? "question",
    answerType,
  };
}

function buildQuestionPayload(block: BuilderBlock): AcceleratorQuestionnaireQuestion {
  const id = slugify(block.q) || block.id;
  if (block.type === "yesno") {
    return {
      id,
      label: block.q,
      helpText: readString(block.help),
      type: "single_select",
      required: block.required,
      options: readBuilderBlockOptions(block),
      saveTarget: { kind: "custom_questionnaire_field", fieldKey: id },
      validation: { required: block.required, optionSet: "yes_no" },
    };
  }

  if (block.type === "select" || block.type === "multi") {
    return {
      id,
      label: block.q,
      helpText: readString(block.help),
      type: block.type === "select" ? "single_select" : "multi_select",
      required: block.required,
      options: readBuilderBlockOptions(block),
      saveTarget: { kind: "custom_questionnaire_field", fieldKey: id },
      validation: { required: block.required, optionSet: block.type === "multi" ? "array" : null },
    };
  }

  if (block.type === "scale" || block.type === "metric") {
    return {
      id,
      label: block.q,
      helpText: readString(block.help),
      type: "number",
      required: block.required,
      options: [],
      saveTarget: { kind: "custom_questionnaire_field", fieldKey: id },
      validation: { required: block.required, optionSet: block.type === "scale" ? "scale_1_10" : "metric" },
    };
  }

  return {
    id,
    label: block.q,
    helpText: readString(block.help),
    type: block.type === "date" ? "date" : block.type === "long-text" || block.type === "property" ? "textarea" : "text",
    required: block.required,
    options: [],
    saveTarget: { kind: "custom_questionnaire_field", fieldKey: id },
    validation: { required: block.required, optionSet: block.type === "property" ? "property" : null },
  };
}

function buildTemplateBlockPayload(block: BuilderBlock): AcceleratorQuestionnaireBlock {
  if (block.type === "file") {
    return {
      id: block.id,
      kind: "upload",
      label: block.q,
      helpText: readString(block.help),
      required: block.required,
      acceptedFileTypes: ["pdf", "png", "jpg", "jpeg", "webp"],
      maxFiles: 1,
      metadata: buildBuilderBlockMetadata(block),
    };
  }

  return {
    id: block.id,
    kind: "question",
    metadata: buildBuilderBlockMetadata(block),
    field: buildQuestionPayload(block),
  };
}

export function buildScheduledAt(state: FrameBuilderState) {
  const now = new Date();
  const candidate = new Date(now.getFullYear(), now.getMonth(), Math.max(1, Math.min(28, state.dueDay || 1)));
  const [hours, minutes] = (state.sendTime || "09:00").split(":").map((value) => Number.parseInt(value, 10));
  candidate.setHours(Number.isFinite(hours) ? hours : 9, Number.isFinite(minutes) ? minutes : 0, 0, 0);

  if (state.requestType === "one_time") {
    while (candidate <= now) candidate.setMonth(candidate.getMonth() + 1);
  } else if (state.cadence === "weekly") {
    while (candidate <= now) candidate.setDate(candidate.getDate() + Math.max(1, state.repeatEvery) * 7);
  } else if (state.cadence === "monthly") {
    while (candidate <= now) candidate.setMonth(candidate.getMonth() + Math.max(1, state.repeatEvery));
  } else {
    while (candidate <= now) candidate.setMonth(candidate.getMonth() + 3);
  }

  if (state.weekdaysOnly) {
    const weekday = candidate.getDay();
    if (weekday === 6) candidate.setDate(candidate.getDate() + 2);
    if (weekday === 0) candidate.setDate(candidate.getDate() + 1);
  }

  return candidate.toISOString();
}

export function buildRequestPayload(args: {
  sourceReference: string;
  state: FrameBuilderState;
}) {
  const requestType = args.state.requestType;
  const cadence = requestType === "one_time" ? "one_time" : args.state.cadence;
  return {
    title: args.state.title,
    description: args.state.description,
    requestType,
    launchMode: args.state.launchMode,
    audience: "specific_portals",
    targetPortalIds: args.state.targetPortalIds,
    schedule: {
      cadence,
      intervalValue: args.state.cadence === "quarterly" ? 3 : Math.max(1, args.state.repeatEvery),
      intervalUnit: args.state.cadence === "weekly" ? "weeks" : "months",
      dueDay: Math.max(1, args.state.dueDay || 1),
      sendTime: args.state.sendTime,
      timezone: "America/Toronto",
      weekdaysOnly: args.state.weekdaysOnly,
      scheduledAt: args.state.launchMode === "schedule_at" ? buildScheduledAt(args.state) : null,
    },
    reminders: args.state.reminders.map((reminder) => ({
      id: reminder.id,
      label: reminder.label,
      enabled: reminder.enabled,
      offsetDays: extractReminderOffset(reminder.label),
      subject: reminder.subject,
      body: reminder.body,
    })),
    automationFlags: args.state.automationFlags,
    sections: [{
      id: "section_main",
      title: "Blocks",
      description: null,
      blocks: args.state.blocks.map(buildTemplateBlockPayload),
    }],
    ui: {
      sourceReference: args.sourceReference,
      contactTarget: args.state.contactTarget,
    },
  };
}
