export const FOUNDER_OPEN_TO_OPTIONS = [
  "Co-founder",
  "Investors",
  "Brand Partners",
  "Mentorship",
] as const;

export type FounderOpenToOption = (typeof FOUNDER_OPEN_TO_OPTIONS)[number];

export function defaultFounderOpenToDescription(option: string) {
  switch (option) {
    case "Co-founder":
      return "Technical or operating co-founder support to strengthen the next phase of growth.";
    case "Investors":
      return "Pre-seed and seed-stage investors aligned with the mission and market.";
    case "Brand Partners":
      return "Values-aligned brands for pilots, collaborations, and community partnerships.";
    case "Mentorship":
      return "Experienced founders and operators for strategic guidance and accountability.";
    default:
      return "Open to aligned introductions and collaborative conversations.";
  }
}
