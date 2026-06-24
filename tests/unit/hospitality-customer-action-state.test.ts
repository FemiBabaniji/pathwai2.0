import { describe, expect, it } from "vitest";
import {
  applyBookingActionToPortalState,
  applySignatureActionToPortalState,
} from "@/lib/hospitality/services/customer-action-state";

describe("hospitality customer action state", () => {
  it("stamps booking status into booking widgets the projector reads", () => {
    const nextState = applyBookingActionToPortalState({
      portalState: {
        revenueRoom: {
          stageConfigs: {
            discovery: {
              widgets: [
                {
                  id: "booking-1",
                  kind: "booking_embed",
                  bookingState: {
                    statusLabel: "Booking request ready",
                  },
                },
              ],
            },
          },
        },
      },
      status: "confirmed",
      bookingId: "booking-123",
      startsAt: "2026-05-01T10:00:00.000Z",
      hostName: "Morgan Lee",
    });

    const discoveryWidgets = ((nextState.revenueRoom as Record<string, unknown>).stageConfigs as Record<string, unknown>)
      .discovery as Record<string, unknown>;
    const bookingWidget = (discoveryWidgets.widgets as Array<Record<string, unknown>>)[0];
    const bookingState = bookingWidget.bookingState as Record<string, unknown>;

    expect(bookingState).toMatchObject({
      state: "confirmed",
      bookingState: "confirmed",
      bookingId: "booking-123",
      startsAt: "2026-05-01T10:00:00.000Z",
      hostName: "Morgan Lee",
      statusLabel: "Booking confirmed",
      confirmed: true,
      completed: false,
      rescheduleNeeded: false,
    });
    expect(bookingWidget.primaryButton).toBe("View booking");
  });

  it("updates agreement widgets and datapack agreement state for signature actions", () => {
    const nextState = applySignatureActionToPortalState({
      portalState: {
        hospitalityDataPack: {
          corporate: {
            proposal: {
              agreementStatus: "Awaiting draft",
              agreementDeadline: "No response deadline set",
              agreementCtaLabel: "Open MSA →",
            },
          },
        },
        revenueRoom: {
          stageConfigs: {
            decision: {
              widgets: [
                {
                  id: "agreement-1",
                  kind: "agreement_preview",
                  statusLabel: "Signature pending",
                  primaryButton: "Review & sign",
                  dataFields: [
                    { label: "Status", value: "Signature pending" },
                    { label: "Response due", value: "Tomorrow" },
                  ],
                },
              ],
            },
          },
        },
      },
      status: "signed",
      agreementId: "agreement-123",
      provider: "docusign",
      signerName: "Ava Grant",
    });

    const decisionWidgets = ((((nextState.revenueRoom as Record<string, unknown>).stageConfigs as Record<string, unknown>)
      .decision as Record<string, unknown>).widgets as Array<Record<string, unknown>>);
    const agreementWidget = decisionWidgets[0];
    const dataFields = agreementWidget.dataFields as Array<Record<string, unknown>>;
    const proposal = (((nextState.hospitalityDataPack as Record<string, unknown>).corporate as Record<string, unknown>)
      .proposal as Record<string, unknown>);

    expect(agreementWidget).toMatchObject({
      statusLabel: "Signed",
      primaryButton: "Open agreement",
      agreementId: "agreement-123",
      provider: "docusign",
      signerName: "Ava Grant",
    });
    expect(dataFields[0]).toMatchObject({ label: "Status", value: "Signed" });
    expect(dataFields[1]).toMatchObject({ label: "Response due", value: "Move into onboarding when signed" });
    expect(proposal).toMatchObject({
      agreementStatus: "Signed",
      agreementDeadline: "Move into onboarding when signed",
      agreementCtaLabel: "Open agreement",
      agreementId: "agreement-123",
      agreementProvider: "docusign",
      signerName: "Ava Grant",
    });
  });
});
