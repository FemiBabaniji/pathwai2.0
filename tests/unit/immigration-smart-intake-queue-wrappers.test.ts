import { describe, expect, it } from "vitest";
import {
  enqueueImmigrationQuestionnaireNormalizationJob,
  enqueueImmigrationSmartIntakeRenderJob,
} from "@/lib/queue/wrappers";
import { createSupabaseMock, findQuery } from "../helpers/supabase";

describe("immigration smart-intake queue wrappers", () => {
  it("enqueues normalization and render jobs with stable idempotency keys", async () => {
    const db = createSupabaseMock((state) => {
      if (state.table === "background_jobs" && state.action === "insert") {
        const values = state.values as Record<string, unknown>;
        return {
          data: {
            id: `job-${String(values.job_type)}`,
            scheduled_for: values.scheduled_for,
          },
        };
      }

      return { data: null, error: null };
    });

    await enqueueImmigrationQuestionnaireNormalizationJob(db as never, {
      tenantId: "tenant-1",
      submissionId: "submission-1",
    });
    await enqueueImmigrationSmartIntakeRenderJob(db as never, {
      tenantId: "tenant-1",
      renderRunId: "render-1",
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "immigration.questionnaire.normalize"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "immigration.questionnaire.normalize:submission-1",
      payload: {
        tenantId: "tenant-1",
        submissionId: "submission-1",
      },
    });

    expect(findQuery(db.queries, "background_jobs", "insert", (query) => (
      (query.values as Record<string, unknown>).job_type === "immigration.forms.render"
    ))?.values).toMatchObject({
      tenant_id: "tenant-1",
      idempotency_key: "immigration.forms.render:render-1",
      payload: {
        tenantId: "tenant-1",
        renderRunId: "render-1",
      },
    });
  });
});

