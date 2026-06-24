const sampleTokenValues: Record<string, string> = {
  "datapack.founder.bio": "Founder building patient navigation tools for community clinics.",
  "datapack.founder.education[0].degree": "MSc Health Informatics",
  "datapack.founder.education[0].school": "University of Toronto",
  "datapack.founder.education[1].degree": "Product Leadership",
  "datapack.founder.education[1].school": "Creative Destruction Lab",
  "datapack.founder.experience[0].role": "Founder",
  "datapack.founder.experience[0].summary": "Leading product and clinical partnerships at Kina Health.",
  "datapack.founder.experience[1].role": "Product lead",
  "datapack.founder.experience[1].summary": "Built intake workflows for community care teams.",
  "datapack.founder.experience[2].role": "Research fellow",
  "datapack.founder.experience[2].summary": "Studied patient navigation gaps in urban clinics.",
  "datapack.founder.expertise[0]": "Product strategy",
  "datapack.founder.expertise[1]": "B2B sales",
  "datapack.founder.capitalRaised": "$1.2M",
  "datapack.founder.venturesCount": "2 ventures",
  "datapack.founder.yearsExp": "8 years",
  "datapack.member.displayName": "Amara Okafor",
  "datapack.member.email": "amara@kina.health",
  "datapack.member.firstName": "Amara",
  "datapack.member.initials": "AO",
  "datapack.member.linkedin": "linkedin.com/in/amaraokafor",
  "datapack.member.location": "Toronto",
  "datapack.member.role": "Founder",
  "datapack.networking.growthAreas": "Fundraising, hiring",
  "datapack.networking.openTo": "Mentors, pilots, investor intros",
  "datapack.networking.strengths": "Clinical workflows, partnerships",
  "datapack.networking.supportQuestions": "Warm intros to hospital innovation leads",
  "datapack.startup.industry": "Healthtech",
  "datapack.startup.industries": "Healthtech, care navigation",
  "datapack.startup.name": "Kina Health",
  "datapack.startup.oneLiner": "AI intake tools for underserved clinics.",
  "datapack.startup.stage": "Seed",
  "datapack.startup.website": "kina.health",
  "projection.updatedAt": "Updated today",
  "workflow.documents.deck": "Kina Health deck.pdf",
  "workflow.documents.resources": "Financial model, one-pager",
  "workflow.meta.latestActivity": "3 updates this week",
  "workflow.open_to_connection_request": "Request intro",
  "workflow.pitch.deckSummary": "Deck reviewed",
  "workflow.requests.open": "2 open",
};

export function sampleText(value: string | undefined, overrides?: Record<string, string>) {
  const input = value ?? "";
  if (input.trim() === "{}") return sampleTokenValue("datapack.member.initials", overrides);
  return input
    .replace(/\{\{([^{}]+)\}\}/g, (_match, token: string) => sampleTokenValue(token, overrides))
    .replace(/\{([^{}]+)\}/g, (_match, token: string) => sampleTokenValue(token, overrides));
}

export function memberFacingLabel(label: string) {
  const normalized = label.toLowerCase();
  if (normalized === "primary") return "Primary file";
  if (normalized.startsWith("field")) return "Detail";
  if (normalized === "projection") return "Last synced";
  if (normalized === "portal events") return "Recent activity";
  return label;
}

function sampleTokenValue(token: string, overrides?: Record<string, string>) {
  if (overrides?.[token]) return overrides[token];
  return sampleTokenValues[token] ?? humanizeToken(token);
}

function humanizeToken(token: string) {
  const leaf = token.split(".").at(-1)?.replace(/\[\d+\]/g, "") ?? "Value";
  return leaf.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ");
}
