import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BfnNetworkDirectory } from "@/components/accelerator/network/BfnNetworkDirectory";
import type {
  AcceleratorNetworkDirectoryData,
  AcceleratorNetworkDirectoryMatch,
} from "@/lib/accelerator/network-directory/types";

const data: AcceleratorNetworkDirectoryData = {
  tenant: {
    id: "tenant-1",
    slug: "bfn-uoft",
    name: "BFN UofT",
    hostname: "network.example.com",
    productPresetKey: "bfn_networking",
    publicRouteStyle: "default_host",
  },
  stats: {
    totalProfiles: 2,
    openToIntroProfiles: 2,
    expertiseProfiles: 2,
    supportProfiles: 2,
    scopeCounts: {
      all: 2,
      pilot: 0,
      recent: 0,
      smart: 2,
    },
  },
  profiles: [
    {
      id: "profile-1",
      slug: "northline",
      founderName: "Ari Stone",
      founderRole: "CEO",
      founderLocation: "Toronto",
      founderBio: "Building software for local manufacturing teams.",
      startupName: "Northline Robotics",
      headline: "Automation systems for warehouse teams.",
      stage: "Seed",
      industries: ["Robotics", "Logistics"],
      cohort: "Spring 2026",
      openTo: ["Investors", "Pilot partners"],
      supportAreas: ["Fundraising"],
      mentorExpertise: [],
      expertiseOffered: ["Operations"],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      goals: [],
      qualitiesSought: [],
      currentTools: [],
      links: [
        {
          label: "Website",
          href: "https://northline.example.com",
          kind: "website",
        },
      ],
      updatedAt: "2026-04-30T12:00:00.000Z",
      publishedAt: "2026-04-20T12:00:00.000Z",
    },
    {
      id: "profile-2",
      slug: "westbridge",
      founderName: "Nia Clarke",
      founderRole: "Founder",
      founderLocation: "Mississauga",
      founderBio: "Commercial tooling for industrial procurement teams.",
      startupName: "Westbridge Labs",
      headline: "Procurement intelligence for manufacturing teams.",
      stage: "Seed",
      industries: ["Industrial", "SaaS"],
      cohort: "Spring 2026",
      openTo: ["Pilot partners"],
      supportAreas: ["Enterprise sales"],
      mentorExpertise: [],
      expertiseOffered: ["Operations"],
      peerTopics: [],
      strengths: [],
      growthAreas: [],
      goals: [],
      qualitiesSought: [],
      currentTools: [],
      links: [],
      updatedAt: "2026-04-28T12:00:00.000Z",
      publishedAt: "2026-04-18T12:00:00.000Z",
    },
  ],
  sourceProfile: null,
};

const initialMatches: AcceleratorNetworkDirectoryMatch[] = [
  {
    profile: data.profiles[1],
    score: 81,
    reasons: [
      "Strong overlap on pilot-partner outreach and industrial operator context.",
    ],
    relationshipSummary: "Useful for pilot introductions in industrial workflows.",
    matchedSignals: ["Pilot partners"],
    inferenceMode: "ai",
    inferenceProvider: "openai",
    inferenceModel: "gpt-5",
    confidence: 0.72,
  },
  {
    profile: data.profiles[0],
    score: 92,
    reasons: [
      "Strong overlap on fundraising support and investor introductions.",
      "Both founders work in operationally complex industries.",
    ],
    relationshipSummary: "A high-signal intro because both sides can trade relevant operator context.",
    matchedSignals: ["Fundraising", "Operations"],
    inferenceMode: "ai",
    inferenceProvider: "openai",
    inferenceModel: "gpt-5",
    confidence: 0.88,
  },
];

describe("BFN network directory render", () => {
  it("renders the UofT-branded directory surface for the BFN tenant", () => {
    const html = renderToStaticMarkup(createElement(BfnNetworkDirectory, {
      data,
      initialQuery: "fundraising mentors",
      initialMatches,
    }));

    expect(html).toContain("Directory");
    expect(html).toContain("Find members by what they need or what they can offer.");
    expect(html).toContain("U of T");
    expect(html).toContain("All members");
    expect(html).toContain("Smart matches");
    expect(html).toContain("fundraising mentors");
    expect(html).toContain("Ari Stone");
    expect(html).toContain("Northline Robotics");
    expect(html).toContain("A high-signal intro because both sides can trade relevant operator context");
    expect(html).toContain("Website");
    expect(html).toContain("/portal/northline");
  });

  it("keeps the shared directory framing for non-UofT tenants", () => {
    const html = renderToStaticMarkup(createElement(BfnNetworkDirectory, {
      data: {
        ...data,
        tenant: {
          ...data.tenant,
          slug: "new-harbour-accelerator",
          name: "New Harbour Accelerator",
          productPresetKey: "generic_accelerator",
          publicRouteStyle: "tenant_slug",
        },
      },
      initialQuery: "",
      initialMatches,
    }));

    expect(html).toContain("Directory");
    expect(html).toContain("New Harbour Accelerator");
    expect(html).not.toContain("U of T");
    expect(html).toContain("All members");
  });

  it("shows save controls in the operator-shell directory view", () => {
    const html = renderToStaticMarkup(createElement(BfnNetworkDirectory, {
      data,
      initialQuery: "climate founders",
      initialMatches,
      showSurfaceNav: false,
    }));

    expect(html).toContain("Save search");
  });

  it("hides portal CTAs for founders who cannot open other member portals", () => {
    const html = renderToStaticMarkup(createElement(BfnNetworkDirectory, {
      data,
      initialQuery: "",
      initialMatches,
      accessiblePortalSlugs: ["northline"],
    }));

    expect(html).toContain("/portal/northline");
    expect(html).not.toContain("/portal/westbridge");
  });
});
