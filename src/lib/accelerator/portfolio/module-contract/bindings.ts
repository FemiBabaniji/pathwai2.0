import type { PortfolioWidgetSystemRegistration } from "../widget-system";
import { getAcceleratorPortfolioFieldMetadata } from "./field-metadata";
import type {
  AcceleratorPortfolioModuleFounderRequirement,
  AcceleratorPortfolioModuleInputBinding,
  AcceleratorPortfolioModuleOutputBinding,
  AcceleratorPortfolioModuleSeed,
} from "./types";

function buildBindingId(source: string, binding: string) {
  return `${source}:${binding}`;
}

function findSeedRequirement(
  seed: AcceleratorPortfolioModuleSeed,
  source: AcceleratorPortfolioModuleSeed["founderAsk"]["requirements"][number]["source"],
  key: string,
) {
  return seed.founderAsk.requirements.find((requirement) => requirement.source === source && requirement.key === key) ?? null;
}

function buildFounderRequirement(requirement: AcceleratorPortfolioModuleSeed["founderAsk"]["requirements"][number]) {
  const metadata = getAcceleratorPortfolioFieldMetadata(requirement.source, requirement.key);

  return {
    key: requirement.key,
    binding: requirement.key,
    label: metadata.label,
    description: metadata.description,
    inputKind: metadata.inputKind,
    required: requirement.required,
    validation: {
      ...metadata.validation,
      required: requirement.required,
    },
  } satisfies AcceleratorPortfolioModuleFounderRequirement;
}

function buildInputImportance(
  seed: AcceleratorPortfolioModuleSeed,
  source: "dataPacket" | "records" | "ledger",
  binding: string,
) {
  if (source === "ledger") {
    return "system";
  }

  if (source === "records") {
    return "derived";
  }

  const requirementSource = "dataPacket";
  const requirement = findSeedRequirement(seed, requirementSource, binding);
  if (!requirement) {
    return "derived";
  }

  return requirement.required ? "required" : "nice_to_have";
}

function buildInputBinding(
  source: "dataPacket" | "records" | "ledger",
  binding: string,
  seed: AcceleratorPortfolioModuleSeed,
) {
  const metadata = getAcceleratorPortfolioFieldMetadata(source, binding);
  const importance = buildInputImportance(seed, source, binding);

  return {
    id: buildBindingId(source, binding),
    binding,
    label: metadata.label,
    description: metadata.description,
    source,
    importance,
    valueType: metadata.valueType,
    validation: {
      ...metadata.validation,
      required: importance === "required",
    },
  } satisfies AcceleratorPortfolioModuleInputBinding;
}

function buildOutputBinding(
  source: "published" | "draft" | "controller" | "ledger" | "event",
  binding: string,
) {
  const metadata = source === "event"
    ? {
        label: binding,
        description: `Interaction event emitted when ${binding} fires.`,
        valueType: "event" as const,
        validation: { required: false },
      }
    : getAcceleratorPortfolioFieldMetadata(source, binding);

  return {
    id: buildBindingId(source, binding),
    binding,
    label: metadata.label,
    description: metadata.description,
    source,
    valueType: metadata.valueType,
    validation: metadata.validation,
  } satisfies AcceleratorPortfolioModuleOutputBinding;
}

export function buildAcceleratorPortfolioFounderRequirements(seed: AcceleratorPortfolioModuleSeed) {
  return seed.founderAsk.requirements.map(buildFounderRequirement);
}

export function buildAcceleratorPortfolioModuleInputs(
  registration: PortfolioWidgetSystemRegistration,
  seed: AcceleratorPortfolioModuleSeed,
) {
  return [
    ...registration.wiring.dataPacket.paths.map((binding) => buildInputBinding("dataPacket", binding, seed)),
    ...registration.wiring.records.paths.map((binding) => buildInputBinding("records", binding, seed)),
    ...registration.wiring.ledger.reads.map((binding) => buildInputBinding("ledger", binding, seed)),
  ] satisfies readonly AcceleratorPortfolioModuleInputBinding[];
}

export function buildAcceleratorPortfolioModuleOutputs(
  registration: PortfolioWidgetSystemRegistration,
) {
  return [
    ...registration.wiring.published.paths.map((binding) => buildOutputBinding("published", binding)),
    ...registration.wiring.draft.keys.map((binding) => buildOutputBinding("draft", binding)),
    ...registration.wiring.controller.editablePaths.map((binding) => buildOutputBinding("controller", binding)),
    ...registration.wiring.ledger.writes.map((binding) => buildOutputBinding("ledger", binding)),
    ...registration.backend.emittedEvents.map((binding) => buildOutputBinding("event", binding)),
  ] satisfies readonly AcceleratorPortfolioModuleOutputBinding[];
}
