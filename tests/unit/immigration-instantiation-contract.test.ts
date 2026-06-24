import { describe, expect, it } from "vitest";
import {
  buildImmigrationCaseInstantiationPreview,
  resolveImmigrationCaseInstantiationContract,
} from "@/lib/immigration/workspace/instantiation-contract";
import type { ImmigrationCaseBlueprint } from "@/lib/immigration/workspace/types";

const EXPRESS_ENTRY_BLUEPRINT: ImmigrationCaseBlueprint = {
  id: "blueprint-1",
  slug: "express-entry-pr",
  title: "Express Entry PR",
  summary: "Assessment-to-filing blueprint for Express Entry permanent residence cases.",
  version: 1,
  tenantId: null,
  defaults: {
    matterType: "Permanent residence case",
    pathway: "Express Entry",
    stream: "Federal Skilled Worker",
    jurisdiction: "Canada",
    currentStageKey: "eligibility_assessment",
    riskStatus: "watching",
    verificationStatus: "in_review",
  },
  requestPackCount: 3,
  widgetCount: 2,
  starterPacks: [
    {
      slug: "assessment-intake-questionnaire",
      title: "Complete your intake questionnaire",
      stageKey: "eligibility_assessment",
      surfaceType: "form",
      blocking: true,
    },
  ],
  widgetPreview: [
    {
      widgetType: "document_list",
      widgetKey: "documents",
      drillSurface: "page",
    },
  ],
  stageOverlays: [
    {
      stageKey: "closed",
      enabled: true,
    },
  ],
  requestPacks: [
    {
      id: "pack-1",
      slug: "assessment-intake-questionnaire",
      groupKey: "assessment-intake",
      groupTitle: "Assessment and intake",
      groupDescription: "Collect opening facts.",
      stageKey: "eligibility_assessment",
      title: "Complete your intake questionnaire",
      description: "Share your current status.",
      surfaceType: "form",
      kind: "questionnaire",
      priority: "high",
      blocking: true,
      dueOffsetDays: 3,
      personScope: "principal_applicant",
      enabledByDefault: true,
      materializeOnInstantiation: true,
      rationale: "Declared facts must exist before case progression.",
      canonicalPaths: ["client.full_name"],
    },
    {
      id: "pack-2",
      slug: "assessment-principal-passport",
      groupKey: "assessment-intake",
      groupTitle: "Assessment and intake",
      groupDescription: "Collect opening facts.",
      stageKey: "eligibility_assessment",
      title: "Upload passport bio page",
      description: "Identity evidence.",
      surfaceType: "documents",
      kind: "document_upload",
      priority: "high",
      blocking: true,
      dueOffsetDays: 5,
      personScope: "principal_applicant",
      enabledByDefault: true,
      materializeOnInstantiation: true,
      rationale: "Identity evidence anchors the case graph.",
      documentClass: "passport",
    },
    {
      id: "pack-3",
      slug: "assessment-booking-call",
      groupKey: "assessment-support",
      groupTitle: "Consultant support",
      groupDescription: "Booking support.",
      stageKey: "eligibility_assessment",
      title: "Book a consultant review call",
      description: "Reserve a review call.",
      surfaceType: "info",
      kind: "booking",
      priority: "normal",
      blocking: false,
      dueOffsetDays: 6,
      personScope: "principal_applicant",
      enabledByDefault: true,
      materializeOnInstantiation: true,
      rationale: "A live review call is part of the supported intake experience.",
    },
  ],
  widgetProfiles: [
    {
      widgetType: "document_list",
      widgetKey: "documents",
      stageKey: "eligibility_assessment",
      placement: "canvas",
      visibilityScope: "portal",
      status: "active",
      priority: 5,
      drillSurface: "page",
      summary: "Required and uploaded evidence.",
    },
    {
      widgetType: "appointment_scheduler",
      widgetKey: "book_a_call",
      stageKey: "eligibility_assessment",
      placement: "canvas",
      visibilityScope: "portal",
      status: "active",
      priority: 7,
      drillSurface: "page",
      summary: "Booking flow for calls and appointments.",
    },
  ],
  aiProfile: {
    profileKey: "immigration_workspace_default",
    assistantScope: "case_graph + smart_intake + grounded_documents",
    escalationMessage: "Consultant review is still required for eligibility and legal signoff.",
    bookingEscalationPreferred: true,
  },
};

describe("immigration instantiation contract", () => {
  it("resolves a deterministic contract from a blueprint and operator facts", () => {
    const contract = resolveImmigrationCaseInstantiationContract({
      blueprint: EXPRESS_ENTRY_BLUEPRINT,
      input: {
        blueprintId: "blueprint-1",
        clientName: "Priya Singh",
        portalName: "Priya Singh Immigration Workspace",
        claimEmail: "priya@example.com",
        principalApplicant: {
          displayName: "Priya Singh",
          email: "priya@example.com",
        },
        familyMembers: [
          {
            roleKey: "spouse",
            displayName: "Arjun Singh",
            accompanying: true,
          },
        ],
        contractOverrides: {
          currentStageKey: "eligibility_assessment",
          pathway: "Express Entry",
        },
        starterPackAdjustments: [
          {
            packSlug: "assessment-booking-call",
            enabled: false,
          },
        ],
      },
    });

    expect(contract.blueprintSlug).toBe("express-entry-pr");
    expect(contract.participantScope.people).toHaveLength(2);
    expect(contract.caseKernel.currentStageKey).toBe("eligibility_assessment");
    expect(contract.obligationPolicy.requestCount).toBe(2);
    expect(contract.obligationPolicy.requestGroups[0]?.packs.map((pack) => pack.slug)).toEqual([
      "assessment-intake-questionnaire",
      "assessment-principal-passport",
    ]);
    expect(contract.experiencePolicy.bookingEnabled).toBe(false);
  });

  it("builds a preview that separates declared facts from obligations and widgets", () => {
    const preview = buildImmigrationCaseInstantiationPreview(resolveImmigrationCaseInstantiationContract({
      blueprint: EXPRESS_ENTRY_BLUEPRINT,
      input: {
        blueprintId: "blueprint-1",
        clientName: "Priya Singh",
        portalName: "Priya Singh Immigration Workspace",
        principalApplicant: {
          displayName: "Priya Singh",
        },
      },
    }));

    expect(preview.summary.declaredFacts.find((fact) => fact.label === "Blueprint")?.value).toBe("Express Entry PR");
    expect(preview.summary.obligationGroups[0]?.title).toBe("Assessment and intake");
    expect(preview.summary.widgets[0]?.label).toContain("documents");
  });
});
