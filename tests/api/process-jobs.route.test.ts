import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const createClientMock = vi.fn();
const processJobsMock = vi.fn();
const recordOperationRunMock = vi.fn();
const captureExceptionMock = vi.fn();

vi.mock("@supabase/supabase-js", () => ({
  createClient: createClientMock,
}));

vi.mock("@/lib/jobs/processor", () => ({
  processJobs: processJobsMock,
}));

vi.mock("@/lib/operations/monitoring", () => ({
  recordOperationRun: recordOperationRunMock,
}));

vi.mock("@/lib/observability/logger", () => ({
  getLogger: () => ({
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  }),
  serializeError: (error: unknown) => error,
  updateObservabilityContext: vi.fn(),
  withRequestObservability: async (
    _args: unknown,
    callback: (context: { requestId: string }) => Promise<Response>,
  ) => callback({ requestId: "req-1" }),
}));

vi.mock("@/lib/observability/sentry", () => ({
  captureException: captureExceptionMock,
}));

describe("process-jobs cron route", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.clearAllMocks();
    process.env.CRON_SECRET = "secret";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    process.env.SUPABASE_SERVICE_ROLE_KEY = "service-role-key";
  });

  it("rejects unauthorized requests", async () => {
    const { GET } = await import("@/app/api/cron/process-jobs/route");
    const response = await GET(new NextRequest("http://localhost/api/cron/process-jobs"));

    expect(response.status).toBe(401);
  });

  it("records a failed run when jobs dead-letter", async () => {
    const adminDb = { from: vi.fn() };
    createClientMock.mockReturnValue(adminDb);
    processJobsMock.mockResolvedValue({
      processed: 3,
      succeeded: 2,
      failed: 1,
      retried: 0,
      deadLettered: 1,
      queuedCronJobs: 2,
      releasedStaleJobs: 0,
      errors: ["Job job-3: exploded"],
      results: [],
    });

    const { GET } = await import("@/app/api/cron/process-jobs/route");
    const response = await GET(new NextRequest("http://localhost/api/cron/process-jobs?maxJobs=5", {
      headers: { Authorization: "Bearer secret" },
    }));

    expect(response.status).toBe(200);
    expect(recordOperationRunMock).toHaveBeenCalledWith(adminDb, expect.objectContaining({
      operationType: "process_jobs",
      status: "failed",
      payload: expect.objectContaining({
        processed: 3,
        deadLettered: 1,
        queuedCronJobs: 2,
      }),
    }));

    const body = await response.json();
    expect(body).toMatchObject({
      success: true,
      processed: 3,
      succeeded: 2,
      failed: 1,
      deadLettered: 1,
      queuedCronJobs: 2,
      requestId: "req-1",
    });
  });
});
