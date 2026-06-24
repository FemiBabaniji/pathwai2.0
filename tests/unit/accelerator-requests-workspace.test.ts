import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  persistRequestsWorkspaceState,
  sendManualRequestsWorkspaceCycle,
} from "@/components/dashboard/accelerator/requests/requests-client";
import {
  buildRequestPayload,
  buildRequestsWorkspacePresentationModel,
  type FrameBuilderState,
} from "@/components/dashboard/accelerator/requests/requests-workspace-shared";
import type {
  AcceleratorRequestFounderOption,
  AcceleratorRequestWorkspaceItem,
} from "@/lib/accelerator/request-workspace";

function buildSampleState(overrides?: Partial<FrameBuilderState>): FrameBuilderState {
  return {
    requestType: "recurring",
    title: "Weekly pulse",
    description: "Collect weekly founder signal.",
    cadence: "weekly",
    repeatEvery: 1,
    repeatUnit: "weeks",
    dueDay: 3,
    sendTime: "09:30",
    weekdaysOnly: true,
    launchMode: "next_scheduled_cycle",
    contactTarget: "primary",
    targetPortalIds: ["portal-1"],
    reminders: [
      {
        id: "r-7d",
        label: "7 days before",
        subject: "Weekly pulse due soon",
        body: "Please complete your update.",
        enabled: true,
      },
    ],
    blocks: [
      {
        id: "traction_update",
        type: "text",
        q: "What changed?",
        help: "Share the latest traction update.",
        required: true,
        field: null,
        options: [],
        metadata: {
          questionType: "question",
          answerType: "text",
        },
      },
    ],
    automationFlags: {
      operatorPreflightReminder: true,
      deliverabilityAlerts: true,
      aiResponseSummary: true,
    },
    ...overrides,
  };
}

describe("accelerator requests workspace shared model", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-13T10:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("maps server request workspace data into a reusable frame presentation model", () => {
    const founders = [{
      portalId: "portal-1",
      portalSlug: "sora-health",
      founderName: "Naomi Clarke",
      startupName: "Sora Health",
      stage: "Pilot",
      cohort: "Cohort 7",
    }] satisfies AcceleratorRequestFounderOption[];

    const requests = [{
      template: {
        questionnaireSlug: "weekly-pulse",
        title: "Weekly pulse",
        description: "Collect weekly founder signal.",
        status: "live",
        distribution: {
          launchMode: "next_scheduled_cycle",
          targetMode: "specific_portals",
          targetPortalIds: ["portal-1"],
          schedule: {
            cadence: "weekly",
            intervalValue: 1,
            intervalUnit: "weeks",
            dueDay: 3,
            sendTime: "09:30",
            timezone: "America/Toronto",
            weekdaysOnly: true,
            scheduledAt: null,
          },
          reminders: [],
          automationFlags: {
            operatorPreflightReminder: true,
            deliverabilityAlerts: true,
            aiResponseSummary: true,
          },
        },
        sections: [{
          id: "section-1",
          title: "Pulse",
          description: null,
          blocks: [{
            id: "traction_update",
            kind: "question",
            metadata: {
              questionType: "question",
              answerType: "multi",
            },
            field: {
              id: "traction_update",
              label: "What changed?",
              helpText: null,
              type: "multi_select",
              required: true,
              options: [
                { id: "traction", label: "Traction" },
                { id: "hiring", label: "Hiring" },
              ],
              saveTarget: {
                kind: "mapped_field",
                draftKey: "startupOneLiner",
              },
              validation: {
                required: true,
                optionSet: "array",
              },
            },
          }],
        }],
      },
      requestType: "recurring",
      cadenceLabel: "Weekly",
      questionCount: 1,
      requiredCount: 1,
      recipientCount: 1,
      nextSendAt: "2026-05-20T13:30:00.000Z",
      campaignTemplateId: "campaign-template-1",
      cycles: [{
        id: "cycle-1",
        campaignId: "campaign-1",
        cycleKey: "campaign-1",
        cycleLabel: "May 2026",
        createdAt: "2026-05-13T09:00:00.000Z",
        scheduledAt: "2026-05-13T13:30:00.000Z",
        sentAt: "2026-05-13T13:35:00.000Z",
        dueAt: "2026-05-20T13:30:00.000Z",
        targetCount: 1,
        submittedCount: 0,
        statusCounts: {
          not_sent: 0,
          sent: 0,
          opened: 1,
          in_progress: 0,
          submitted: 0,
          overdue: 0,
        },
        recipients: [{
          portalId: "portal-1",
          portalSlug: "sora-health",
          founderName: "Naomi Clarke",
          startupName: "Sora Health",
          status: "opened",
          lastActivityAt: "2026-05-14T11:00:00.000Z",
          submittedAt: null,
          reminderCount: 1,
        }],
      }],
    }] as unknown as AcceleratorRequestWorkspaceItem[];

    const presentation = buildRequestsWorkspacePresentationModel({
      founders,
      requests,
    });

    expect(presentation.mappedRequests[0]).toMatchObject({
      id: "weekly-pulse",
      status: "live",
      recipientCt: 1,
      cadence: "Weekly",
      nextSendMeta: "09:30 ET · Naomi Clarke · Sora Health",
    });
    expect(presentation.requestDetailsById["weekly-pulse"]).toMatchObject({
      title: "Weekly pulse",
      cadence: "weekly",
      dueDay: 3,
      targetPortalIds: ["portal-1"],
      blocks: [expect.objectContaining({
        type: "multi",
        options: [
          { id: "traction", label: "Traction" },
          { id: "hiring", label: "Hiring" },
        ],
        metadata: {
          questionType: "question",
          answerType: "multi",
        },
      })],
    });
    expect(presentation.cycleFoundersById["campaign-1"]?.[0]).toMatchObject({
      id: "portal-1",
      status: "opened",
      venture: "Sora Health",
    });
    expect(presentation.requestStats).toMatchObject({
      activeCount: 1,
      awaitingCount: 1,
      nextSendDate: "May 20",
    });
  });

  it("builds a tenant-neutral request payload with the injected source reference", () => {
    const payload = buildRequestPayload({
      sourceReference: "accelerator_reference_doc_v1",
      state: buildSampleState({
        contactTarget: "all",
        launchMode: "schedule_at",
        blocks: [{
          id: "weekly_focus",
          type: "multi",
          q: "Where do you want support?",
          help: "Pick the areas where support would help most.",
          required: true,
          field: null,
          options: [
            { id: "fundraising", label: "Fundraising" },
            { id: "hiring", label: "Hiring" },
            { id: "sales", label: "Sales" },
          ],
          metadata: {
            questionType: "question",
            answerType: "multi",
          },
        }],
      }),
    });

    expect(payload).toMatchObject({
      title: "Weekly pulse",
      requestType: "recurring",
      audience: "specific_portals",
      ui: {
        sourceReference: "accelerator_reference_doc_v1",
        contactTarget: "all",
      },
      sections: [{
        title: "Blocks",
        blocks: [expect.objectContaining({
          metadata: {
            questionType: "question",
            answerType: "multi",
          },
          field: expect.objectContaining({
            type: "multi_select",
            options: [
              { id: "fundraising", label: "Fundraising" },
              { id: "hiring", label: "Hiring" },
              { id: "sales", label: "Sales" },
            ],
          }),
        })],
      }],
    });
  });
});

