import { describe, expect, it } from "vitest";
import {
  buildQualificationGateState,
  buildQualificationSnapshot,
  projectLifecycleRecord,
} from "@/lib/lifecycle/projector/project-lifecycle-record";
import { renderPortalInstanceSnapshot } from "@/lib/lifecycle/render/render-portal-instance-snapshot";
import type { QualificationAssessment } from "@/lib/lifecycle/qualification/types";

const definition = {
  qualificationDomains: [
    {
      key: "legal_viability",
      label: "Legal viability",
      decisions: [
        { key: "ok", label: "Proceed", blocks: false },
        {
          key: "needs_compliance_docs",
          label: "Needs compliance docs",
          blocks: true,
          actionLabel: "Request compliance docs",
          customerLabel: "Upload compliance documents",
          requestedEvidenceTypes: ["hoa_document"],
          requestedActionType: "upload",
        },
        {
          key: "stop",
          label: "Stop",
          blocks: true,
          terminal: true,
          actionLabel: "Decline due to blocker",
          customerLabel: "We found a blocker",
          requestedActionType: "review",
        },
      ],
    },
    {
      key: "readiness_status",
      label: "Readiness",
      decisions: [
        { key: "setup_heavy", label: "Setup heavy", blocks: false },
        { key: "ready_with_inputs", label: "Ready with inputs", blocks: true, requestedActionType: "message" },
      ],
    },
  ],
  qualificationGate: {
    stageOnAllNonBlocking: "qualified",
    stageOnAnyBlocking: "action_needed",
    stageOnAnyTerminal: "submitted",
  },
  domainPriority: ["legal_viability", "readiness_status"],
};

const baseRecord = {
  id: "eng-1",
  tenantId: "tenant-1",
  recordType: "owner_property" as const,
  subjectId: null,
  ownerContactId: null,
  sourceIntakePacketId: null,
  stage: "under_review",
  qualificationStatus: "in_review",
  readinessStatus: "ready_with_inputs",
  priorityScore: 20,
  blockedReason: null,
  blockers: [],
  nextAction: {
    type: "wait",
    label: "Review in progress",
    description: "Waiting on operator review.",
  },
  assignedOperatorId: null,
  documents: [],
  bookingState: null,
  signatureState: null,
  createdAt: "2026-04-25T00:00:00.000Z",
  updatedAt: "2026-04-25T00:00:00.000Z",
};

function assessment(overrides: Partial<QualificationAssessment>): QualificationAssessment {
  return {
    id: "assessment-1",
    tenantId: "tenant-1",
    lifecycleRecordId: "eng-1",
    domain: "legal_viability",
    decision: "ok",
    rationale: null,
    evidenceRefs: [],
    source: "operator",
    sourceMetadata: {},
    status: "applied",
    decidedBy: "user-1",
    decidedAt: "2026-04-25T00:00:00.000Z",
    reviewedBy: null,
    reviewedAt: null,
    overrideOf: null,
    supersededAt: null,
    createdAt: "2026-04-25T00:00:00.000Z",
    ...overrides,
  };
}

describe("lifecycle qualification projector", () => {
  it("falls back to the base record when no assessments are applied", () => {
    const projected = projectLifecycleRecord({
      baseRecord,
      definition,
      assessments: [],
    });

    expect(projected).toEqual(baseRecord);
  });

  it("projects blocking assessments into stage, blockers, readiness, and next action", () => {
    const projected = projectLifecycleRecord({
      baseRecord,
      definition,
      assessments: [
        assessment({
          domain: "legal_viability",
          decision: "needs_compliance_docs",
          rationale: "Need HOA bylaws.",
        }),
        assessment({
          id: "assessment-2",
          domain: "readiness_status",
          decision: "ready_with_inputs",
          rationale: "Need final launch inputs.",
        }),
      ],
    });

    expect(projected).toMatchObject({
      stage: "action_needed",
      qualificationStatus: "in_review",
      readinessStatus: "ready_with_inputs",
      blockedReason: "Upload compliance documents",
      nextAction: {
        type: "upload",
        label: "Upload compliance documents",
      },
      blockers: expect.arrayContaining([
        expect.objectContaining({
          kind: "missing_document",
          label: "Upload compliance documents",
        }),
      ]),
    });
  });

  it("renders customer-facing qualification data into the saved snapshot", () => {
    const projected = projectLifecycleRecord({
      baseRecord,
      definition,
      assessments: [
        assessment({
          domain: "legal_viability",
          decision: "needs_compliance_docs",
          rationale: "Need HOA bylaws.",
        }),
      ],
    });

    const snapshot = renderPortalInstanceSnapshot({
      baseSnapshot: {
        hospitalityLifecycle: {
          currentRenderBucket: "discovery",
        },
      },
      record: projected,
      definition,
      assessments: [
        assessment({
          domain: "legal_viability",
          decision: "needs_compliance_docs",
          rationale: "Need HOA bylaws.",
        }),
      ],
    });

    expect(snapshot.hospitalityLifecycle).toMatchObject({
      currentRenderBucket: "discovery",
      record: expect.objectContaining({
        stage: "action_needed",
      }),
    });
    expect(snapshot.qualifications).toMatchObject({
      domains: expect.arrayContaining([
        expect.objectContaining({
          domain: "legal_viability",
          decision: "needs_compliance_docs",
          decisionLabel: "Upload compliance documents",
          blocking: true,
        }),
      ]),
    });
    expect(buildQualificationGateState({
      definition,
      assessments: [
        assessment({
          domain: "legal_viability",
          decision: "needs_compliance_docs",
        }),
      ],
    })).toBe("blocked:legal_viability");
    expect(buildQualificationSnapshot({
      definition,
      assessments: [
        assessment({
          domain: "legal_viability",
          decision: "needs_compliance_docs",
        }),
      ],
      viewerRole: "customer",
    })).toMatchObject({
      domains: expect.arrayContaining([
        expect.objectContaining({
          domain: "legal_viability",
          decisionLabel: "Upload compliance documents",
        }),
      ]),
    });
  });
});
