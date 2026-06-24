import type { DocumentTemplate } from "./types";
import { acceleratorFounderOnePagerTemplate } from "./templates/accelerator-founder-one-pager";
import { managementAgreementTemplate } from "./templates/management-agreement";

const REGISTRY = new Map<string, DocumentTemplate<unknown>>([
  [acceleratorFounderOnePagerTemplate.id, acceleratorFounderOnePagerTemplate as DocumentTemplate<unknown>],
  [managementAgreementTemplate.id, managementAgreementTemplate as DocumentTemplate<unknown>],
]);

export function getTemplate(id: string): DocumentTemplate<unknown> | null {
  return REGISTRY.get(id) ?? null;
}

export function listTemplates(): Array<{ id: string; version: string }> {
  return Array.from(REGISTRY.values()).map((t) => ({ id: t.id, version: t.version }));
}

export function registerTemplate<P>(template: DocumentTemplate<P>): void {
  REGISTRY.set(template.id, template as DocumentTemplate<unknown>);
}
