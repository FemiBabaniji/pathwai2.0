import type { PortfolioMutationSource } from "@/lib/accelerator/portfolio/schema";
import { buildPortfolioWidgetQualitySummary } from "@/lib/accelerator/portfolio/quality-signals";

export function buildFounderSnapshotQuality(args: {
  bio: string | null;
  strengths: readonly string[];
  growthAreas: readonly string[];
  sources: {
    bio: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    strengths: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    growthAreas: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
  };
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "founder_snapshot",
    fields: [
      {
        label: "Founder story",
        present: Boolean(args.bio),
        missingSeverity: "high",
        reason: "Your founder story is still too thin to anchor the profile.",
        suggestedAction: "Add a short bio that explains your background and why you are building this company.",
      },
      {
        label: "Strengths",
        present: args.strengths.length > 0,
        missingSeverity: "medium",
        reason: "This snapshot does not yet show what you are already strong at.",
        suggestedAction: "Add a few founder strengths so peers and operators know where you can lead or help.",
      },
      {
        label: "Growth areas",
        present: args.growthAreas.length > 0,
        missingSeverity: "medium",
        reason: "The profile does not yet show where support would be most useful.",
        suggestedAction: "Name one or two growth edges so introductions and coaching stay targeted.",
      },
    ],
    sources: [args.sources.bio, args.sources.strengths, args.sources.growthAreas],
    staleReason: "This founder snapshot still looks like intake-era context.",
    staleAction: "Refresh it with a recent win or sharper founder positioning.",
    lowConfidenceReason: "The snapshot needs another confirming detail before it feels high-signal.",
    lowConfidenceAction: "Add either strengths or growth areas so the story is easier to trust at a glance.",
  });
}

export function buildVentureSummaryQuality(args: {
  oneLiner: string | null;
  hasDedicatedPitch: boolean;
  industries: readonly string[];
  businessModel: string | null;
  stage: string | null;
  revenueStatus: string | null;
  sources: {
    oneLiner: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    industries: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    businessModel: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    stage: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    revenueStatus: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
  };
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "venture_summary",
    fields: [
      {
        label: "Venture pitch",
        present: args.hasDedicatedPitch,
        missingSeverity: "high",
        reason: "The venture still needs a crisp one-line pitch.",
        suggestedAction: "Add a short explanation of what the company does and who it serves.",
      },
      {
        label: "Industry tags",
        present: args.industries.length > 0,
        missingSeverity: "medium",
        reason: "Search and discovery are weaker without clear industry tags.",
        suggestedAction: "Add the industries or themes that best describe the company.",
      },
      {
        label: "Business model",
        present: Boolean(args.businessModel),
        missingSeverity: "medium",
        reason: "People cannot quickly tell how the company makes money yet.",
        suggestedAction: "Add a plain-language business model so warm intros have more context.",
      },
      {
        label: "Stage and revenue",
        present: Boolean(args.stage) && Boolean(args.revenueStatus),
        missingSeverity: "low",
        reason: "Stage and revenue context are still incomplete.",
        suggestedAction: "Fill in the current stage and revenue status to sharpen investor and mentor matching.",
      },
    ],
    sources: [
      args.sources.oneLiner,
      args.sources.industries,
      args.sources.businessModel,
      args.sources.stage,
      args.sources.revenueStatus,
    ],
    staleReason: "This venture summary has not been refreshed beyond intake yet.",
    staleAction: "Update it with sharper positioning or the latest traction context.",
    lowConfidenceReason: "The venture story still needs another concrete detail to feel credible.",
    lowConfidenceAction: "Add either industry or business-model detail so the summary carries more weight.",
  });
}

export function buildOpenToQuality(args: {
  openTo: readonly string[];
  supportAreas: readonly string[];
  supportQuestions: readonly string[];
  mentorExpertise: readonly string[];
  qualitiesSought: readonly string[];
  sources: {
    openTo: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    supportAreas: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    supportQuestions: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    mentorExpertise: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
    qualitiesSought: { source: PortfolioMutationSource; updatedAt: string | null; confidence?: number | null };
  };
}) {
  return buildPortfolioWidgetQualitySummary({
    widgetId: "open_to",
    fields: [
      {
        label: "Open-to signals",
        present: args.openTo.length > 0,
        missingSeverity: "high",
        reason: "The profile does not yet say what connections you are open to.",
        suggestedAction: "Choose the introductions or relationships you want most right now.",
      },
      {
        label: "Support areas",
        present: args.supportAreas.length > 0,
        missingSeverity: "medium",
        reason: "Potential helpers still cannot see where you need support.",
        suggestedAction: "Add the support areas that would move the company forward fastest.",
      },
      {
        label: "Specific asks",
        present: args.supportQuestions.length > 0 || args.mentorExpertise.length > 0,
        missingSeverity: "medium",
        reason: "Your networking intent still lacks enough specifics to guide a warm introduction.",
        suggestedAction: "Add a support question or mentor-expertise request so outreach can be more precise.",
      },
      {
        label: "Preferred people",
        present: args.qualitiesSought.length > 0,
        missingSeverity: "low",
        reason: "The profile does not yet describe the qualities you value in potential connections.",
        suggestedAction: "Name a few qualities you are looking for so matching can stay aligned.",
      },
    ],
    sources: [
      args.sources.openTo,
      args.sources.supportAreas,
      args.sources.supportQuestions,
      args.sources.mentorExpertise,
      args.sources.qualitiesSought,
    ],
    staleReason: "Your networking intent still reflects the original intake snapshot.",
    staleAction: "Refresh it if the kinds of intros you want have changed.",
    lowConfidenceReason: "Networking intent is still too sparse to produce consistently relevant matches.",
    lowConfidenceAction: "Add one more concrete ask so the system can guide better introductions.",
  });
}
