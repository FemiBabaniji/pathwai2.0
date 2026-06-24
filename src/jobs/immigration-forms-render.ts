import type { QueueJobDefinition } from "@/lib/queue/types";
import { processImmigrationSmartIntakeRenderRun } from "@/lib/immigration/smart-intakes/service";

export const immigrationFormsRenderJob: QueueJobDefinition<"immigration.forms.render"> = {
  jobName: "immigration.forms.render",
  async handler({ db, job }) {
    const result = await processImmigrationSmartIntakeRenderRun({
      db,
      renderRunId: job.payload.renderRunId,
    });

    return result ?? {
      renderRunId: job.payload.renderRunId,
    };
  },
};
