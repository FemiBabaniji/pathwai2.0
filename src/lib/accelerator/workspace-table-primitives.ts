export type AcceleratorWorkspaceFilterDefinition<TFilter extends string, TRow> = {
  id: TFilter;
  label: string;
  matches?: (row: TRow) => boolean;
};

export type AcceleratorWorkspaceFilterTab<TFilter extends string> = {
  count: number;
  id: TFilter;
  label: string;
};

export type AcceleratorWorkspaceTableColumnModel = {
  align?: "left" | "center" | "right";
  key: string;
  label?: string;
  width?: string;
};

export type AcceleratorWorkspaceEntityTableTone = "accent" | "default" | "info" | "success";

export type AcceleratorWorkspaceEntityTableCell<TIconId extends string = string, TStatus extends string = string> =
  | {
    icon?: {
      id: TIconId;
      tone?: AcceleratorWorkspaceEntityTableTone;
    };
    kind: "entity";
    subtitle?: string;
    title: string;
  }
  | {
    badge?: {
      label: string;
      tone?: AcceleratorWorkspaceEntityTableTone;
    };
    kind: "inlineEntity";
    label: string;
  }
  | {
    kind: "status";
    status: TStatus;
  }
  | {
    kind: "value";
    tone?: "mono" | "muted";
    value: string;
  }
  | {
    href: string | null;
    kind: "link";
    label: string;
    tone?: "mono" | "muted";
  };

export type AcceleratorWorkspaceEntityTableRow<TIconId extends string = string, TStatus extends string = string> = {
  cells: readonly AcceleratorWorkspaceEntityTableCell<TIconId, TStatus>[];
  id: string;
};

export type AcceleratorWorkspaceEntityTableModel<TIconId extends string = string, TStatus extends string = string> = {
  columns: readonly AcceleratorWorkspaceTableColumnModel[];
  emptyMessage: string;
  minWidth: string;
  rows: readonly AcceleratorWorkspaceEntityTableRow<TIconId, TStatus>[];
};

export function normalizeWorkspaceSearchQuery(value: string | null | undefined) {
  return (value ?? "").trim().replace(/\s+/g, " ").toLowerCase();
}

export function buildWorkspaceSearchText(parts: readonly unknown[]) {
  return parts
    .flatMap((part) => flattenSearchPart(part))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function matchesWorkspaceSearch(
  parts: readonly unknown[],
  query: string | null | undefined,
) {
  const normalizedQuery = normalizeWorkspaceSearchQuery(query);
  if (!normalizedQuery) return true;
  return buildWorkspaceSearchText(parts).includes(normalizedQuery);
}

export function filterWorkspaceRowsBySearch<TRow>(
  rows: readonly TRow[],
  query: string | null | undefined,
  readParts: (row: TRow) => readonly unknown[],
) {
  const normalizedQuery = normalizeWorkspaceSearchQuery(query);
  if (!normalizedQuery) return rows;
  return rows.filter((row) => matchesWorkspaceSearch(readParts(row), normalizedQuery));
}

export function filterWorkspaceRowsByFilter<TFilter extends string, TRow>(
  rows: readonly TRow[],
  activeFilterId: TFilter,
  filters: readonly AcceleratorWorkspaceFilterDefinition<TFilter, TRow>[],
) {
  const activeFilter = filters.find((filter) => filter.id === activeFilterId);
  if (!activeFilter?.matches) return rows;
  return rows.filter(activeFilter.matches);
}

export function buildWorkspaceFilterTabs<TFilter extends string, TRow>(
  rows: readonly TRow[],
  filters: readonly AcceleratorWorkspaceFilterDefinition<TFilter, TRow>[],
): AcceleratorWorkspaceFilterTab<TFilter>[] {
  return filters.map((filter) => ({
    count: filter.matches ? rows.filter(filter.matches).length : rows.length,
    id: filter.id,
    label: filter.label,
  }));
}

export function applyWorkspaceTableQuery<TFilter extends string, TRow>(args: {
  activeFilterId: TFilter;
  filters: readonly AcceleratorWorkspaceFilterDefinition<TFilter, TRow>[];
  readSearchParts: (row: TRow) => readonly unknown[];
  rows: readonly TRow[];
  searchQuery?: string | null;
}) {
  return filterWorkspaceRowsBySearch(
    filterWorkspaceRowsByFilter(args.rows, args.activeFilterId, args.filters),
    args.searchQuery,
    args.readSearchParts,
  );
}

export function buildWorkspaceTableState<TFilter extends string, TRow>(args: {
  activeFilterId?: TFilter;
  filters?: readonly AcceleratorWorkspaceFilterDefinition<TFilter, TRow>[];
  limit?: number;
  readId: (row: TRow) => string;
  readSearchParts: (row: TRow) => readonly unknown[];
  rows: readonly TRow[];
  searchQuery?: string | null;
  selectedId?: string | null;
  showAll?: boolean;
}) {
  const filterTabs = args.filters
    ? buildWorkspaceFilterTabs(args.rows, args.filters)
    : [];
  const filteredRows = args.filters && args.activeFilterId
    ? applyWorkspaceTableQuery({
        activeFilterId: args.activeFilterId,
        filters: args.filters,
        readSearchParts: args.readSearchParts,
        rows: args.rows,
        searchQuery: args.searchQuery,
      })
    : filterWorkspaceRowsBySearch(args.rows, args.searchQuery, args.readSearchParts);
  const visibleRows = args.limit
    ? limitWorkspaceRows(filteredRows, {
        limit: args.limit,
        showAll: args.showAll,
      })
    : filteredRows;

  return {
    filteredRows,
    filterTabs,
    rowCount: filteredRows.length,
    selectedId: resolveWorkspaceSelectedId({
      readId: args.readId,
      rows: filteredRows,
      selectedId: args.selectedId,
    }),
    totalCount: args.rows.length,
    visibleRows,
    visibleRowCount: visibleRows.length,
  };
}

export function limitWorkspaceRows<TRow>(
  rows: readonly TRow[],
  args: { limit: number; showAll?: boolean },
) {
  return args.showAll ? rows : rows.slice(0, Math.max(0, args.limit));
}

export function resolveWorkspaceSelectedId<TRow>(args: {
  fallback?: string | null;
  readId: (row: TRow) => string;
  rows: readonly TRow[];
  selectedId?: string | null;
}) {
  if (args.selectedId && args.rows.some((row) => args.readId(row) === args.selectedId)) {
    return args.selectedId;
  }

  if (args.fallback !== undefined) return args.fallback;
  const firstRow = args.rows[0];
  return firstRow ? args.readId(firstRow) : null;
}

function flattenSearchPart(part: unknown): string[] {
  if (part === null || part === undefined) return [];
  if (Array.isArray(part)) return part.flatMap(flattenSearchPart);
  if (typeof part === "string") return part ? [part] : [];
  if (typeof part === "number" || typeof part === "boolean") return [String(part)];
  return [];
}
