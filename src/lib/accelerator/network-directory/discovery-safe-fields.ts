import type { AcceleratorNetworkDirectoryProfile } from "./types";

export type AcceleratorNetworkDirectoryDiscoverableField = {
  label: string;
  values: string[];
  lexicalWeight: number;
  semanticWeight: number;
  reasonPrefix: string;
};

export type AcceleratorNetworkDirectoryDiscoverableProjection = {
  primaryTexts: string[];
  fields: AcceleratorNetworkDirectoryDiscoverableField[];
};

export function buildAcceleratorNetworkDirectoryDiscoverableProjection(
  profile: AcceleratorNetworkDirectoryProfile,
): AcceleratorNetworkDirectoryDiscoverableProjection {
  return {
    primaryTexts: [
      profile.founderName,
      profile.startupName,
      profile.headline ?? "",
      profile.founderBio ?? "",
    ].filter(Boolean),
    fields: [
      {
        label: "identity",
        values: [profile.founderName, profile.startupName].filter(Boolean),
        lexicalWeight: 20,
        semanticWeight: 18,
        reasonPrefix: "Name or startup match",
      },
      {
        label: "headline",
        values: [profile.headline, profile.founderBio].filter(Boolean) as string[],
        lexicalWeight: 14,
        semanticWeight: 16,
        reasonPrefix: "Profile context",
      },
      {
        label: "industry",
        values: profile.industries,
        lexicalWeight: 12,
        semanticWeight: 14,
        reasonPrefix: "Industry overlap",
      },
      {
        label: "open_to",
        values: profile.openTo,
        lexicalWeight: 12,
        semanticWeight: 10,
        reasonPrefix: "Open to",
      },
      {
        label: "expertise",
        values: profile.expertiseOffered,
        lexicalWeight: 12,
        semanticWeight: 14,
        reasonPrefix: "Offers help on",
      },
      {
        label: "support",
        values: profile.supportAreas,
        lexicalWeight: 10,
        semanticWeight: 12,
        reasonPrefix: "Currently seeking help on",
      },
      {
        label: "mentor",
        values: profile.mentorExpertise,
        lexicalWeight: 10,
        semanticWeight: 11,
        reasonPrefix: "Mentor fit",
      },
      {
        label: "peer_topics",
        values: profile.peerTopics,
        lexicalWeight: 9,
        semanticWeight: 10,
        reasonPrefix: "Open to peer conversation on",
      },
      {
        label: "strengths",
        values: profile.strengths,
        lexicalWeight: 8,
        semanticWeight: 9,
        reasonPrefix: "Founder strengths",
      },
      {
        label: "growth",
        values: profile.growthAreas,
        lexicalWeight: 7,
        semanticWeight: 9,
        reasonPrefix: "Growth area",
      },
      {
        label: "goals",
        values: profile.goals,
        lexicalWeight: 7,
        semanticWeight: 8,
        reasonPrefix: "Program goal",
      },
      {
        label: "qualities",
        values: profile.qualitiesSought,
        lexicalWeight: 6,
        semanticWeight: 7,
        reasonPrefix: "Looking for collaborators with",
      },
      {
        label: "tools",
        values: profile.currentTools,
        lexicalWeight: 5,
        semanticWeight: 5,
        reasonPrefix: "Current tools",
      },
      {
        label: "stage",
        values: [profile.stage].filter(Boolean) as string[],
        lexicalWeight: 5,
        semanticWeight: 5,
        reasonPrefix: "Stage",
      },
      {
        label: "cohort",
        values: [profile.cohort].filter(Boolean) as string[],
        lexicalWeight: 4,
        semanticWeight: 3,
        reasonPrefix: "Cohort",
      },
      {
        label: "location",
        values: [profile.founderLocation].filter(Boolean) as string[],
        lexicalWeight: 3,
        semanticWeight: 3,
        reasonPrefix: "Location",
      },
    ],
  };
}
