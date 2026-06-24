import { describe, expect, it } from "vitest";
import { buildHospitalityPortalState } from "@/lib/hospitality/automation-room";
import {
  projectHospitalityLifecycleRecord,
} from "@/lib/hospitality/projector/lifecycle-projector";
import {
  getHospitalityTemplate,
  type HospitalityTemplateDraft,
} from "@/lib/hospitality/templates";
import { renderPortalInstanceSnapshot } from "@/lib/lifecycle/render/render-portal-instance-snapshot";

function buildLoadedOwnerTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("owner");
  if (!template) {
    throw new Error("Owner template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    ...(template.schemaVersion !== undefined ? { schemaVersion: template.schemaVersion } : {}),
    ...(template.shell ? { shell: template.shell } : {}),
    ...(template.blocksByStage ? { blocksByStage: template.blocksByStage } : {}),
    ...(template.lifecycle ? { lifecycle: template.lifecycle } : {}),
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "hospitality-owner-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 3,
    draft,
  };
}

function buildLoadedImmigrationTemplate(overrides?: Partial<HospitalityTemplateDraft>) {
  const template = getHospitalityTemplate("immigration");
  if (!template) {
    throw new Error("Immigration template not found");
  }

  const draft: HospitalityTemplateDraft = {
    stages: template.stages,
    intakeFields: template.intakeFields,
    documents: template.documents,
    enrichmentSources: template.enrichmentSources,
    portfolioPreview: template.portfolioPreview,
    listenerConfig: template.listenerConfig,
    automationConfig: template.automationConfig,
    ...(template.schemaVersion !== undefined ? { schemaVersion: template.schemaVersion } : {}),
    ...(template.shell ? { shell: template.shell } : {}),
    ...(template.blocksByStage ? { blocksByStage: template.blocksByStage } : {}),
    ...(template.lifecycle ? { lifecycle: template.lifecycle } : {}),
    ...(overrides ?? {}),
  };

  return {
    slug: template.slug,
    ref: "global-bridge-immigration-v1",
    name: template.name,
    section: template.section,
    summary: template.summary,
    fleetId: null,
    version: 1,
    draft,
  };
}

function readCurrentStageActions(state: ReturnType<typeof buildHospitalityPortalState>, stageId: "discovery" | "recommendation") {
  const stageConfig = state.revenueRoom.stageConfigs[stageId] as {
    widgets?: Array<Record<string, unknown>>;
    primaryAction?: string;
  };
  const actionRegistry = (stageConfig.widgets ?? []).find((widget) => widget.kind === "action_registry") as
    | { actionItems?: Array<Record<string, unknown>> }
    | undefined;

  return {
    primaryAction: stageConfig.primaryAction ?? null,
    actionItems: actionRegistry?.actionItems ?? [],
  };
}

function projectPublishedPortalState(args: {
  engagementId: string;
  tenantId: string;
  portalState: ReturnType<typeof buildHospitalityPortalState>;
  rooms?: Array<{
    id: string;
    key: string;
    visibility: "consultant_only" | "client_view" | "client_edit" | string;
    blocks: Array<{
      id: string;
      blockType: string;
      content?: string | null;
      caption?: string | null;
      metadata?: Record<string, unknown> | null;
      createdAt?: string;
    }>;
  }>;
  now?: string;
}) {
  const record = projectHospitalityLifecycleRecord(args);
  if (!record) {
    throw new Error("Expected hospitality lifecycle projection to produce a record");
  }

  return renderPortalInstanceSnapshot({
    baseSnapshot: args.portalState,
    record,
  });
}

