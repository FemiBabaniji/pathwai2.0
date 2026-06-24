import type { QueueJobDefinition } from "@/lib/queue/types";

export const tenantInvitationExpiryJob: QueueJobDefinition<"tenant.invitation-expiry"> = {
  jobName: "tenant.invitation-expiry",
  async handler({ db, now }) {
    const { expirePendingInvitations } = await import("@/lib/tenant/invitations");
    const result = await expirePendingInvitations(db, { now });
    return { expired: result.expired };
  },
};
