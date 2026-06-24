import { describe, expect, it } from "vitest";
import { processImmigrationSmartIntakeRenderRun } from "@/lib/immigration/smart-intakes/service";

function createCompletedRunDb() {
  const outputRows = [
    {
      id: "output-1",
      render_run_id: "run-1",
      form_template_version_id: "version-1",
      output_type: "pdf",
      label: "IMM 5562 filled PDF",
      storage_path: "engagements/portal-1/smart-intakes/render-runs/run-1/pdf-imm5562e-filled.pdf",
      file_name: "imm5562e-filled.pdf",
      content_sha256: "sha-1",
    },
    {
      id: "output-2",
      render_run_id: "run-1",
      form_template_version_id: "version-1",
      output_type: "validation_results",
      label: "IMM 5562 validation results",
      storage_path: "engagements/portal-1/smart-intakes/render-runs/run-1/validation-results.json",
      file_name: "validation-results.json",
      content_sha256: null,
    },
  ];

  return {
    storage: {
      from() {
        return {
          async list(_path: string, options?: { search?: string }) {
            return {
              data: options?.search ? [{ name: options.search }] : [],
              error: null,
            };
          },
        };
      },
    },
    from(table: string) {
      if (table === "immigration_form_render_runs") {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          async maybeSingle() {
            return {
              data: {
                id: "run-1",
                tenant_id: "tenant-1",
                matter_id: "matter-1",
                status: "completed",
                warning_count: 0,
              },
              error: null,
            };
          },
        };
      }

      if (table === "immigration_form_render_outputs") {
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          async order() {
            return {
              data: outputRows,
              error: null,
            };
          },
        };
      }

      throw new Error(`Unexpected table ${table}`);
    },
  };
}

describe("processImmigrationSmartIntakeRenderRun", () => {
  it("returns the stored output summary for completed runs without regenerating", async () => {
    const result = await processImmigrationSmartIntakeRenderRun({
      db: createCompletedRunDb() as never,
      renderRunId: "run-1",
    });

    expect(result).toEqual({
      renderRunId: "run-1",
      status: "completed",
      warningCount: 0,
      artifactCount: 2,
    });
  });
});
