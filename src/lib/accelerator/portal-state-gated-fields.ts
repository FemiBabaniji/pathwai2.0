export type AcceleratorPortalStateAccessField = {
  canonicalPath: string;
  dataPackPath: string;
  emptyValue: unknown;
  packetSection: string;
  packetKeys: readonly string[];
};

export const GATED_ACCELERATOR_PORTAL_FIELDS: readonly AcceleratorPortalStateAccessField[] = [
  {
    canonicalPath: "contact.email",
    dataPackPath: "founder.email",
    emptyValue: null,
    packetSection: "founder",
    packetKeys: ["email"],
  },
  {
    canonicalPath: "contact.phone",
    dataPackPath: "founder.phone",
    emptyValue: null,
    packetSection: "founder",
    packetKeys: ["phone"],
  },
  {
    canonicalPath: "contact.scheduleUrl",
    dataPackPath: "startup.demoUrl",
    emptyValue: null,
    packetSection: "startup",
    packetKeys: ["demoUrl", "demo_url"],
  },
  {
    canonicalPath: "venture.revenueStatus",
    dataPackPath: "traction.revenueStatus",
    emptyValue: null,
    packetSection: "traction",
    packetKeys: ["revenueStatus", "revenue_status"],
  },
  {
    canonicalPath: "venture.vision",
    dataPackPath: "startup.vision",
    emptyValue: null,
    packetSection: "startup",
    packetKeys: ["vision", "mission"],
  },
  {
    canonicalPath: "venture.incorporated",
    dataPackPath: "startup.incorporated",
    emptyValue: null,
    packetSection: "startup",
    packetKeys: ["incorporated"],
  },
  {
    canonicalPath: "fundraising.externalFunding",
    dataPackPath: "startup.externalFunding",
    emptyValue: null,
    packetSection: "startup",
    packetKeys: ["externalFunding", "external_funding"],
  },
  {
    canonicalPath: "program.challenges",
    dataPackPath: "program.challenges",
    emptyValue: null,
    packetSection: "program",
    packetKeys: ["challenges"],
  },
  {
    canonicalPath: "program.successDefinition",
    dataPackPath: "program.successDefinition",
    emptyValue: null,
    packetSection: "program",
    packetKeys: ["successDefinition", "success_definition"],
  },
  {
    canonicalPath: "program.expectations",
    dataPackPath: "program.expectations",
    emptyValue: null,
    packetSection: "program",
    packetKeys: ["expectations"],
  },
  {
    canonicalPath: "networkIntent.supportQuestions",
    dataPackPath: "networking.supportQuestions",
    emptyValue: [],
    packetSection: "networking",
    packetKeys: ["supportQuestions", "support_questions"],
  },
  {
    canonicalPath: "networkIntent.expertiseOffered",
    dataPackPath: "networking.expertiseOffered",
    emptyValue: [],
    packetSection: "networking",
    packetKeys: ["expertiseOffered", "expertise_offered"],
  },
  {
    canonicalPath: "networkIntent.peerTopics",
    dataPackPath: "networking.peerTopics",
    emptyValue: [],
    packetSection: "networking",
    packetKeys: ["peerTopics", "peer_topics"],
  },
  {
    canonicalPath: "networkIntent.currentTools",
    dataPackPath: "networking.currentTools",
    emptyValue: [],
    packetSection: "networking",
    packetKeys: ["currentTools", "current_tools"],
  },
  {
    canonicalPath: "networkIntent.resourceGaps",
    dataPackPath: "networking.resourceGaps",
    emptyValue: null,
    packetSection: "networking",
    packetKeys: ["resourceGaps", "resource_gaps"],
  },
  {
    canonicalPath: "networkIntent.biggestHurdle",
    dataPackPath: "networking.biggestHurdle",
    emptyValue: null,
    packetSection: "networking",
    packetKeys: ["biggestHurdle", "biggest_hurdle"],
  },
  {
    canonicalPath: "networkIntent.learningPreference",
    dataPackPath: "networking.learningPreference",
    emptyValue: null,
    packetSection: "networking",
    packetKeys: ["learningPreference", "learning_preference"],
  },
  {
    canonicalPath: "networkIntent.giveHelpStyle",
    dataPackPath: "networking.giveHelpStyle",
    emptyValue: null,
    packetSection: "networking",
    packetKeys: ["giveHelpStyle", "give_help_style"],
  },
  {
    canonicalPath: "networkIntent.workingStyle",
    dataPackPath: "networking.workingStyle",
    emptyValue: null,
    packetSection: "networking",
    packetKeys: ["workingStyle", "working_style"],
  },
  {
    canonicalPath: "networkIntent.feedbackApproach",
    dataPackPath: "networking.feedbackApproach",
    emptyValue: null,
    packetSection: "networking",
    packetKeys: ["feedbackApproach", "feedback_approach"],
  },
] as const satisfies readonly AcceleratorPortalStateAccessField[];

export function findAcceleratorPortalStateAccessFieldByCanonicalPath(
  canonicalPath: string,
) {
  return GATED_ACCELERATOR_PORTAL_FIELDS.find((field) => field.canonicalPath === canonicalPath) ?? null;
}

export function findAcceleratorPortalStateAccessFieldByPacketField(args: {
  section: string;
  key: string;
}) {
  return GATED_ACCELERATOR_PORTAL_FIELDS.find((field) => (
    field.packetSection === args.section
    && field.packetKeys.includes(args.key)
  )) ?? null;
}
