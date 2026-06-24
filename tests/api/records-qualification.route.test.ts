import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceRoleMock = vi.fn();
const loadQualificationRuntimeMock = vi.fn();
const buildQualificationResponseMock = vi.fn();
const reprojectQualificationRecordMock = vi.fn();
const createOperatorQualificationAssessmentMock = vi.fn();
const approveQualificationProposalMock = vi.fn();
const rejectQualificationProposalMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/lifecycle/qualification/runtime", () => ({
  loadQualificationRuntime: loadQualificationRuntimeMock,
  buildQualificationResponse: buildQualificationResponseMock,
  reprojectQualificationRecord: reprojectQualificationRecordMock,
}));

vi.mock("@/lib/lifecycle/qualification/repository", () => ({
  createOperatorQualificationAssessment: createOperatorQualificationAssessmentMock,
  approveQualificationProposal: approveQualificationProposalMock,
  rejectQualificationProposal: rejectQualificationProposalMock,
}));

describe("records qualification routes", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase: { tag: "scoped-db" },
      },
    });
  });

  it("loads the qualification view for a record", async () => {
    loadQualificationRuntimeMock.mockResolvedValue({
      record: { id: "record-1", stage: "action_needed" },
      definition: { qualificationDomains: [] },
      assessments: [],
    });
    buildQualificationResponseMock.mockReturnValue({
      domains: [],
      stage: "action_needed",
      gateState: "missing:legal_viability",
    });

    const { GET } = await import("@/app/api/records/[id]/qualification/route");
    const response = await GET(new NextRequest("http://localhost/api/records/record-1/qualification"), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(loadQualificationRuntimeMock).toHaveBeenCalledWith({ tag: "scoped-db" }, "record-1");
    expect(buildQualificationResponseMock).toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      stage: "action_needed",
      gateState: "missing:legal_viability",
    });
  });

  it("applies an operator qualification decision then reprojects the record", async () => {
    loadQualificationRuntimeMock
      .mockResolvedValueOnce({
        record: { id: "record-1", tenantId: "tenant-1", stage: "under_review" },
        definition: { qualificationDomains: [{ key: "legal_viability", decisions: [{ key: "ok", blocks: false }] }] },
        assessments: [],
      })
      .mockResolvedValueOnce({
        record: { id: "record-1", tenantId: "tenant-1", stage: "qualified" },
        definition: { qualificationDomains: [{ key: "legal_viability", decisions: [{ key: "ok", blocks: false }] }] },
        assessments: [{ id: "assessment-1", domain: "legal_viability", decision: "ok", status: "applied" }],
      });
    buildQualificationResponseMock.mockReturnValue({
      domains: [
        {
          domain: "legal_viability",
          currentAssessment: { decision: "ok" },
          pendingProposals: [],
          history: [],
        },
      ],
      stage: "qualified",
      gateState: "clear",
    });

    const { PATCH } = await import("@/app/api/records/[id]/qualification/route");
    const response = await PATCH(new NextRequest("http://localhost/api/records/record-1/qualification", {
      method: "PATCH",
      body: JSON.stringify({
        domain: "legal_viability",
        decision: "ok",
        rationale: "HOA permits the use.",
        evidenceRefs: [{ type: "file", id: "file-1", label: "HOA bylaws" }],
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(createOperatorQualificationAssessmentMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      lifecycleRecordId: "record-1",
      domain: "legal_viability",
      decision: "ok",
      decidedBy: "user-1",
    }));
    expect(reprojectQualificationRecordMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      actorId: "user-1",
    });
    await expect(response.json()).resolves.toMatchObject({
      stage: "qualified",
      gateState: "clear",
    });
  });

  it("approves a proposal then reprojects the record", async () => {
    loadQualificationRuntimeMock
      .mockResolvedValueOnce({
        record: { id: "record-1", tenantId: "tenant-1", stage: "action_needed" },
        definition: { qualificationDomains: [] },
        assessments: [],
      })
      .mockResolvedValueOnce({
        record: { id: "record-1", tenantId: "tenant-1", stage: "qualified" },
        definition: { qualificationDomains: [] },
        assessments: [],
      });
    buildQualificationResponseMock.mockReturnValue({
      domains: [],
      stage: "qualified",
      gateState: "clear",
    });

    const { POST } = await import("@/app/api/records/[id]/qualification/proposals/[proposalId]/approve/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/qualification/proposals/proposal-1/approve", {
      method: "POST",
    }), {
      params: Promise.resolve({ id: "record-1", proposalId: "proposal-1" }),
    });

    expect(response.status).toBe(200);
    expect(approveQualificationProposalMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      proposalId: "proposal-1",
      reviewedBy: "user-1",
    });
    expect(reprojectQualificationRecordMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      actorId: "user-1",
    });
  });
});
