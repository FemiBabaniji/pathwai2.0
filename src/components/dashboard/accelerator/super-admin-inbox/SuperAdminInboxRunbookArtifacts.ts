export type PromptModuleArtifact = {
  moduleId: string;
  prompt: string;
};

export type RunbookArtifact = {
  approvalPoints: readonly string[];
  failureCases: readonly string[];
  owner: string;
  promptFunction: {
    aiConnectionLabel: string;
    inputInstructions: string;
    outputLabel: string;
  } | null;
  requiredInputs: readonly string[];
  reusablePromptModule: PromptModuleArtifact | null;
  runbookId: string;
  stepByStepSop: readonly string[];
  toolsConnectorsNeeded: readonly string[];
  workflowName: string;
};

export type HandoffPlan = {
  automationCoverage: number;
  clientFacingDocs: readonly string[];
  permissions: readonly string[];
  recommendedMode: string;
  remainingHumanJudgment: string;
  risk: string;
  sampleRuns: readonly string[];
  sandboxExercises: readonly string[];
  trainingChecklist: readonly string[];
  trainingRequiredSessions: number;
  workflow: string;
};

export type RunbookFunctionContract = {
  aiBinding: {
    aiConnectionLabel: string;
    externalSystem: "configured_external_ai";
    promptModuleId: string;
    promptVersion: string;
    runtimeAdapter: "accelerator.external_ai.prompt_runner.v1";
    selectionRule: "tenant_binding_required";
  };
  functionId: string;
  inputInstructions: string;
  inputFields: readonly {
    key: string;
    label: string;
    required: boolean;
    source: "form" | "tenant_context" | "member_context" | "source_ref";
  }[];
  output: {
    artifactLabel: string;
    approvalRequired: boolean;
    receiptSchema: "accelerator.prompt_function.output_receipt";
  };
  prompt: string;
  schema: "accelerator.runbook_function_contract";
  title: string;
  version: 1;
};

export function readRunbook(value: Record<string, unknown> | null): RunbookArtifact | null {
  if (!value) return null;
  return {
    approvalPoints: readStringArray(value.approvalPoints),
    failureCases: readStringArray(value.failureCases),
    owner: readString(value.owner) ?? "hybrid",
    promptFunction: readPromptFunction(value.promptFunction),
    requiredInputs: readStringArray(value.requiredInputs),
    reusablePromptModule: readPromptModule(value.reusablePromptModule),
    runbookId: readString(value.runbookId) ?? "runbook",
    stepByStepSop: readStringArray(value.stepByStepSop),
    toolsConnectorsNeeded: readStringArray(value.toolsConnectorsNeeded),
    workflowName: readString(value.workflowName) ?? "Workflow",
  };
}

export function readHandoff(value: Record<string, unknown> | null): HandoffPlan | null {
  if (!value) return null;
  return {
    automationCoverage: readNumber(value.automationCoverage) ?? 0,
    clientFacingDocs: readDisplayArray(value.clientFacingDocs),
    permissions: readStringArray(value.permissions),
    recommendedMode: readString(value.recommendedMode) ?? "hybrid",
    remainingHumanJudgment: readString(value.remainingHumanJudgment) ?? "Client-visible approval",
    risk: readString(value.risk) ?? "medium",
    sampleRuns: readDisplayArray(value.sampleRuns),
    sandboxExercises: readStringArray(value.sandboxExercises),
    trainingChecklist: readStringArray(value.trainingChecklist),
    trainingRequiredSessions: readNumber(value.trainingRequiredSessions) ?? 1,
    workflow: readString(value.workflow) ?? "Workflow",
  };
}

export function buildRunbookFunctionContract(args: {
  expectedArtifact: string | null;
  runbook: RunbookArtifact;
}): RunbookFunctionContract {
  const promptModuleId = args.runbook.reusablePromptModule?.moduleId ?? `${args.runbook.runbookId}.prompt.v1`;
  const promptFunction = args.runbook.promptFunction;
  return {
    aiBinding: {
      aiConnectionLabel: promptFunction?.aiConnectionLabel ?? "Tenant-approved external AI",
      externalSystem: "configured_external_ai",
      promptModuleId,
      promptVersion: `${promptModuleId}.prompt@v1`,
      runtimeAdapter: "accelerator.external_ai.prompt_runner.v1",
      selectionRule: "tenant_binding_required",
    },
    functionId: `function.${args.runbook.runbookId}`,
    inputInstructions: promptFunction?.inputInstructions ?? "Use the runtime member or managed object, source refs, requested outcome, and human judgment captured in Inbox.",
    inputFields: [
      { key: "tenant_id", label: "Tenant", required: true, source: "tenant_context" },
      { key: "managed_object_id", label: "Member or managed object", required: false, source: "member_context" },
      { key: "source_refs", label: "Source refs", required: true, source: "source_ref" },
      { key: "request", label: "Requested outcome", required: true, source: "form" },
      { key: "judgment_notes", label: "Human judgment notes", required: true, source: "form" },
      { key: "output_format", label: "Expected artifact", required: true, source: "form" },
    ],
    output: {
      artifactLabel: promptFunction?.outputLabel ?? args.expectedArtifact ?? "Client-ready artifact",
      approvalRequired: true,
      receiptSchema: "accelerator.prompt_function.output_receipt",
    },
    prompt: args.runbook.reusablePromptModule?.prompt ?? "Use tenant context, source refs, and operator judgment to produce the requested client-ready output with citations and approval flags.",
    schema: "accelerator.runbook_function_contract",
    title: args.runbook.workflowName,
    version: 1,
  };
}

export function formatToken(value: string) {
  return value.replaceAll("_", " ");
}

function readPromptModule(value: unknown): PromptModuleArtifact | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  return {
    moduleId: readString(record.moduleId) ?? "ea.workflow.runbook.v1",
    prompt: readString(record.prompt) ?? "",
  };
}

function readPromptFunction(value: unknown): RunbookArtifact["promptFunction"] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  return {
    aiConnectionLabel: readString(record.aiConnectionLabel) ?? "Tenant-approved external AI",
    inputInstructions: readString(record.inputInstructions) ?? "Request, judgment notes, and desired output. Tenant/member context attaches automatically.",
    outputLabel: readString(record.outputLabel) ?? "Client-ready artifact",
  };
}

function readDisplayArray(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.map((item) => {
    if (typeof item === "string") return item;
    if (!item || typeof item !== "object" || Array.isArray(item)) return null;
    const record = item as Record<string, unknown>;
    return [
      readString(record.label) ?? readString(record.title),
      readString(record.kind) ?? readString(record.mode),
    ].filter(Boolean).join(" / ");
  }).filter((item): item is string => Boolean(item));
}

function readStringArray(value: unknown) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
}

function readString(value: unknown) {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function readNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}
