import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { AcceleratorPortfolioAssistantLedgerEntry } from "./portfolio-assistant-types";
import { buildAcceleratorQuestionnaireContext } from "./questionnaire-context";

function truncateLedgerNote(value: string | null, max = 220) {
  const note = value?.trim() ?? "";
  if (note.length === 0) return null;
  if (note.length <= max) return note;
  return `${note.slice(0, max).trimEnd()}...`;
}

function buildLedgerKindLabel(kind: AcceleratorPortfolioAssistantLedgerEntry["kind"]) {
  switch (kind) {
    case "document":
      return "Document";
    case "context":
      return "Context";
    case "update":
      return "Update";
    default:
      return "Text";
  }
}

function buildLedgerScopeLabel(scope: AcceleratorPortfolioAssistantLedgerEntry["visibilityScope"]) {
  switch (scope) {
    case "private_to_pathwai":
      return "Private to Pathwai";
    case "ai_only":
      return "AI only";
    default:
      return "Publishable to portal";
  }
}

function buildLedgerStatusLabel(entry: AcceleratorPortfolioAssistantLedgerEntry) {
  if (entry.visibilityScope !== "publishable_to_portal") {
    if (entry.proposalStatus === "rejected") return "Rejected";
    if (entry.proposalStatus === "reverted") return "Reverted";
    return "Saved";
  }

  switch (entry.proposalStatus) {
    case "confirmed":
      return "Confirmed";
    case "edited":
      return "Edited";
    case "rejected":
      return "Rejected";
    case "reverted":
      return "Reverted";
    case "proposed":
      return "Review pending";
    default:
      return "Captured";
  }
}

function buildFounderContextLedgerSummary(dataPack: AcceleratorDataPack) {
  return (dataPack.contextLedger ?? []).length > 0
    ? [
        "These are recent founder-submitted notes from the add-content flow. Treat `AI only` and `Private to Pathwai` items as internal reasoning context, not public profile facts.",
        ...(dataPack.contextLedger ?? []).slice(0, 6).map((entry, index) => (
          [
            `${index + 1}. ${buildLedgerKindLabel(entry.kind)} · ${buildLedgerScopeLabel(entry.visibilityScope)} · ${buildLedgerStatusLabel(entry)}`,
            `Created at: ${entry.createdAt}`,
            entry.widgetLabel ? `Target widget: ${entry.widgetLabel}` : null,
            entry.note ? `Note: ${truncateLedgerNote(entry.note)}` : null,
            entry.proposalSummary ? `Proposal summary: ${entry.proposalSummary}` : null,
            entry.proposedFields.length > 0 ? `Proposed fields: ${entry.proposedFields.join("; ")}` : null,
            entry.fileRef ? `Attachment ref: ${entry.fileRef}` : null,
            entry.blockStream ? `Block stream: ${entry.blockStream.streamKind} v${entry.blockStream.version} head ${entry.blockStream.headHash ?? "none"}` : null,
            ...(entry.blockStream?.lines ?? []).slice(0, 3),
          ].filter(Boolean).join("\n")
        )),
      ].join("\n\n")
    : "";
}

function buildConflictMarkerSummary(dataPack: AcceleratorDataPack) {
  const markers = dataPack.conflictMarkers ?? [];
  if (markers.length === 0) {
    return "";
  }

  return [
    "These founder-visible fields were updated after a founder-authored value already existed. Treat them as explicit override markers, not silent founder edits.",
    ...markers.slice(0, 6).map((marker, index) => (
      [
        `${index + 1}. ${marker.fieldLabel}${marker.widgetLabel ? ` · ${marker.widgetLabel}` : ""}`,
        "Status: Operator override",
        `Current source: ${marker.currentSourceLabel}`,
        marker.updatedAt ? `Updated at: ${marker.updatedAt}` : null,
        `Canonical path: ${marker.canonicalPath}`,
      ].filter(Boolean).join("\n")
    )),
  ].join("\n\n");
}

export function buildAcceleratorPortfolioLedgerContext(dataPack: AcceleratorDataPack) {
  return buildFounderContextLedgerSummary(dataPack) || "No recent founder add-content submissions captured.";
}

