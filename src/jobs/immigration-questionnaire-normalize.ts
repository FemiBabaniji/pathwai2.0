import type { QueueJobDefinition } from "@/lib/queue/types";
import { processImmigrationSmartIntakeNormalization } from "@/lib/immigration/smart-intakes/service";

export const immigrationQuestionnaireNormalizeJob: QueueJobDefinition<"immigration.questionnaire.normalize"> = {
  jobName: "immigration.questionnaire.normalize",
  async handler({ db, job }) {
    const result = await processImmigrationSmartIntakeNormalization({
      db,
      submissionId: job.payload.submissionId,
    });

    return {
      submissionId: job.payload.submissionId,
      ...(result ?? {}),
    };
  },
};

