import { MIPAD_EVENT_SLUG } from "./contracts";

export type MipadHonoreeFixture = {
  honoreeId: string;
  name: string;
  email: string;
  category: string;
  cohortYear: number;
  location: string;
  organization: string;
  role: string;
  bio: string;
  openTo: readonly string[];
  speakerTopics: readonly string[];
  documentStatus: {
    headshot: "received" | "missing";
    biography: "received" | "missing";
    consent: "received" | "missing";
  };
  eventReadiness: {
    rsvp: "confirmed" | "pending";
    travel: "complete" | "missing";
    sessionFit: "ready" | "needs_review";
  };
  latestActivityAt: string;
};

export const MIPAD_HONOREE_FIXTURES: readonly MipadHonoreeFixture[] = [{
  honoreeId: "honoree_mipad_001",
  name: "Ada Bello",
  email: "ada.bello@example.mipad.local",
  category: "Media and culture",
  cohortYear: 2026,
  location: "Lagos, Nigeria",
  organization: "Civic Signal Studio",
  role: "Founder",
  bio: "Builds civic media products and cultural archives for diaspora communities.",
  openTo: ["speaker_bureau", "sponsor_conversations"],
  speakerTopics: ["diaspora media", "youth leadership", "cultural archives"],
  documentStatus: { headshot: "received", biography: "received", consent: "received" },
  eventReadiness: { rsvp: "confirmed", travel: "complete", sessionFit: "ready" },
  latestActivityAt: "2026-05-16T13:00:00.000Z",
}, {
  honoreeId: "honoree_mipad_002",
  name: "Marcus Reed",
  email: "marcus.reed@example.mipad.local",
  category: "Business and entrepreneurship",
  cohortYear: 2026,
  location: "Toronto, Canada",
  organization: "Equity Path Labs",
  role: "Managing Partner",
  bio: "Funds climate, health, and education ventures led by Black founders.",
  openTo: ["speaker_bureau", "mentor_requests"],
  speakerTopics: ["inclusive capital", "climate finance", "founder readiness"],
  documentStatus: { headshot: "missing", biography: "received", consent: "missing" },
  eventReadiness: { rsvp: "pending", travel: "missing", sessionFit: "needs_review" },
  latestActivityAt: "2026-05-15T18:30:00.000Z",
}, {
  honoreeId: "honoree_mipad_003",
  name: "Nia Okafor",
  email: "nia.okafor@example.mipad.local",
  category: "Technology",
  cohortYear: 2026,
  location: "Accra, Ghana",
  organization: "CareGrid AI",
  role: "Chief Product Officer",
  bio: "Designs responsible AI tools for clinical operations across emerging markets.",
  openTo: ["sponsor_conversations", "media_interviews"],
  speakerTopics: ["responsible AI", "health systems", "product operations"],
  documentStatus: { headshot: "received", biography: "missing", consent: "received" },
  eventReadiness: { rsvp: "confirmed", travel: "missing", sessionFit: "ready" },
  latestActivityAt: "2026-05-14T20:10:00.000Z",
}];

export function buildMipadHonoreeNormalizedPayload(honoree: MipadHonoreeFixture) {
  return {
    mipadHonoreeId: honoree.honoreeId,
    eventSlug: MIPAD_EVENT_SLUG,
    portalParticipantId: honoree.honoreeId,
    email: honoree.email,
    name: honoree.name,
    category: honoree.category,
    cohortYear: honoree.cohortYear,
    location: honoree.location,
    company: honoree.organization,
    organization: honoree.organization,
    role: honoree.role,
    bio: honoree.bio,
    openTo: honoree.openTo,
    speakerTopics: honoree.speakerTopics,
    documentStatus: honoree.documentStatus,
    eventReadiness: honoree.eventReadiness,
    latestActivityAt: honoree.latestActivityAt,
  };
}

export function getMipadHonoreeFixture(honoreeId: string) {
  return MIPAD_HONOREE_FIXTURES.find((fixture) => fixture.honoreeId === honoreeId) ?? null;
}
