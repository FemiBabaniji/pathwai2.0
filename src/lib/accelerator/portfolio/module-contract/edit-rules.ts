import type { PortfolioWidgetSystemRegistration } from "../widget-system";
import { getAcceleratorPortfolioFieldMetadata } from "./field-metadata";
import type { AcceleratorPortfolioModuleEditRule, AcceleratorPortfolioModuleNamedField } from "./types";

function buildNamedField(source: string, key: string, binding: string | null): AcceleratorPortfolioModuleNamedField {
  return {
    key,
    binding,
    label: getAcceleratorPortfolioFieldMetadata(source, key).label,
  };
}

function buildFounderOwnedFields(registration: PortfolioWidgetSystemRegistration) {
  return registration.wiring.draft.keys.map((key) => buildNamedField("draft", key, key));
}

function buildOperatorOverridableFields(registration: PortfolioWidgetSystemRegistration) {
  return registration.wiring.controller.editablePaths.map((key) => buildNamedField("controller", key, key));
}

function buildOperatorLockedFields(registration: PortfolioWidgetSystemRegistration) {
  return registration.wiring.published.paths
    .filter((path) => !registration.wiring.controller.editablePaths.includes(path))
    .map((key) => buildNamedField("published", key, key));
}

function buildSystemOnlyFields(registration: PortfolioWidgetSystemRegistration) {
  return [
    ...registration.wiring.ledger.writes.map((key) => buildNamedField("ledger", key, key)),
    ...registration.backend.emittedEvents.map((key) => buildNamedField("event", key, key)),
  ];
}

function buildRule(
  kind: AcceleratorPortfolioModuleEditRule["kind"],
  note: string,
  fields: readonly AcceleratorPortfolioModuleNamedField[],
) {
  return fields.length > 0 ? [{ kind, note, fields }] : [];
}

export function buildAcceleratorPortfolioModuleEditRules(
  registration: PortfolioWidgetSystemRegistration,
) {
  return [
    ...buildRule(
      "founder_owned",
      "Founder-owned fields are the inputs the founder is directly responsible for keeping current.",
      buildFounderOwnedFields(registration),
    ),
    ...buildRule(
      "operator_overridable",
      "Operator-overridable fields can be normalized or polished without changing who owns the underlying story.",
      buildOperatorOverridableFields(registration),
    ),
    ...buildRule(
      "operator_locked",
      "Operator-locked published paths are rendered outputs that should not drift without an explicit controller change.",
      buildOperatorLockedFields(registration),
    ),
    ...buildRule(
      "system_only",
      "System-only bindings are ledger writes or events and should never be treated as founder-editable content.",
      buildSystemOnlyFields(registration),
    ),
  ] satisfies readonly AcceleratorPortfolioModuleEditRule[];
}
