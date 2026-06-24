import type { AcceleratorDataPack } from "@/lib/accelerator/packet/types";
import type { DiscordAgentScope } from "@/lib/accelerator/discord-agent/prompt";

function readFirst(values: readonly string[]) {
  return values.find((value) => typeof value === "string" && value.trim().length > 0) ?? null;
}

function buildTractionLine(dataPack: AcceleratorDataPack) {
  const metric = dataPack.traction.metrics[0] ?? null;
  if (metric) {
    return `${metric.label}: ${metric.value}${metric.context ? ` (${metric.context})` : ""}`.trim();
  }

  return dataPack.traction.summary
    ?? dataPack.startup.oneLiner
    ?? dataPack.startup.overview
    ?? dataPack.pitch.summary
    ?? "The current profile still needs a sharper proof point.";
}

export function buildDiscordFounderSummaryAnswer(dataPack: AcceleratorDataPack) {
  const founderName = dataPack.founder.name ?? "This founder";
  const founderRole = dataPack.founder.role ?? "Founder";
  const startupName = dataPack.startup.name || "this startup";
  const oneLiner = dataPack.startup.oneLiner
    ?? dataPack.startup.overview
    ?? dataPack.pitch.summary
    ?? "The current profile does not include a one-line summary yet.";
  const currentFocus = dataPack.program.challenges
    ?? readFirst(dataPack.networking.supportQuestions)
    ?? dataPack.networking.biggestHurdle
    ?? readFirst(dataPack.networking.supportAreas)
    ?? null;

  return [
    `${founderName} is the ${founderRole} at ${startupName}.`,
    oneLiner,
    `Proof: ${buildTractionLine(dataPack)}`,
    currentFocus ? `Current focus: ${currentFocus}` : null,
  ].filter(Boolean).join("\n");
}

export function buildDiscordStartupHelpAnswer(dataPack: AcceleratorDataPack) {
  const startupName = dataPack.startup.name || "this startup";
  const focus = dataPack.program.challenges
    ?? readFirst(dataPack.networking.supportQuestions)
    ?? dataPack.networking.biggestHurdle
    ?? readFirst(dataPack.networking.supportAreas)
    ?? readFirst(dataPack.program.goals)
    ?? `sharpen the highest-leverage next move for ${startupName}`;
  const networkingLeverage = readFirst(dataPack.networking.openTo)
    ?? readFirst(dataPack.networking.supportAreas)
    ?? readFirst(dataPack.networking.mentorExpertise)
    ?? null;
  const nextMove = readFirst(dataPack.program.goals)
    ?? dataPack.pitch.ask
    ?? `turn ${focus.toLowerCase()} into a concrete 2-week milestone`;

  return [
    `Focus: ${focus}.`,
    `Why: ${buildTractionLine(dataPack)}`,
    networkingLeverage ? `Networking leverage: ask BFN for help around ${networkingLeverage}.` : null,
    `Next move: ${nextMove}`,
  ].filter(Boolean).join("\n");
}

export function buildDiscordCapabilityDisabledAnswer(args: {
  scope: DiscordAgentScope;
  dataPack: AcceleratorDataPack;
}) {
  if (args.scope === "startup_advice") {
    return buildDiscordStartupHelpAnswer(args.dataPack);
  }

  return buildDiscordFounderSummaryAnswer(args.dataPack);
}
