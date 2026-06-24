import { MIPAD_EVENT_SLUG, MIPAD_EVENT_WINDOW } from "./contracts";
import type { MipadHonoreeFixture } from "./fixtures";

export function buildMipadReadiness(honoree: MipadHonoreeFixture) {
  const documents = Object.values(honoree.documentStatus);
  const completeDocuments = documents.filter((status) => status === "received").length;
  const eventComplete = Object.values(honoree.eventReadiness).filter((status) => (
    status === "confirmed" || status === "complete" || status === "ready"
  )).length;
  const score = Math.round(((completeDocuments / documents.length) * 50) + ((eventComplete / 3) * 50));
  const missingContext = [
    honoree.documentStatus.headshot === "missing" ? "headshot" : null,
    honoree.documentStatus.biography === "missing" ? "biography" : null,
    honoree.documentStatus.consent === "missing" ? "consent" : null,
    honoree.eventReadiness.rsvp === "pending" ? "rsvp" : null,
    honoree.eventReadiness.travel === "missing" ? "travel" : null,
  ].filter((value): value is string => Boolean(value));

  return {
    score,
    status: score >= 85 ? "ready" : score >= 65 ? "watch" : "needs_operator_action",
    missingContext,
    computedForEvent: MIPAD_EVENT_SLUG,
    eventWindow: MIPAD_EVENT_WINDOW,
  };
}
