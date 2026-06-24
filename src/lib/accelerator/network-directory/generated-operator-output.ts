import type { AcceleratorNetworkDirectoryProfile } from "./types";

export function buildGeneratedDirectoryAiContext(args: {
  generatedAt?: string | null;
  profiles: readonly AcceleratorNetworkDirectoryProfile[];
  tenantName: string;
}) {
  const profileLines = args.profiles.map((profile, index) => {
    const details = [
      `name: ${profile.founderName}`,
      `company: ${profile.startupName}`,
      profile.founderRole ? `role: ${profile.founderRole}` : null,
      profile.stage ? `stage: ${profile.stage}` : null,
      profile.founderLocation ? `location: ${profile.founderLocation}` : null,
      profile.headline ? `headline: ${profile.headline}` : null,
      profile.openTo.length ? `open_to: ${profile.openTo.join(", ")}` : null,
      profile.supportAreas.length ? `support_areas: ${profile.supportAreas.join(", ")}` : null,
      profile.expertiseOffered.length ? `expertise: ${profile.expertiseOffered.join(", ")}` : null,
      profile.links.length ? `links: ${profile.links.map((link) => `${link.label} ${link.href}`).join("; ")}` : null,
    ].filter(Boolean);
    return `${index + 1}. ${details.join(" | ")}`;
  });

  return [
    `Tenant: ${args.tenantName}`,
    args.generatedAt ? `Generated artifact timestamp: ${args.generatedAt}` : null,
    `Directory profile count: ${args.profiles.length}`,
    "",
    "Profiles:",
    ...profileLines,
  ].filter((line): line is string => line !== null).join("\n");
}

export function buildGeneratedDirectoryProfileBriefMarkdown(args: {
  generatedAt?: string | null;
  profile: AcceleratorNetworkDirectoryProfile;
  tenantName: string;
}) {
  const profile = args.profile;
  const lines = [
    `# ${profile.startupName}`,
    "",
    `Founder: ${profile.founderName}`,
    profile.founderRole ? `Role: ${profile.founderRole}` : null,
    profile.stage ? `Stage: ${profile.stage}` : null,
    profile.founderLocation ? `Location: ${profile.founderLocation}` : null,
    "",
    "## Directory brief",
    profile.headline ?? profile.founderBio ?? "No generated headline is available for this profile.",
    "",
    "## Looking for",
    formatList(profile.openTo),
    "",
    "## Can help with",
    formatList(uniqueStrings([
      ...profile.supportAreas,
      ...profile.expertiseOffered,
      ...profile.mentorExpertise,
    ])),
    "",
    "## Tags",
    formatList(uniqueStrings([
      ...profile.industries,
      ...profile.strengths,
      ...profile.peerTopics,
    ])),
    "",
    "## Connection links",
    formatLinks(profile.links),
    "",
    "## Generation",
    `Tenant: ${args.tenantName}`,
    args.generatedAt ? `Generated artifact timestamp: ${args.generatedAt}` : null,
  ].filter((line): line is string => line !== null);

  return `${lines.join("\n")}\n`;
}

export function slugifyGeneratedDirectoryFilename(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "directory-profile";
}

function formatList(values: readonly string[]) {
  const cleaned = uniqueStrings(values);
  if (!cleaned.length) return "No generated values yet.";
  return cleaned.map((value) => `- ${value}`).join("\n");
}

function formatLinks(links: AcceleratorNetworkDirectoryProfile["links"]) {
  if (!links.length) return "No connection links are present on this generated profile.";
  return links.map((link) => `- ${link.label}: ${link.href}`).join("\n");
}

function uniqueStrings(values: readonly string[]) {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))];
}
