import { describe, expect, it } from "vitest";
import { buildPortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import { buildPortalBuilderInstantiationQuestionGroups } from "@/lib/accelerator/portal-builder/question-contracts";
import {
  buildSolutionSourceIntakePlan,
  buildSourceIntakeSubmissionPrimitiveInput,
  evaluateSolutionSourceIntakePlan,
  mapSourceMappingsFromQuestionnaireSections,
  readSolutionSourceIntakePlanFromMetadata,
  withSolutionSourceIntakePlanMetadata,
} from "@/lib/accelerator/solutions/source-intake-contracts";

describe("accelerator solution source intake contracts", () => {
  it("builds source intake as questionnaire request blocks and tokenizes the block string", () => {
    const instantiationQuestionGroups = buildPortalBuilderInstantiationQuestionGroups({
      groups: [testQuestionGroup("profile_summary", "Profile Summary", [
        testQuestion("email", "email", "Email", "short_text", "email", true),
        testQuestion("bio", "bio", "Bio", "long_text", "text", true),
        testQuestion("profileUrl", "profile_url", "Profile URL", "url_list", "url", false),
      ])],
      widgetId: "profile_summary" as never,
    });
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceKind: "portal_form",
      objectClass: "member",
      fieldMappings: instantiationQuestionGroups[0]?.fields.map((field) => sourceFieldMapping("profile_summary", field, field.objectField === "email")) ?? [],
    });
    const bioQuestion = instantiationQuestionGroups.flatMap((group) => group.fields)
      .find((field) => field.objectField === "bio");
    if (!bioQuestion) throw new Error("Missing bio question contract");
    const bioCopyKey = questionIdentity("profile_summary", bioQuestion);

    const plan = buildSolutionSourceIntakePlan({
      generatedAt: "2026-05-17T00:00:00.000Z",
      objectClass: "member",
      portalId: "portal-1",
      questionCopyOverrides: {
        [bioCopyKey]: {
          helper: "Shown on the member profile and workspace overview.",
          prompt: "Tell us your founder story.",
        },
      },
      solutionSlug: "member-portal",
      sourceMappings: [mapping],
      tenantId: "tenant-1",
      title: "Member portal",
      widgetContracts: [{
        blockId: "portal_builder.block.profile_summary",
        dataMappingPaths: ["datapack.member.email", "datapack.member.bio", "datapack.member.profileUrl"],
        instanceId: "member_portal.block.profile_summary",
        instantiationQuestionGroups,
        mappingMode: "direct",
        projectionPrimitiveId: "accelerator.query.widget.profile_summary",
        runtimeContractHash: "runtime_profile_summary_v1",
        runtimeFieldPaths: ["member.email", "member.bio", "member.profileUrl"],
        runtimeKind: "descriptive_read_model",
        runtimeSubblockIds: ["profile_summary.bio"],
        runtimeSubblocks: [{ id: "profile_summary.bio", tokenRoot: "member.bio" }],
        sourceBindingKind: "portal_form",
        widgetId: "profile_summary",
      }],
    });

    expect(plan.questionnaire.portalOnly).toBe(true);
    expect(plan.requestBlocks).toHaveLength(1);
    expect(plan.requestBlocks[0]).toMatchObject({
      kind: "request",
      required: true,
      metadata: {
        sourceMapping: expect.objectContaining({
          mappingId: mapping.mappingId,
          requiredBeforeInstantiation: true,
          targetWidgets: [expect.objectContaining({ widgetId: "profile_summary" })],
        }),
      },
    });
    const fieldsByObjectField = new Map(plan.requestBlocks[0]?.fields.map((field) => [
      field.metadata?.sourceMapping?.objectField,
      field,
    ]));
    expect(fieldsByObjectField.get("email")).toMatchObject({
      id: expect.stringContaining("email"),
      required: true,
      type: "text",
      metadata: { questionContract: expect.objectContaining({ copyKey: expect.any(String), version: 1 }) },
    });
    expect(fieldsByObjectField.get("bio")).toMatchObject({
      helpText: "Shown on the member profile and workspace overview.",
      label: "Tell us your founder story.",
      required: true,
      type: "textarea",
      metadata: { questionContract: expect.objectContaining({ copyKey: bioCopyKey, version: 1 }) },
    });
    expect(fieldsByObjectField.get("profileUrl")).toMatchObject({
      id: expect.stringContaining("profileurl"),
      required: false,
      validation: { format: "url", required: false },
    });
    expect(plan.blockString).toContain("kind=request");
    expect(plan.blockString).toContain("kind=request_field");
    expect(plan.blockString).toContain("target=\"member.email\"");
    expect(plan.blockString).toContain("source=\"portal_form.email\"");
    expect(plan.blockString).toContain("widgets=\"profile_summary\"");
    expect(plan.widgetDataRequirements).toHaveLength(1);
    expect(plan.widgetDataRequirements[0]).toMatchObject({
      consumesObjectFields: ["email", "bio", "profileUrl"],
      projectionPrimitiveId: "accelerator.query.widget.profile_summary",
      sourceKind: "portal_form",
      widgetId: "profile_summary",
    });
    expect(plan.instantiationRequirements[0]).toMatchObject({
      primitiveRoute: "accelerator.source.capture",
      sourceEventRequired: true,
      temporalWorkflow: "accelerator.workflow.source_event_ingestion",
      widgetIds: ["profile_summary"],
    });
    expect(plan.requestBlocks[0]?.description).toContain("profile_summary widget contracts");
    expect(plan.contracts[0]).toMatchObject({
      mappingId: mapping.mappingId,
      primitiveRoute: "accelerator.source.capture",
      temporalWorkflow: "accelerator.workflow.source_event_ingestion",
      fieldBindings: expect.arrayContaining([
        expect.objectContaining({
          answerRef: expect.stringContaining("."),
          objectField: "email",
          questionContractHash: expect.not.stringMatching("missing"),
          required: true,
        }),
      ]),
    });

    const readiness = evaluateSolutionSourceIntakePlan({
      objectClass: "member",
      plan,
      sourceMappings: [mapping],
    });
    expect(readiness.ok).toBe(true);
    expect(readiness.summary).toContain("request blocks");

    const metadata = withSolutionSourceIntakePlanMetadata({}, plan);
    expect(readSolutionSourceIntakePlanFromMetadata(metadata)?.blockString).toBe(plan.blockString);
    expect(metadata.questionnaireBlockString).toBe(plan.blockString);
    expect(metadata.questionnaireBlockTokenStream).toMatchObject({
      questionnaireId: plan.questionnaireId,
      blockString: plan.blockString,
    });

    const primitiveInput = buildSourceIntakeSubmissionPrimitiveInput({
      answers: {
        [`${plan.requestBlocks[0]?.id}_email`]: "ada@example.com",
        [`${plan.requestBlocks[0]?.id}_bio`]: "Operator-approved public bio.",
        [`${plan.requestBlocks[0]?.id}_profileurl`]: "https://example.com/ada",
      },
      mappingId: mapping.mappingId,
      plan,
      submissionId: "submission-1",
      submittedAt: "2026-05-17T00:05:00.000Z",
    });
    expect(primitiveInput).toMatchObject({
      primitiveRoute: "accelerator.source.capture",
      temporalWorkflow: "accelerator.workflow.source_event_ingestion",
      normalizedPayload: {
        fields: {
          bio: "Operator-approved public bio.",
          email: "ada@example.com",
          profileUrl: "https://example.com/ada",
        },
        sourceMappingId: mapping.mappingId,
        widgetDataRequirements: [expect.objectContaining({ widgetId: "profile_summary" })],
      },
    });
    expect(() => buildSourceIntakeSubmissionPrimitiveInput({
      answers: {},
      mappingId: mapping.mappingId,
      plan,
      submissionId: "submission-2",
    })).toThrow(/Required source intake answer missing/);

    const editedSections = plan.questionnaire.sections.map((section) => ({
      ...section,
      blocks: section.blocks.map((block) => block.kind === "request"
        ? {
            ...block,
            fields: block.fields.map((field) => field.id.includes("bio")
              ? {
                  ...field,
                  label: "Public biography",
                  required: false,
                  metadata: {
                    ...field.metadata,
                    sourceMapping: {
                      ...field.metadata?.sourceMapping,
                      objectField: "publicBio",
                      sourceField: "public_bio",
                    },
                  },
                }
              : field),
          }
        : block),
    }));
    const [updatedMapping] = mapSourceMappingsFromQuestionnaireSections({
      sections: editedSections,
      sourceMappings: [mapping],
    });
    expect(updatedMapping?.fieldMappings).toEqual(expect.arrayContaining([
      expect.objectContaining({
        objectField: "publicBio",
        questionContractHash: expect.any(String),
        sourceField: "public_bio",
        required: false,
      }),
    ]));
  });

  it("blocks runtime source intake when no explicit question contract is available", () => {
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceKind: "portal_form",
      objectClass: "member",
      fieldMappings: [
        { sourceField: "orphan_field", objectField: "orphanField", required: true, identity: false },
      ],
    });
    const plan = buildSolutionSourceIntakePlan({
      objectClass: "member",
      portalId: "portal-1",
      solutionSlug: "member-portal",
      sourceMappings: [mapping],
      tenantId: "tenant-1",
    });

    expect(plan.requestBlocks[0]?.fields[0]?.metadata?.questionContract).toMatchObject({
      contractHash: null,
      missingReason: "Missing question contract for orphanField",
      version: null,
    });
    const readiness = evaluateSolutionSourceIntakePlan({
      objectClass: "member",
      plan,
      sourceMappings: [mapping],
    });
    expect(readiness.ok).toBe(false);
    expect(readiness.failures.join(" ")).toContain("lack question contract ownership");
  });

  it("blocks source fields that lack canonical question block identity", () => {
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceKind: "portal_form",
      objectClass: "member",
      fieldMappings: [
        { sourceField: "bio", objectField: "bio", required: true, identity: false },
      ],
    });
    const founderQuestions = buildPortalBuilderInstantiationQuestionGroups({
      groups: [testQuestionGroup("founder_summary", "Founder Summary", [
        testQuestion("bio", "bio", "Bio", "long_text", "text", true),
      ])],
      widgetId: "founder_summary" as never,
    });
    const profileQuestions = buildPortalBuilderInstantiationQuestionGroups({
      groups: [testQuestionGroup("profile_summary", "Profile Summary", [
        testQuestion("bio", "bio", "Bio", "long_text", "text", true),
      ])],
      widgetId: "profile_summary" as never,
    });
    const plan = buildSolutionSourceIntakePlan({
      objectClass: "member",
      portalId: "portal-1",
      solutionSlug: "member-portal",
      sourceMappings: [mapping],
      tenantId: "tenant-1",
      widgetContracts: [
        sourceWidgetContract("founder_summary", founderQuestions),
        sourceWidgetContract("profile_summary", profileQuestions),
      ],
    });

    expect(plan.requestBlocks[0]?.fields[0]?.metadata?.questionContract).toMatchObject({
      contractHash: null,
      missingReason: "Missing question contract for bio",
      version: null,
    });
    expect(evaluateSolutionSourceIntakePlan({
      objectClass: "member",
      plan,
      sourceMappings: [mapping],
    }).ok).toBe(false);
  });
});