describe("hospitality lifecycle projector", () => {
  it("keeps owner discovery in inquiry until client inputs arrive", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "discovery",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    });

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:00:00.000Z",
    });

    expect(record).toMatchObject({
      stage: "inquiry",
      qualificationStatus: "in_review",
      nextAction: {
        type: "upload",
        label: "Upload supporting files",
      },
      blockers: [
        expect.objectContaining({
          kind: "missing_document",
        }),
      ],
    });
  });

  it("keeps owner discovery in inquiry once required submissions exist", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "discovery",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    });
    const actions = readCurrentStageActions(state, "discovery").actionItems;
    const uploadAction = actions.find((action) => action.mode === "upload_file");
    const textAction = actions.find((action) => action.mode === "submit_text");
    if (!uploadAction || !textAction) {
      throw new Error("Expected owner discovery actions");
    }

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [
        {
          id: "room-deliverables",
          key: "deliverables",
          visibility: "client_edit",
          blocks: [
            {
              id: "block-file-1",
              blockType: "file",
              metadata: {
                actionId: uploadAction.id,
                fileName: "owner-statement.pdf",
              },
              createdAt: "2026-04-24T12:10:00.000Z",
            },
          ],
        },
        {
          id: "room-scope",
          key: "scope",
          visibility: "client_edit",
          blocks: [
            {
              id: "block-text-1",
              blockType: "text",
              content: "Added the missing operating details.",
              metadata: {
                actionId: textAction.id,
              },
              createdAt: "2026-04-24T12:11:00.000Z",
            },
          ],
        },
      ],
      now: "2026-04-24T12:12:00.000Z",
    });

    expect(record).toMatchObject({
      stage: "inquiry",
      blockedReason: null,
      nextAction: {
        type: "wait",
        label: "Review in progress",
      },
    });
    expect(record?.documents).toEqual(expect.arrayContaining([
      expect.objectContaining({
        kind: uploadAction.id,
        status: "uploaded",
      }),
    ]));
  });

  it("merges a canonical lifecycle record into portal state while preserving stage metadata", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "proposal",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
        target_yield: "$5,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    }) as ReturnType<typeof buildHospitalityPortalState> & {
      documentGeneration?: {
        lastRunId?: string;
        lastCompletedRunId?: string;
        lastCompletedAt?: string;
        lastOutputKind?: string;
        lastProviderKind?: string;
      };
    };
    state.documentGeneration = {
      lastRunId: "run-proposal-1",
      lastCompletedRunId: "run-proposal-1",
      lastCompletedAt: "2026-04-24T12:00:00.000Z",
      lastOutputKind: "proposal",
      lastProviderKind: "openai",
    };
    const nextState = projectPublishedPortalState({
      engagementId: "eng-1",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:00:00.000Z",
    }) as {
      hospitalityLifecycle?: {
        currentPublicStageId?: string;
        currentRenderBucket?: string;
        record?: {
          stage?: string;
          nextAction?: { label?: string; type?: string };
        };
      };
    };

    expect(nextState.hospitalityLifecycle).toMatchObject({
      currentPublicStageId: "revenue_fit",
      currentRenderBucket: "recommendation",
      record: {
        stage: "revenue_fit",
        nextAction: {
          type: "book",
        },
      },
    });
    expect(nextState.hospitalityLifecycle?.record?.nextAction?.label).toEqual(expect.any(String));
  });

  it("preserves the stamped public stage and render bucket instead of re-deriving them from record heuristics", () => {
    const snapshot = renderPortalInstanceSnapshot({
      baseSnapshot: {
        hospitalityLifecycle: {
          currentPublicStageId: "management_agreement",
          currentRenderBucket: "decision",
          definition: {
            key: "owner",
            label: "Owner lifecycle",
            publicStages: [
              {
                id: "revenue_fit",
                label: "Revenue fit",
                renderBucket: "recommendation",
              },
            ],
          },
        },
      },
      record: {
        stage: "proposal_ready",
        qualificationStatus: "qualified",
        readinessStatus: "ready_with_inputs",
        priorityScore: 80,
        blockedReason: null,
        blockers: [],
        nextAction: null,
      },
    });

    expect(snapshot.hospitalityLifecycle).toMatchObject({
      currentPublicStageId: "management_agreement",
      currentRenderBucket: "decision",
      record: expect.objectContaining({
        stage: "proposal_ready",
      }),
    });
  });

  it("keeps owner recommendation at revenue fit until a real proposal artifact exists", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "proposal",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
        target_yield: "$5,500/mo",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    });

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-proposal-1",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:00:00.000Z",
    });

    expect(record).toMatchObject({
      stage: "revenue_fit",
      readinessStatus: "not_ready",
      signatureState: "not_sent",
    });
  });

  it("keeps the owner agreement stage at management agreement until a real agreement artifact exists", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "negotiation",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    }) as ReturnType<typeof buildHospitalityPortalState> & {
      documentGeneration?: {
        lastRunId?: string;
        lastCompletedRunId?: string;
        lastCompletedAt?: string;
        lastOutputKind?: string;
        lastProviderKind?: string;
      };
    };

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-agreement-1",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:00:00.000Z",
    });

    expect(record).toMatchObject({
      stage: "management_agreement",
      readinessStatus: "not_ready",
      signatureState: "not_sent",
    });
  });

  it("keeps the owner agreement stage at management agreement once a contract artifact exists but before signature", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "negotiation",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    }) as ReturnType<typeof buildHospitalityPortalState> & {
      documentGeneration?: {
        lastRunId?: string;
        lastCompletedRunId?: string;
        lastCompletedAt?: string;
        lastOutputKind?: string;
        lastProviderKind?: string;
      };
    };
    state.documentGeneration = {
      lastRunId: "run-contract-1",
      lastCompletedRunId: "run-contract-1",
      lastCompletedAt: "2026-04-24T12:00:00.000Z",
      lastOutputKind: "contract",
      lastProviderKind: "docusign",
    };

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-agreement-2",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:05:00.000Z",
    });

    expect(record).toMatchObject({
      stage: "management_agreement",
      readinessStatus: "ready_with_inputs",
      signatureState: "sent",
    });
  });

  it("moves the owner agreement stage into unit onboarding once the agreement is signed", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedOwnerTemplate(),
      roomName: "Harborview owner room",
      currentPhase: "negotiation",
      ownerName: "Santiago Serrano",
      seedData: {
        owner_name: "Ava Grant",
        property_address: "21 King St W, Toronto",
      },
      publishedBy: {
        id: "user-1",
        email: "ops@example.com",
        name: "Santiago Serrano",
      },
    });
    const decisionStageConfig = state.revenueRoom.stageConfigs.decision as {
      widgets?: Array<Record<string, unknown>>;
    };
    decisionStageConfig.widgets = [
      ...(decisionStageConfig.widgets ?? []),
      {
        id: "owner-agreement-signal",
        kind: "agreement_preview",
        title: "Management agreement",
        statusLabel: "Signed",
        primaryButton: "Open agreement",
        dataFields: [
          {
            label: "Status",
            value: "Signed",
          },
        ],
      },
    ];

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-agreement-3",
      tenantId: "tenant-1",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:10:00.000Z",
    });

    expect(record).toMatchObject({
      stage: "unit_onboarding",
      readinessStatus: "launch_ready",
      signatureState: "signed",
    });
  });

  it("projects the immigration documents stage into an action-needed case record", () => {
    const state = buildHospitalityPortalState({
      template: buildLoadedImmigrationTemplate(),
      roomName: "Amelia Wong immigration case",
      currentPhase: "proposal",
      ownerName: "Global Bridge case team",
      seedData: {
        client_name: "Amelia Wong",
        client_email: "amelia@example.com",
        matter_type: "Study permit",
        target_pathway: "Study permit extension",
        missing_inputs: "Updated enrollment letter",
      },
      publishedBy: {
        id: "user-1",
        email: "consultant@global-bridge.example",
        name: "Global Bridge case team",
      },
    });

    const record = projectHospitalityLifecycleRecord({
      engagementId: "eng-immigration-1",
      tenantId: "tenant-global-bridge",
      portalState: state,
      rooms: [],
      now: "2026-04-24T12:00:00.000Z",
    });

    expect(record).toMatchObject({
      recordType: "immigration_case",
      stage: "action_needed",
      qualificationStatus: "qualified",
      readinessStatus: "not_ready",
      nextAction: {
        type: "upload",
        label: "Upload documents",
      },
      blockers: [
        expect.objectContaining({
          kind: "missing_document",
        }),
      ],
    });
  });
});
