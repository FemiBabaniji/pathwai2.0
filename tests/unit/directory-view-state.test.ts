import { describe, expect, it } from "vitest";
import {
  buildInitialDirectoryViewState,
  directoryViewStateReducer,
  type DirectoryViewState,
} from "@/components/accelerator/network/directory-view-state";

describe("directory view state", () => {
  it("builds a smart default view when directory context exists", () => {
    expect(buildInitialDirectoryViewState({
      hasInitialContext: true,
      initialQuery: "fundraising",
      initialScope: null,
      initialSearchMode: null,
    })).toEqual({
      activeScope: "smart",
      currentPage: 1,
      pageSize: 12,
      query: "fundraising",
      searchMode: "ai",
      selectedMatchId: null,
    });
  });

  it("resets pagination when query or filters change", () => {
    const initialState: DirectoryViewState = {
      activeScope: "smart",
      currentPage: 4,
      pageSize: 24,
      query: "climate",
      searchMode: "ai",
      selectedMatchId: "portal-1",
    };

    const afterQuery = directoryViewStateReducer(initialState, {
      type: "set_query",
      query: "biotech",
    });
    const afterScope = directoryViewStateReducer(initialState, {
      type: "set_active_scope",
      activeScope: "recent",
    });
    const afterPageSize = directoryViewStateReducer(initialState, {
      type: "set_page_size",
      pageSize: 48,
    });

    expect(afterQuery.currentPage).toBe(1);
    expect(afterScope.currentPage).toBe(1);
    expect(afterPageSize.currentPage).toBe(1);
  });

  it("clamps invalid pages and clears selection explicitly", () => {
    const initialState: DirectoryViewState = {
      activeScope: "all",
      currentPage: 8,
      pageSize: 12,
      query: "",
      searchMode: "keyword",
      selectedMatchId: "portal-8",
    };

    const clamped = directoryViewStateReducer(initialState, {
      type: "clamp_current_page",
      totalPages: 3,
    });
    const cleared = directoryViewStateReducer(initialState, {
      type: "clear_selected_match",
    });

    expect(clamped.currentPage).toBe(3);
    expect(cleared.selectedMatchId).toBeNull();
  });
});