function sourceWidgetContract(widgetId: string, instantiationQuestionGroups: ReturnType<typeof buildPortalBuilderInstantiationQuestionGroups>) {
  return {
    blockId: `portal_builder.block.${widgetId}`,
    dataMappingPaths: ["datapack.member.bio"],
    instanceId: `member_portal.block.${widgetId}`,
    instantiationQuestionGroups,
    mappingMode: "direct",
    projectionPrimitiveId: `accelerator.query.widget.${widgetId}`,
    runtimeContractHash: `runtime_${widgetId}_v1`,
    runtimeFieldPaths: ["member.bio"],
    runtimeKind: "descriptive_read_model",
    runtimeSubblockIds: [`${widgetId}.bio`],
    runtimeSubblocks: [{ id: `${widgetId}.bio`, tokenRoot: "member.bio" }],
    sourceBindingKind: "portal_form",
    widgetId,
  };
}

function sourceFieldMapping(
  widgetId: string,
  field: ReturnType<typeof buildPortalBuilderInstantiationQuestionGroups>[number]["fields"][number],
  identity: boolean,
) {
  const questionBlockIdentity = questionIdentity(widgetId, field);
  return { identity, objectField: field.objectField, parentInstanceId: `member_portal.block.${widgetId}`, parentWidgetId: widgetId, questionBlockIdentity, questionCopyKey: questionBlockIdentity, questionSurface: "workspace" as const, required: field.required, sourceField: field.sourceField };
}

function questionIdentity(widgetId: string, field: ReturnType<typeof buildPortalBuilderInstantiationQuestionGroups>[number]["fields"][number]) {
  return [widgetId, `member_portal.block.${widgetId}`, `${widgetId}.instantiation.primary`, "workspace", field.contractHash, field.objectField].join("::");
}

function testQuestionGroup(
  widgetId: string,
  title: string,
  fields: Parameters<typeof buildPortalBuilderInstantiationQuestionGroups>[0]["groups"][number]["fields"],
) {
  return { fields, groupId: `${widgetId}.instantiation.primary`, surface: "workspace" as const, title: `${title} essentials` };
}

function testQuestion(
  objectField: string,
  sourceField: string,
  label: string,
  questionType: "long_text" | "short_text" | "url_list",
  format: "email" | "text" | "url",
  required: boolean,
) {
  return {
    copy: { helper: `${label} helper copy`, prompt: label },
    label, objectField, questionType, required, sourceField,
    validation: { format, required },
  };
}
