import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildPortalSourceMapping } from "@/lib/accelerator/portal-builder/source-mappings";
import { buildPortalBuilderInstantiationQuestionGroups } from "@/lib/accelerator/portal-builder/question-contracts";
import {
  buildMemberInstantiationQuestionGroupContracts,
  buildMemberInstantiationQuestionParentContract,
  flattenMemberInstantiationQuestionGroups,
  validateMemberInstantiationQuestionCascade,
} from "@/lib/accelerator/portal-builder/member-instantiation-question-block-contracts";
import { buildSolutionSourceIntakePlan } from "@/lib/accelerator/solutions/source-intake-contracts";

describe("member instantiation question block contracts", () => {
  it("models parent-child-surface ownership as product data", () => {
    const questionGroups = buildPortalBuilderInstantiationQuestionGroups({
      groups: [
        group("founder.workspace", "Founder workspace", "workspace"),
        group("founder.sidebar", "Founder sidebar", "sidebar"),
      ],
      widgetId: "founder_snapshot" as never,
    });
    const parent = buildMemberInstantiationQuestionParentContract({
      blockId: "portal_builder.block.founder_snapshot",
      dataMappingPaths: ["datapack.member.bio"],
      instanceId: "solution.block.founder_snapshot",
      label: "Founder Snapshot",
      projectionPrimitiveId: "accelerator.query.widget.founder_snapshot",
      renderSurfaces: ["compact", "sidebar", "workspace"],
      runtimeContractHash: "runtime_founder_snapshot_v1",
      runtimeFieldPaths: ["member.bio"],
      runtimeKind: "descriptive_read_model",
      runtimeSubblockIds: ["founder_snapshot.bio"],
      runtimeSubblocks: [{ id: "founder_snapshot.bio", tokenRoot: "member.bio" }],
      sourceBindingKind: "portal_form",
      sourceLabel: "Portal form",
      widgetId: "founder_snapshot",
    });
    const contracts = buildMemberInstantiationQuestionGroupContracts({ groups: questionGroups, parent });
    const children = flattenMemberInstantiationQuestionGroups(contracts);

    expect(validateMemberInstantiationQuestionCascade(contracts)).toEqual({ failures: [], ok: true });
    expect(children.map((child) => child.child.identity)).toHaveLength(new Set(children.map((child) => child.child.identity)).size);
    expect(children[0]?.child.surfaceContracts).toEqual([
      expect.objectContaining({ childWrites: false, parentAvailable: true, surface: "compact" }),
      expect.objectContaining({ childWrites: false, parentAvailable: true, surface: "sidebar" }),
      expect.objectContaining({ childWrites: true, parentAvailable: true, surface: "workspace" }),
    ]);
    expect(children[1]?.child.surfaceContracts).toEqual([
      expect.objectContaining({ childWrites: false, parentAvailable: true, surface: "compact" }),
      expect.objectContaining({ childWrites: true, parentAvailable: true, surface: "sidebar" }),
      expect.objectContaining({ childWrites: false, parentAvailable: true, surface: "workspace" }),
    ]);
  });

  it("blocks a child group that targets a surface absent from its parent widget", () => {
    const [questionGroup] = buildPortalBuilderInstantiationQuestionGroups({
      groups: [group("founder.sidebar", "Founder sidebar", "sidebar")],
      widgetId: "founder_snapshot" as never,
    });
    const parent = buildMemberInstantiationQuestionParentContract({
      blockId: "portal_builder.block.founder_snapshot",
      dataMappingPaths: ["datapack.member.bio"],
      instanceId: "solution.block.founder_snapshot",
      label: "Founder Snapshot",
      projectionPrimitiveId: "accelerator.query.widget.founder_snapshot",
      renderSurfaces: ["workspace"],
      runtimeContractHash: "runtime_founder_snapshot_v1",
      runtimeFieldPaths: ["member.bio"],
      runtimeKind: "descriptive_read_model",
      runtimeSubblockIds: ["founder_snapshot.bio"],
      runtimeSubblocks: [{ id: "founder_snapshot.bio", tokenRoot: "member.bio" }],
      sourceBindingKind: "portal_form",
      sourceLabel: "Portal form",
      widgetId: "founder_snapshot",
    });
    const result = validateMemberInstantiationQuestionCascade(
      buildMemberInstantiationQuestionGroupContracts({ groups: [questionGroup], parent }),
    );

    expect(result.ok).toBe(false);
    expect(result.failures.join(" ")).toContain("sidebar is not available on parent widget");
  });

  it("rejects parent ownership that only shares a terminal field leaf", () => {
    const [questionGroup] = buildPortalBuilderInstantiationQuestionGroups({
      groups: [group("founder.workspace", "Founder workspace", "workspace")],
      widgetId: "founder_snapshot" as never,
    });
    if (!questionGroup) throw new Error("Missing question group");
    const parent = buildMemberInstantiationQuestionParentContract({
      blockId: "portal_builder.block.venture_summary",
      dataMappingPaths: ["datapack.startup.name"],
      instanceId: "solution.block.venture_summary",
      label: "Venture Summary",
      projectionPrimitiveId: "accelerator.query.widget.venture_summary",
      renderSurfaces: ["workspace"],
      runtimeContractHash: "runtime_venture_summary_v1",
      runtimeFieldPaths: ["startup.name"],
      runtimeKind: "descriptive_read_model",
      runtimeSubblockIds: ["venture_summary.name"],
      runtimeSubblocks: [{ id: "venture_summary.name", tokenRoot: "startup.name" }],
      sourceBindingKind: "portal_form",
      sourceLabel: "Portal form",
      widgetId: "venture_summary",
    });
    const result = validateMemberInstantiationQuestionCascade(buildMemberInstantiationQuestionGroupContracts({
      groups: [questionGroup],
      parent,
    }));
    expect(result.failures.join(" ")).toContain("not owned by parent runtime/data paths");
  });

  it("passes the canonical question block contract into source intake and runtime metadata", () => {
    const instantiationQuestionGroups = buildPortalBuilderInstantiationQuestionGroups({
      groups: [group("founder.workspace", "Founder workspace", "workspace")],
      widgetId: "founder_snapshot" as never,
    });
    const [fieldContract] = instantiationQuestionGroups[0]?.fields ?? [];
    if (!fieldContract) throw new Error("Missing field contract");
    const childIdentity = ["founder_snapshot", "solution.block.founder_snapshot", "founder.workspace", "workspace", fieldContract.contractHash, "bio"].join("::");
    const mapping = buildPortalSourceMapping({
      tenantId: "tenant-1",
      portalId: "portal-1",
      sourceKind: "portal_form",
      objectClass: "member",
      fieldMappings: [{ sourceField: "bio", objectField: "bio", required: true, identity: false, parentWidgetId: "founder_snapshot", parentInstanceId: "solution.block.founder_snapshot", questionBlockIdentity: childIdentity, questionCopyKey: childIdentity, questionSurface: "workspace" }],
    });
    const plan = buildSolutionSourceIntakePlan({
      objectClass: "member",
      portalId: "portal-1",
      solutionSlug: "member-portal",
      sourceMappings: [mapping],
      tenantId: "tenant-1",
      widgetContracts: [{
        blockId: "portal_builder.block.founder_snapshot",
        dataMappingPaths: ["datapack.member.bio"],
        instanceId: "solution.block.founder_snapshot",
        instantiationQuestionGroups,
        label: "Founder Snapshot",
        mappingMode: "direct",
        projectionPrimitiveId: "accelerator.query.widget.founder_snapshot",
        renderSurfaces: ["compact", "sidebar", "workspace"],
        runtimeContractHash: "runtime_founder_snapshot_v1",
        runtimeFieldPaths: ["member.bio"],
        runtimeKind: "descriptive_read_model",
        runtimeSubblockIds: ["founder_snapshot.bio"],
        runtimeSubblocks: [{ id: "founder_snapshot.bio", tokenRoot: "member.bio" }],
        sourceBindingKind: "portal_form",
        widgetId: "founder_snapshot",
      }],
    });
    const field = plan.requestBlocks[0]?.fields[0];
    const requirement = plan.widgetDataRequirements[0];
    const binding = plan.contracts[0]?.fieldBindings[0];

    expect(requirement?.questionBlockContracts[0]?.child.identity).toContain("founder_snapshot::");
    expect(field?.metadata?.sourceMapping?.targetWidgets[0]).toMatchObject({
      questionBlockIdentities: [requirement?.questionBlockContracts[0]?.child.identity],
      renderSurfaces: ["compact", "sidebar", "workspace"],
    });
    expect(field?.metadata?.questionContract).toMatchObject({
      childIdentity: requirement?.questionBlockContracts[0]?.child.identity,
      copyHash: expect.any(String),
      copyMode: "contract_copy",
      parentWidgetId: "founder_snapshot",
      questionType: "long_text",
      surface: "workspace",
      version: 1,
    });
    expect(binding).toMatchObject({
      questionBlockIdentity: requirement?.questionBlockContracts[0]?.child.identity,
      questionSurface: "workspace",
    });
  });

  it("keeps UI primitives and runtime rendering wired to the contract layer", () => {
    const canvas = readFileSync("src/components/dashboard/accelerator/solutions-builder/questionnaire/SolutionDesignQuestionnaireCanvas.tsx", "utf8");
    const primitive = readFileSync("src/components/dashboard/accelerator/ui/AcceleratorWorkspaceQuestionBlockContract.ts", "utf8");
    const runtime = readFileSync("src/components/accelerator/generated-portal/GeneratedPortalMemberIntakeForm.tsx", "utf8");
    const runtimeControl = readFileSync("src/components/accelerator/generated-portal/GeneratedPortalMemberIntakeFieldControl.tsx", "utf8");

    expect(canvas).not.toContain("useState");
    expect(canvas).toContain("useSolutionDesignQuestionnaireController");
    expect(primitive).toContain("member-instantiation-question-block-contracts");
    expect(runtime).toContain("GeneratedPortalMemberIntakeFieldControl");
    expect(runtimeControl).toContain("readQuestionnaireQuestionContractMetadata");
    expect(runtimeControl).toContain("data-question-contract-type");
    expect(runtimeControl).toContain("type=\"file\"");
    expect(runtimeControl).toContain("multiple");
  });
});

function group(groupId: string, title: string, surface: "compact" | "sidebar" | "workspace") {
  return {
    fields: [{
      copy: { helper: "Member answer feeds portal surfaces.", prompt: "Bio" },
      label: "Bio",
      objectField: "bio",
      questionType: "long_text" as const,
      required: true,
      sourceField: "bio",
      validation: { format: "text" as const, required: true },
    }],
    groupId,
    surface,
    title,
  };
}