describe("accelerator requests workspace client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("saves a draft through the injected transport path", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        request: {
          slug: "weekly-pulse",
        },
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const result = await persistRequestsWorkspaceState({
      mode: "draft",
      sourceReference: "accelerator_reference_doc_v1",
      state: buildSampleState(),
      transport: {
        requestBasePath: "/api/tenant-requests",
      },
    });

    expect(result).toEqual({
      ok: true,
      slug: "weekly-pulse",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/api/tenant-requests", expect.objectContaining({
      method: "POST",
    }));
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toMatchObject({
      ui: {
        sourceReference: "accelerator_reference_doc_v1",
      },
    });
  });

  it("publishes through the injected transport path and supports manual send", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-05-13T10:00:00.000Z"));

    const fetchMock = vi.fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          request: {
            slug: "weekly-pulse",
          },
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      });
    vi.stubGlobal("fetch", fetchMock);

    const publishResult = await persistRequestsWorkspaceState({
      mode: "publish",
      sourceReference: "accelerator_reference_doc_v1",
      state: buildSampleState({
        editingRequestId: "weekly-pulse",
        launchMode: "schedule_at",
      }),
      transport: {
        requestBasePath: "/api/tenant-requests",
      },
    });
    const manualResult = await sendManualRequestsWorkspaceCycle({
      slug: "weekly-pulse",
      transport: {
        requestBasePath: "/api/tenant-requests",
      },
    });

    expect(publishResult).toEqual({
      ok: true,
      slug: "weekly-pulse",
    });
    expect(manualResult).toEqual({
      ok: true,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(1, "/api/tenant-requests/weekly-pulse", expect.objectContaining({
      method: "PUT",
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/api/tenant-requests/weekly-pulse/publish", expect.objectContaining({
      method: "POST",
    }));
    expect(fetchMock).toHaveBeenNthCalledWith(3, "/api/tenant-requests/weekly-pulse/publish", expect.objectContaining({
      method: "POST",
    }));

    const publishRequest = fetchMock.mock.calls[1]?.[1] as RequestInit;
    expect(JSON.parse(String(publishRequest.body))).toMatchObject({
      launchMode: "schedule_at",
      scheduledAt: expect.any(String),
    });
    const manualRequest = fetchMock.mock.calls[2]?.[1] as RequestInit;
    expect(JSON.parse(String(manualRequest.body))).toEqual({
      launchMode: "send_now",
      scheduledAt: null,
    });
  });
});
