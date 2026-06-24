import type {
  AcceleratorQuestionnaireDeliveryMode,
  AcceleratorQuestionnaireTemplateKind,
  AcceleratorQuestionnaireTemplateRecord,
} from "@/lib/accelerator/questionnaire-templates-shared";

export type QuestionnaireTemplateSaveInput = {
  distribution: AcceleratorQuestionnaireTemplateRecord["distribution"];
  integration: AcceleratorQuestionnaireTemplateRecord["integration"];
  kind: AcceleratorQuestionnaireTemplateKind;
  metadata: AcceleratorQuestionnaireTemplateRecord["metadata"];
  questionnaireSlug: string;
  sections: AcceleratorQuestionnaireTemplateRecord["sections"];
  status: AcceleratorQuestionnaireTemplateRecord["status"];
  title: string;
  deliveryMode: AcceleratorQuestionnaireDeliveryMode;
  description: string | null;
  ui: AcceleratorQuestionnaireTemplateRecord["ui"];
};

export type QuestionnaireWorkspaceTransport = {
  saveTemplate?: (args: QuestionnaireTemplateSaveInput) => Promise<{
    error?: string;
    template?: AcceleratorQuestionnaireTemplateRecord;
  }>;
  templateApiBasePath: string;
  tenantSlug?: string | null;
};

export async function saveQuestionnaireTemplate(args: QuestionnaireTemplateSaveInput & {
  transport: QuestionnaireWorkspaceTransport;
}): Promise<{ error?: string; template?: AcceleratorQuestionnaireTemplateRecord }> {
  if (args.transport.saveTemplate) {
    return args.transport.saveTemplate({
      questionnaireSlug: args.questionnaireSlug,
      kind: args.kind,
      deliveryMode: args.deliveryMode,
      status: args.status,
      title: args.title,
      description: args.description,
      sections: args.sections,
      distribution: args.distribution,
      integration: args.integration,
      ui: args.ui,
      metadata: args.metadata,
    });
  }

  const response = await fetch(`${args.transport.templateApiBasePath}/${encodeURIComponent(args.questionnaireSlug)}`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
    },
    body: JSON.stringify({
      kind: args.kind,
      tenantSlug: args.transport.tenantSlug ?? null,
      deliveryMode: args.deliveryMode,
      status: args.status,
      title: args.title,
      description: args.description,
      sections: args.sections,
      distribution: args.distribution,
      integration: args.integration,
      ui: args.ui,
      metadata: args.metadata,
    }),
  });

  const result = await response.json().catch(() => ({})) as { error?: string; template?: AcceleratorQuestionnaireTemplateRecord };
  if (!response.ok) {
    return {
      error: typeof result.error === "string" ? result.error : "Unable to save questionnaire",
    };
  }

  return result;
}
