import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const requireWorkspaceRoleMock = vi.fn();
const requireEngagementWorkspaceRoleMock = vi.fn();
const buildOperatorCaseFileMock = vi.fn();
const buildOperatorCaseFileByEngagementIdMock = vi.fn();
const listControlRoomQueueMock = vi.fn();
const addOperatorNoteMock = vi.fn();
const applyOperatorActionMock = vi.fn();
const getWorkspaceAdminClientMock = vi.fn();

vi.mock("@/lib/auth/requireAuth", () => ({
  requireWorkspaceRole: requireWorkspaceRoleMock,
  requireEngagementWorkspaceRole: requireEngagementWorkspaceRoleMock,
}));

vi.mock("@/lib/control-room/build-operator-case-file", () => ({
  buildOperatorCaseFile: buildOperatorCaseFileMock,
  buildOperatorCaseFileByEngagementId: buildOperatorCaseFileByEngagementIdMock,
  listControlRoomQueue: listControlRoomQueueMock,
}));

vi.mock("@/lib/control-room/operator-actions", () => ({
  addOperatorNote: addOperatorNoteMock,
  applyOperatorAction: applyOperatorActionMock,
}));

vi.mock("@/lib/ledger/server", () => ({
  checkTemplateReadiness: vi.fn(),
  getReadableState: vi.fn(),
}));

vi.mock("@/lib/live-deal-room/api", () => ({
  loadLiveDealRoomSavedReferences: vi.fn(),
}));

vi.mock("@/lib/workspace-membership", () => ({
  getWorkspaceAdminClient: getWorkspaceAdminClientMock,
}));

const CASE_FILE = {
  record: {
    id: "record-1",
    engagementId: "eng-1",
    tenantId: "tenant-1",
    lifecycleDefinitionVersionId: "definition-version-1",
    stage: "action_needed",
    stageLabel: "Action needed",
    qualificationStatus: "in_review",
    readinessStatus: "not_ready",
    priorityScore: 80,
    blockedReason: "Upload HOA bylaws",
    blockers: [],
    nextAction: {
      type: "upload",
      label: "Upload compliance documents",
      description: "Need compliance package",
      eventTrigger: null,
    },
    assignedOperatorId: null,
    documents: [],
    bookingState: null,
    signatureState: null,
    createdAt: "2026-04-25T10:00:00.000Z",
    updatedAt: "2026-04-25T10:00:00.000Z",
    stateJson: {},
    shortId: "HB-123456",
  },
  engagement: {
    id: "eng-1",
    tenantId: "tenant-1",
    slug: "portal-slug",
    name: "Maria Reyes",
    ownerName: "Sarah K",
    ownerEmail: null,
    updatedAt: "2026-04-25T10:00:00.000Z",
  },
  qualifications: {
    program: null,
    domains: [],
    gateState: "blocked:legal_viability",
    pendingProposalCount: 1,
  },
  timeline: [
    {
      id: "event-1",
      eventId: "event-1",
      category: "operator",
      tone: "action",
      title: "Operator note added",
      detail: "Need follow-up before approval",
      badge: "Internal",
      actorLabel: "Operator",
      occurredAt: "2026-04-25T10:00:00.000Z",
      scope: "operator",
      stageFrom: "under_review",
      stageTo: "action_needed",
      operatorOnly: true,
      payload: {
        visibility: "operator",
      },
    },
    {
      id: "event-2",
      eventId: "event-2",
      category: "customer",
      tone: "neutral",
      title: "Client uploaded bylaws.pdf",
      detail: null,
      badge: null,
      actorLabel: "Customer",
      occurredAt: "2026-04-25T09:00:00.000Z",
      scope: "customer",
      stageFrom: null,
      stageTo: null,
      operatorOnly: false,
      payload: {},
    },
  ],
  notes: [
    {
      id: "event-1",
      eventId: "event-1",
      category: "operator",
      tone: "action",
      title: "Operator note added",
      detail: "Need follow-up before approval",
      badge: "Internal",
      actorLabel: "Operator",
      occurredAt: "2026-04-25T10:00:00.000Z",
      scope: "operator",
      stageFrom: "under_review",
      stageTo: "action_needed",
      operatorOnly: true,
      payload: {
        visibility: "operator",
      },
    },
  ],
  snapshot: {
    hospitalityLifecycle: {
      record: {
        stage: "action_needed",
      },
    },
  },
  viewerRole: "operator",
  asOf: null,
  replay: {
    active: false,
    snapshotVersionId: null,
    snapshotTimestamp: null,
  },
  counts: {
    pendingProposals: 1,
    stuckBlockers: 0,
    notes: 1,
  },
} as const;