export function buildAcceleratorPortfolioPacketContext(
  dataPack: AcceleratorDataPack,
  options?: {
    includeLedger?: boolean;
  },
) {
  const founder = [
    `Founder: ${dataPack.founder.name ?? "Unknown"}`,
    dataPack.founder.role ? `Role: ${dataPack.founder.role}` : null,
    dataPack.founder.location ? `Location: ${dataPack.founder.location}` : null,
    dataPack.founder.bio ? `Bio: ${dataPack.founder.bio}` : null,
    dataPack.founder.link ? `Primary link: ${dataPack.founder.link}` : null,
  ].filter(Boolean).join("\n");

  const startup = [
    `Startup: ${dataPack.startup.name}`,
    dataPack.startup.companyName ? `Company: ${dataPack.startup.companyName}` : null,
    dataPack.startup.stage ? `Stage: ${dataPack.startup.stage}` : null,
    dataPack.startup.market ? `Market: ${dataPack.startup.market}` : null,
    dataPack.startup.location ? `Startup location: ${dataPack.startup.location}` : null,
    dataPack.startup.teamSize ? `Team size: ${dataPack.startup.teamSize}` : null,
    dataPack.startup.oneLiner ? `One-liner: ${dataPack.startup.oneLiner}` : null,
    dataPack.startup.overview ? `Overview: ${dataPack.startup.overview}` : null,
    dataPack.startup.problem ? `Problem: ${dataPack.startup.problem}` : null,
    dataPack.startup.solution ? `Solution: ${dataPack.startup.solution}` : null,
    dataPack.startup.businessModel ? `Business model: ${dataPack.startup.businessModel}` : null,
    dataPack.startup.industries.length > 0 ? `Industries: ${dataPack.startup.industries.join(", ")}` : null,
    dataPack.startup.website ? `Website: ${dataPack.startup.website}` : null,
    dataPack.startup.demoUrl ? `Demo URL: ${dataPack.startup.demoUrl}` : null,
    dataPack.startup.vision ? `Vision: ${dataPack.startup.vision}` : null,
  ].filter(Boolean).join("\n");

  const traction = [
    dataPack.traction.summary ? `Traction summary: ${dataPack.traction.summary}` : null,
    dataPack.traction.revenueStatus ? `Revenue status: ${dataPack.traction.revenueStatus}` : null,
    dataPack.traction.metrics.length > 0
      ? `Metrics: ${dataPack.traction.metrics.map((metric) => `${metric.label}: ${metric.value}${metric.context ? ` (${metric.context})` : ""}`).join("; ")}`
      : null,
  ].filter(Boolean).join("\n");

  const program = [
    dataPack.program.cohort ? `Cohort: ${dataPack.program.cohort}` : null,
    dataPack.program.goals.length > 0 ? `Program goals: ${dataPack.program.goals.join("; ")}` : null,
    dataPack.program.milestones.length > 0 ? `Milestones: ${dataPack.program.milestones.join("; ")}` : null,
    dataPack.program.challenges ? `Current challenges: ${dataPack.program.challenges}` : null,
    dataPack.program.successDefinition ? `Success definition: ${dataPack.program.successDefinition}` : null,
    dataPack.program.expectations ? `Expectations: ${dataPack.program.expectations}` : null,
  ].filter(Boolean).join("\n");

  const networking = [
    dataPack.networking.openTo.length > 0 ? `Open to: ${dataPack.networking.openTo.join(", ")}` : null,
    dataPack.networking.supportAreas.length > 0 ? `Support areas: ${dataPack.networking.supportAreas.join(", ")}` : null,
    dataPack.networking.supportQuestions.length > 0 ? `Support questions: ${dataPack.networking.supportQuestions.join("; ")}` : null,
    dataPack.networking.mentorExpertise.length > 0 ? `Mentor expertise sought: ${dataPack.networking.mentorExpertise.join(", ")}` : null,
    dataPack.networking.strengths.length > 0 ? `Strengths: ${dataPack.networking.strengths.join(", ")}` : null,
    dataPack.networking.growthAreas.length > 0 ? `Growth areas: ${dataPack.networking.growthAreas.join(", ")}` : null,
    dataPack.networking.qualitiesSought.length > 0 ? `Qualities sought: ${dataPack.networking.qualitiesSought.join(", ")}` : null,
    dataPack.networking.qualitiesContext ? `Qualities context: ${dataPack.networking.qualitiesContext}` : null,
    dataPack.networking.personalDevelopmentGoals.length > 0 ? `Personal development goals: ${dataPack.networking.personalDevelopmentGoals.join(", ")}` : null,
    dataPack.networking.currentTools.length > 0 ? `Current tools: ${dataPack.networking.currentTools.join(", ")}` : null,
  ].filter(Boolean).join("\n");

  const team = [
    dataPack.team.members.length > 0
      ? `Team members: ${dataPack.team.members.map((member) => `${member.name} (${member.role})`).join("; ")}`
      : null,
    dataPack.team.advisors.length > 0
      ? `Advisors: ${dataPack.team.advisors.map((advisor) => `${advisor.name} (${advisor.role})`).join("; ")}`
      : null,
  ].filter(Boolean).join("\n");

  const assets = [
    dataPack.documents.deck
      ? `Deck: ${dataPack.documents.deck.label}${dataPack.documents.deck.description ? ` — ${dataPack.documents.deck.description}` : ""}${dataPack.documents.deck.href ? ` (${dataPack.documents.deck.href})` : ""}`
      : null,
    dataPack.documents.resources.length > 0
      ? `Resources: ${dataPack.documents.resources.map((resource) => `${resource.label}${resource.description ? ` — ${resource.description}` : ""}${resource.href ? ` (${resource.href})` : ""}`).join("; ")}`
      : null,
  ].filter(Boolean).join("\n");
  const includeLedger = options?.includeLedger ?? true;
  const founderContextLedger = includeLedger
    ? buildAcceleratorPortfolioLedgerContext(dataPack)
    : "";
  const conflictMarkerSummary = buildConflictMarkerSummary(dataPack);
  const questionnaireContext = buildAcceleratorQuestionnaireContext(dataPack);

  return [
    "[Founder]",
    founder,
    "",
    "[Startup]",
    startup,
    "",
    "[Pitch and Traction]",
    [dataPack.pitch.summary ? `Pitch summary: ${dataPack.pitch.summary}` : null, dataPack.pitch.ask ? `Current ask: ${dataPack.pitch.ask}` : null, dataPack.pitch.deckSummary ? `Deck summary: ${dataPack.pitch.deckSummary}` : null, traction].filter(Boolean).join("\n"),
    "",
    "[Program]",
    program,
    "",
    "[Networking]",
    networking,
    "",
    "[Team]",
    team || "No extra team notes.",
    ...(includeLedger ? ["", "[Founder Context Ledger]", founderContextLedger] : []),
    ...(questionnaireContext ? ["", "[Questionnaire Answers]", questionnaireContext] : []),
    ...(conflictMarkerSummary ? ["", "[Conflict Markers]", conflictMarkerSummary] : []),
    "",
    "[Assets]",
    assets || "No public assets listed.",
  ].join("\n").trim();
}
