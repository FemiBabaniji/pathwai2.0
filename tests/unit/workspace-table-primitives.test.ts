import { describe, expect, it } from "vitest";
import {
  applyWorkspaceTableQuery,
  buildWorkspaceTableState,
  buildWorkspaceFilterTabs,
  buildWorkspaceSearchText,
  filterWorkspaceRowsBySearch,
  limitWorkspaceRows,
  resolveWorkspaceSelectedId,
} from "@/lib/accelerator/workspace-table-primitives";

type Row = {
  id: string;
  name: string;
  stage: "live" | "draft";
  tags: readonly string[];
};

const rows = [
  { id: "one", name: "Sora Health", stage: "live", tags: ["AI", "Healthcare"] },
  { id: "two", name: "Northwind", stage: "draft", tags: ["Fintech"] },
  { id: "three", name: "Luma Lab", stage: "live", tags: ["Climate", "Hardware"] },
] satisfies readonly Row[];

const filters = [
  { id: "all", label: "All" },
  { id: "live", label: "Live", matches: (row: Row) => row.stage === "live" },
  { id: "draft", label: "Drafts", matches: (row: Row) => row.stage === "draft" },
] as const;

describe("workspace table primitives", () => {
  it("normalizes nested search parts for reusable table search", () => {
    expect(buildWorkspaceSearchText([" Sora ", ["Health", null], 7])).toBe("sora health 7");
    expect(filterWorkspaceRowsBySearch(rows, "health", readSearchParts).map((row) => row.id)).toEqual(["one"]);
    expect(filterWorkspaceRowsBySearch(rows, "hardware", readSearchParts).map((row) => row.id)).toEqual(["three"]);
  });

  it("applies filter definitions and builds matching tab counts", () => {
    expect(buildWorkspaceFilterTabs(rows, filters)).toEqual([
      { id: "all", label: "All", count: 3 },
      { id: "live", label: "Live", count: 2 },
      { id: "draft", label: "Drafts", count: 1 },
    ]);

    const result = applyWorkspaceTableQuery({
      activeFilterId: "live",
      filters,
      readSearchParts,
      rows,
      searchQuery: "climate",
    });
    expect(result.map((row) => row.id)).toEqual(["three"]);
  });

  it("limits rows and resolves stable selection", () => {
    expect(limitWorkspaceRows(rows, { limit: 2 }).map((row) => row.id)).toEqual(["one", "two"]);
    expect(limitWorkspaceRows(rows, { limit: 2, showAll: true })).toHaveLength(3);
    expect(resolveWorkspaceSelectedId({ readId: (row) => row.id, rows, selectedId: "two" })).toBe("two");
    expect(resolveWorkspaceSelectedId({ readId: (row) => row.id, rows, selectedId: "missing" })).toBe("one");
  });

  it("builds a complete reusable table state", () => {
    const state = buildWorkspaceTableState({
      activeFilterId: "live",
      filters,
      limit: 1,
      readId: (row) => row.id,
      readSearchParts,
      rows,
      searchQuery: "climate",
      selectedId: "missing",
    });

    expect(state.filterTabs.map((tab) => [tab.id, tab.count])).toEqual([
      ["all", 3],
      ["live", 2],
      ["draft", 1],
    ]);
    expect(state.filteredRows.map((row) => row.id)).toEqual(["three"]);
    expect(state.visibleRows.map((row) => row.id)).toEqual(["three"]);
    expect(state.selectedId).toBe("three");
    expect(state.totalCount).toBe(3);
  });
});

function readSearchParts(row: Row) {
  return [row.name, row.stage, row.tags];
}
