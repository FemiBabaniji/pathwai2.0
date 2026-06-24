import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../helpers/supabase";

const requireWorkspaceRoleMock = vi.fn();
const loadQualificationRuntimeMock = vi.fn();
const loadFleetOverridesMock = vi.fn();
const generateJsonCompletionMock = vi.fn();
const insertQualificationProposalMock = vi.fn();
const getWorkspaceAdminClientMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
}));

vi.mock("@/lib/lifecycle/qualification/runtime", () => ({
  loadQualificationRuntime: loadQualificationRuntimeMock,
}));

vi.mock("@/lib/hospitality/fleet-storage/reader", () => ({
  loadFleetOverrides: loadFleetOverridesMock,
}));

vi.mock("@/lib/ai/client", () => ({
  generateJsonCompletion: generateJsonCompletionMock,
}));

vi.mock("@/lib/lifecycle/qualification/repository", () => ({
  insertQualificationProposal: insertQualificationProposalMock,
}));

vi.mock("@/lib/workspace-membership", () => ({
  getWorkspaceAdminClient: getWorkspaceAdminClientMock,
}));

describe("records qualification assist route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    getWorkspaceAdminClientMock.mockResolvedValue(null);
  });

  it("creates an AI-backed qualification proposal from the live packet", async () => {
    const supabase = createSupabaseMock((state) => {
      if (state.table === "engagement_rooms" && state.action === "select") {
        return {
          data: [
            { id: "room-1", key: "documents", label: "Documents" },
          ],
        };
      }

      if (state.table === "engagement_blocks" && state.action === "select") {
        return {
          data: [
            {
              id: "block-1",
              room_id: "room-1",
              block_type: "file",
              storage_path: "engagements/eng-1/documents/packet.pdf",
              caption: "HOA bylaws",
              metadata: {
                fileName: "hoa-bylaws.pdf",
                fileSize: 1024,
                mimeType: "application/pdf",
              },
              created_at: "2026-04-27T10:00:00.000Z",
            },
          ],
        };
      }

      return { data: null };
    });

    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase,
      },
    });
    loadQualificationRuntimeMock.mockResolvedValue({
      record: {
        id: "record-1",
        tenantId: "tenant-1",
        engagementId: "eng-1",
      },
      definition: {
        qualificationDomains: [
          {
            key: "legal_viability",
            label: "Legal viability",
            summary: "Confirm the owner can operate the property.",
            decisions: [
              { key: "ok", label: "Qualified", blocks: false },
              { key: "needs_docs", label: "Need documents", blocks: true, requestedEvidenceTypes: ["hoa_document"] },
            ],
          },
        ],
      },
      assessments: [],
      engagement: {
        id: "eng-1",
        tenantId: "tenant-1",
        fleetId: "fleet-1",
        portalState: {
          hospitalityDataPack: {
            currentStage: "under_review",
            evidence: [
              {
                id: "packet-evidence-1",
                label: "Owner submitted HOA package",
                summary: "Bylaws are attached in the latest packet.",
              },
            ],
          },
          hospitalityLifecycle: {
            record: {
              stage: "under_review",
            },
          },
        },
      },
    });
    loadFleetOverridesMock.mockResolvedValue(new Map([
      ["field.fleet.qualification_ai", {
        enabled: true,
        maxEvidenceItems: 4,
        instructions: "Prefer documentary evidence over assumptions.",
      }],
    ]));
    generateJsonCompletionMock.mockResolvedValue({
      provider: "openai",
      model: "gpt-4o",
      value: {
        decision: "needs_docs",
        rationale: "The packet indicates HOA bylaws exist, but the operator still needs to verify the uploaded document before clearing the domain.",
        confidence: "medium",
        evidenceKeys: ["event:live-hospitality-data-packet", "file:block-1"],
      },
    });
    insertQualificationProposalMock.mockResolvedValue({
      id: "proposal-1",
      domain: "legal_viability",
      decision: "needs_docs",
      status: "proposed",
      source: "ai",
      evidenceRefs: [
        { type: "event", id: "live-hospitality-data-packet", label: "Live hospitality data packet" },
        { type: "file", id: "block-1", label: "hoa-bylaws.pdf" },
      ],
    });

    const { POST } = await import("@/app/api/records/[id]/qualification/assist/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/qualification/assist", {
      method: "POST",
      body: JSON.stringify({
        domain: "legal_viability",
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(loadFleetOverridesMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      fleetId: "fleet-1",
    }));
    expect(generateJsonCompletionMock).toHaveBeenCalled();
    expect(insertQualificationProposalMock).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: "tenant-1",
      lifecycleRecordId: "record-1",
      domain: "legal_viability",
      decision: "needs_docs",
      source: "ai",
      decidedBy: "user-1",
      evidenceRefs: expect.arrayContaining([
        expect.objectContaining({ type: "event", id: "live-hospitality-data-packet" }),
        expect.objectContaining({ type: "file", id: "block-1" }),
      ]),
    }));
    await expect(response.json()).resolves.toMatchObject({
      proposal: {
        id: "proposal-1",
        decision: "needs_docs",
      },
      provider: "openai",
    });
  });

  it("truthfully rejects AI assist when the fleet disabled it", async () => {
    requireWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        supabase: createSupabaseMock(() => ({ data: null })),
      },
    });
    loadQualificationRuntimeMock.mockResolvedValue({
      record: { id: "record-1", tenantId: "tenant-1", engagementId: "eng-1" },
      definition: {
        qualificationDomains: [
          {
            key: "legal_viability",
            label: "Legal viability",
            decisions: [{ key: "ok", label: "Qualified", blocks: false }],
          },
        ],
      },
      assessments: [],
      engagement: {
        id: "eng-1",
        tenantId: "tenant-1",
        fleetId: "fleet-1",
        portalState: {},
      },
    });
    loadFleetOverridesMock.mockResolvedValue(new Map());

    const { POST } = await import("@/app/api/records/[id]/qualification/assist/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/qualification/assist", {
      method: "POST",
      body: JSON.stringify({
        domain: "legal_viability",
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: "Qualification AI assist is disabled for this fleet.",
    });
    expect(generateJsonCompletionMock).not.toHaveBeenCalled();
    expect(insertQualificationProposalMock).not.toHaveBeenCalled();
  });
});
