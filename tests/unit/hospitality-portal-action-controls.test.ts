import { describe, expect, it } from "vitest";
import {
  resolvePrimaryBookingActionStatus,
  resolvePrimarySignatureActionStatus,
  resolveSecondaryBookingActionStatus,
} from "@/components/dashboard/hospitality/portal-action-controls";

describe("hospitality portal action controls", () => {
  it("maps booking primary actions to the next lifecycle status", () => {
    expect(resolvePrimaryBookingActionStatus("not_booked")).toBe("held");
    expect(resolvePrimaryBookingActionStatus("held")).toBe("confirmed");
    expect(resolvePrimaryBookingActionStatus("confirmed")).toBe("completed");
    expect(resolvePrimaryBookingActionStatus("reschedule_needed")).toBe("held");
    expect(resolvePrimaryBookingActionStatus("completed")).toBeNull();
  });

  it("maps booking secondary actions from the visible CTA label", () => {
    expect(resolveSecondaryBookingActionStatus({
      currentState: "held",
      label: "Reschedule",
    })).toBe("reschedule_requested");

    expect(resolveSecondaryBookingActionStatus({
      currentState: "not_booked",
      label: "Send availability",
    })).toBe("held");
  });

  it("opens the real agreement only when an envelope has already been sent", () => {
    expect(resolvePrimarySignatureActionStatus("not_sent")).toBeNull();
    expect(resolvePrimarySignatureActionStatus("sent")).toBe("viewed");
    expect(resolvePrimarySignatureActionStatus("viewed")).toBe("viewed");
    expect(resolvePrimarySignatureActionStatus("signed")).toBeNull();
  });
});
