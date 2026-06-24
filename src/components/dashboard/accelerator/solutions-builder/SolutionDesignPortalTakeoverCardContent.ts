import { buildPortalWidgetCompactDraft } from "./SolutionDesignPortalWidgetRegistry";
import { memberFacingLabel, sampleText } from "./SolutionDesignPortalTakeoverSamples";
import type { ReadyDesignData } from "./questionnaire/SolutionDesignWorkspaceState";

type PreviewBlock = ReadyDesignData["builder"]["previewBlocks"][number];
export type PreviewTokenValues = Record<string, string>;

export function portalCardContent(
  block: PreviewBlock,
  model: ReturnType<typeof buildPortalWidgetCompactDraft>,
  tokenValues: PreviewTokenValues,
) {
  const key = `${block.widgetId} ${block.title}`.toLowerCase();
  if (key.includes("founder")) {
    const name = tokenValues["datapack.member.displayName"] ?? "Amara Okafor";
    const company = tokenValues["datapack.startup.name"] ?? "Kina Health";
    return {
      body: sampleText(model.body ?? "", tokenValues),
      label: "Founder snapshot",
      rows: [],
      title: sampleText(model.headline ?? `${name} · ${company}`, tokenValues),
    };
  }
  if (key.includes("metric") || key.includes("venture")) {
    return {
      body: "A quick read on the company stage and market position.",
      label: "Venture",
      rows: [
        { label: "Company", value: tokenValues["datapack.startup.name"] ?? "Kina Health" },
        { label: "Category", value: tokenValues["datapack.startup.industry"] ?? "Healthtech" },
        { label: "Focus", value: tokenValues["datapack.startup.oneLiner"] ?? "AI intake tools" },
      ],
      title: tokenValues["datapack.startup.stage"]
        ? `${tokenValues["datapack.startup.stage"]} stage`
        : "Seed stage",
    };
  }
  if (key.includes("open")) {
    return {
      body: "Current asks and support opportunities for the member.",
      label: "Open to",
      rows: [
        { label: "Looking for", value: tokenValues["datapack.networking.openTo"] ?? "Mentors, pilots, investor intros" },
        { label: "Support ask", value: "Hospital innovation leads" },
        { label: "Next action", value: "Request intro" },
      ],
      title: "Mentors and pilot partners",
    };
  }
  if (key.includes("document")) {
    return {
      body: "Recent uploads ready for review.",
      label: "Documents",
      rows: [
        { label: "Pitch deck", value: `${tokenValues["datapack.startup.name"] ?? "Kina Health"} deck.pdf` },
        { label: "Resources", value: "Model and one-pager" },
        { label: "Deck status", value: "Reviewed today" },
      ],
      title: "Deck and diligence ready",
    };
  }
  if (key.includes("activity")) {
    return {
      body: "Latest movement across requests, uploads, and workspace edits.",
      label: "Activity",
      rows: [
        { label: "Recent activity", value: "3 updates this week" },
        { label: "Open requests", value: "2 open" },
        { label: "Last synced", value: "Today" },
      ],
      title: "3 updates this week",
    };
  }
  return {
    body: sampleText(model.body ?? block.caption ?? "", tokenValues),
    label: model.title,
    rows: model.rows.map((row) => ({ label: memberFacingLabel(row.label), value: sampleText(row.value, tokenValues) })),
    title: sampleText(model.value ?? model.caption ?? block.title, tokenValues),
  };
}