describe("control room routes", () => {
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

    requireEngagementWorkspaceRoleMock.mockResolvedValue({
      success: true,
      context: {
        user: { id: "user-1" },
        workspaceOwnerId: "user-1",
        workspaceRole: "owner",
        supabase: { tag: "scoped-db" },
      },
    });

    buildOperatorCaseFileMock.mockResolvedValue(CASE_FILE);
    buildOperatorCaseFileByEngagementIdMock.mockResolvedValue(CASE_FILE);
    getWorkspaceAdminClientMock.mockResolvedValue(null);
    listControlRoomQueueMock.mockResolvedValue([
      {
        recordId: "record-1",
        engagementId: "eng-1",
        tenantId: "tenant-1",
        slug: "portal-slug",
        name: "Maria Reyes",
        ownerName: "Sarah K",
        stage: "action_needed",
        stageLabel: "Action needed",
        blockedReason: "Upload HOA bylaws",
        updatedAt: "2026-04-25T10:00:00.000Z",
        pendingProposalCount: 1,
        noteCount: 1,
        stuck: false,
      },
    ]);
    addOperatorNoteMock.mockResolvedValue(undefined);
    applyOperatorActionMock.mockResolvedValue(undefined);
  });

  it("returns the full operator case file for a record", async () => {
    const { GET } = await import("@/app/api/control-room/[recordId]/route");
    const response = await GET(new NextRequest("http://localhost/api/control-room/record-1"), {
      params: Promise.resolve({ recordId: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(buildOperatorCaseFileMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      asOf: null,
    });
    await expect(response.json()).resolves.toMatchObject({
      record: { id: "record-1", stage: "action_needed" },
      engagement: { id: "eng-1" },
    });
  });

  it("paginates the record timeline", async () => {
    const { GET } = await import("@/app/api/records/[id]/timeline/route");
    const response = await GET(new NextRequest("http://localhost/api/records/record-1/timeline?limit=1"), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      items: [CASE_FILE.timeline[0]],
      nextCursor: expect.any(String),
    });
  });

  it("returns live document groups from the record endpoint", async () => {
    const { GET } = await import("@/app/api/records/[id]/document-groups/route");
    const response = await GET(new NextRequest("http://localhost/api/records/record-1/document-groups"), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(buildOperatorCaseFileMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
    });
    await expect(response.json()).resolves.toMatchObject({
      record: { id: "record-1" },
      groups: [],
    });
  });

  it("writes operator notes through the record-keyed endpoint", async () => {
    const { POST } = await import("@/app/api/records/[id]/notes/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/notes", {
      method: "POST",
      body: JSON.stringify({ body: "Need internal follow-up" }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(addOperatorNoteMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      body: "Need internal follow-up",
      actorId: "user-1",
    });
    await expect(response.json()).resolves.toMatchObject({
      notes: CASE_FILE.notes,
    });
  });

  it("writes operator notes with explicit visibility through the record-keyed endpoint", async () => {
    const { POST } = await import("@/app/api/records/[id]/notes/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/notes", {
      method: "POST",
      body: JSON.stringify({ body: "Share this with the owner", visibility: "owner_visible" }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(addOperatorNoteMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      body: "Share this with the owner",
      visibility: "owner_visible",
      actorId: "user-1",
    });
  });

  it("records operator actions through the record-keyed endpoint", async () => {
    const { POST } = await import("@/app/api/records/[id]/operator-actions/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/operator-actions", {
      method: "POST",
      body: JSON.stringify({
        action: "stage_override",
        rationale: "Need compliance docs before moving forward",
        payload: {
          toStage: "action_needed",
        },
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(applyOperatorActionMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      action: "stage_override",
      payload: { toStage: "action_needed" },
      rationale: "Need compliance docs before moving forward",
      actorId: "user-1",
    });
  });

  it("accepts proposal publish actions through the record-keyed endpoint", async () => {
    const { POST } = await import("@/app/api/records/[id]/operator-actions/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/operator-actions", {
      method: "POST",
      body: JSON.stringify({
        action: "proposal_publish",
        payload: {
          packageLabel: "Proposal package",
          roomKey: "documents",
          selectedSignalTypes: ["summary", "decision"],
        },
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(applyOperatorActionMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      action: "proposal_publish",
      payload: {
        packageLabel: "Proposal package",
        roomKey: "documents",
        selectedSignalTypes: ["summary", "decision"],
      },
      rationale: null,
      actorId: "user-1",
    });
  });

  it("accepts live owner follow-up requests through the record-keyed endpoint", async () => {
    const { POST } = await import("@/app/api/records/[id]/operator-actions/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/operator-actions", {
      method: "POST",
      body: JSON.stringify({
        action: "owner_follow_up_request",
        payload: {
          roomKey: "scope",
          requestTitle: "Negotiation note",
          message: "Please confirm whether a monthly floor guarantee is still acceptable.",
        },
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(applyOperatorActionMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      action: "owner_follow_up_request",
      payload: {
        roomKey: "scope",
        requestTitle: "Negotiation note",
        message: "Please confirm whether a monthly floor guarantee is still acceptable.",
      },
      rationale: null,
      actorId: "user-1",
    });
  });

  it("accepts owner upload review updates through the record-keyed endpoint", async () => {
    const { POST } = await import("@/app/api/records/[id]/operator-actions/route");
    const response = await POST(new NextRequest("http://localhost/api/records/record-1/operator-actions", {
      method: "POST",
      body: JSON.stringify({
        action: "owner_upload_review_update",
        payload: {
          blockId: "file-1",
          status: "needs_replacement",
          reason: "Please resend a sharper bathroom image.",
          roomKey: "scope",
        },
      }),
    }), {
      params: Promise.resolve({ id: "record-1" }),
    });

    expect(response.status).toBe(200);
    expect(applyOperatorActionMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      recordId: "record-1",
      action: "owner_upload_review_update",
      payload: {
        blockId: "file-1",
        status: "needs_replacement",
        reason: "Please resend a sharper bathroom image.",
        roomKey: "scope",
      },
      rationale: null,
      actorId: "user-1",
    });
  });

  it("lists queue items for the operator dashboard", async () => {
    const { GET } = await import("@/app/api/control-room/queue/route");
    const response = await GET(new NextRequest("http://localhost/api/control-room/queue?view=proposals"));

    expect(response.status).toBe(200);
    expect(listControlRoomQueueMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      view: "proposals",
    });
    await expect(response.json()).resolves.toMatchObject({
      items: [expect.objectContaining({ recordId: "record-1", pendingProposalCount: 1 })],
    });
  });

  it("delegates the engagement-keyed control-room route to the case-file path", async () => {
    const { GET } = await import("@/app/api/engagements/[id]/control-room/route");
    const response = await GET(new NextRequest("http://localhost/api/engagements/eng-1/control-room"), {
      params: Promise.resolve({ id: "eng-1" }),
    });

    expect(response.status).toBe(200);
    expect(buildOperatorCaseFileByEngagementIdMock).toHaveBeenCalledWith({
      db: { tag: "scoped-db" },
      engagementId: "eng-1",
    });
    await expect(response.json()).resolves.toMatchObject({
      record: { id: "record-1" },
      engagement: { id: "eng-1" },
    });
  });
});
