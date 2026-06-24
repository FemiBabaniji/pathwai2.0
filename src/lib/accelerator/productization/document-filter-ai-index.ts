import type { AcceleratorDocumentsFilterSystem } from "./document-filter-types";

export function buildAcceleratorDocumentsFilterSystemAiIndex(
  filterSystem: AcceleratorDocumentsFilterSystem | null | undefined,
) {
  const filters = filterSystem?.filters ?? [];
  if (filters.length === 0) {
    return "document_filters: none configured";
  }

  return [
    "document_filters:",
    ...filters.map((filter) => {
      const segments = [
        `id=${filter.id}`,
        `label=${filter.label}`,
        filter.description ? `description=${filter.description}` : null,
        filter.indexTerms?.length ? `index_terms=${filter.indexTerms.join(", ")}` : null,
        filter.matchAll ? "match=all" : null,
        filter.matchAnyOfCapabilityIds?.length ? `capabilities=${filter.matchAnyOfCapabilityIds.join(", ")}` : null,
        filter.documentClassifications?.length ? `classifications=${filter.documentClassifications.join(", ")}` : null,
        filter.portalGroups?.length ? `groups=${filter.portalGroups.join(", ")}` : null,
        filter.contentOrigins?.length ? `origins=${filter.contentOrigins.join(", ")}` : null,
        filter.previewKinds?.length ? `preview_kinds=${filter.previewKinds.join(", ")}` : null,
        filter.extensions?.length ? `extensions=${filter.extensions.join(", ")}` : null,
        filter.kinds?.length ? `kinds=${filter.kinds.join(", ")}` : null,
      ].filter((segment): segment is string => Boolean(segment));

      return `- ${segments.join(" | ")}`;
    }),
  ].join("\n");
}
