import type {
  DocumentsExplorerFilterId,
  DocumentsExplorerItem,
  DocumentsExplorerModel,
  DocumentsRenderEntry,
} from "@/lib/accelerator/portfolio/render-model";
import { matchesDocumentsExplorerFilter } from "@/lib/accelerator/portfolio/render-model";

export function buildDocumentsItemSignature(
  items: ReadonlyArray<DocumentsRenderEntry["defaultState"]["items"][number]>,
) {
  return items
    .map((item) => `${item.label}:${item.href ?? ""}:${item.description ?? ""}:${item.kind}:${item.thumbnailUrl ?? ""}`)
    .join("|");
}

function matchItem(
  item: DocumentsExplorerItem,
  query: string,
  filterOption: DocumentsExplorerModel["filterOptions"][number] | null,
) {
  const matchesQuery = query.length === 0 || item.searchText.includes(query);
  const matchesFilter = !filterOption || matchesDocumentsExplorerFilter(item, filterOption);
  return matchesQuery && matchesFilter;
}

export function filterExplorerGroups(args: {
  explorer: DocumentsExplorerModel;
  filterId: DocumentsExplorerFilterId;
  query: string;
}) {
  const filterOption = args.explorer.filterOptions.find((option) => option.id === args.filterId)
    ?? args.explorer.filterOptions[0]
    ?? null;

  return args.explorer.groups
    .map((group) => ({ ...group, items: group.items.filter((item) => matchItem(item, args.query, filterOption)) }))
    .filter((group) => group.items.length > 0);
}
