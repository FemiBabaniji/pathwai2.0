import { describe, expect, it } from "vitest";
import { resolveAcceleratorFounderClaimState } from "@/lib/accelerator/update-packet/service";

describe("accelerator update packet claim state", () => {
  it("treats a matching claimed founder participant as the founder-claim signal", () => {
    const claimState = resolveAcceleratorFounderClaimState({
      founderEmail: "naomi@example.com",
      participants: [
        {
          id: "participant-1",
          user_id: "user-1",
          email: "naomi@example.com",
          role: "client_contact",
        },
      ],
    });

    expect(claimState).toMatchObject({
      founderClaimed: true,
      claimantParticipantId: "participant-1",
      claimantUserId: "user-1",
      claimantEmail: "naomi@example.com",
    });
  });

  it("does not lock Airtable out just because a different participant saved the portal", () => {
    const claimState = resolveAcceleratorFounderClaimState({
      founderEmail: "naomi@example.com",
      participants: [
        {
          id: "participant-1",
          user_id: "user-2",
          email: "mentor@example.com",
          role: "client_contact",
        },
      ],
    });

    expect(claimState.founderClaimed).toBe(false);
    expect(claimState.claimantParticipantId).toBeNull();
  });
});
