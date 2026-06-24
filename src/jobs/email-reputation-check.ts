import { runEmailReputationCheck } from "@/lib/email/reputation";
import type { QueueJobDefinition } from "@/lib/queue/types";
import { asAdminDb } from "@/lib/supabase/admin";

export const emailReputationCheckJob: QueueJobDefinition<"email.reputation-check"> = {
  jobName: "email.reputation-check",
  async handler({ db, job, now }) {
    const result = await runEmailReputationCheck(asAdminDb(db), {
      tenantId: job.payload.tenantId ?? job.tenantId ?? null,
      lookbackHours: job.payload.lookbackHours ?? 24,
      now,
    });

    return {
      checkedTenants: result.checkedTenants,
      alertsTriggered: result.alertsTriggered,
    };
  },
};
