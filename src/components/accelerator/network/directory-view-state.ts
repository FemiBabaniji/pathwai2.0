import type {
  DirectoryScope,
  DirectorySearchMode,
} from "@/lib/accelerator/network-directory/search-state";
import { DEFAULT_DIRECTORY_PAGE_SIZE } from "@/lib/accelerator/network-directory/results";

export type DirectoryViewState = {
  activeScope: DirectoryScope;
  currentPage: number;
  pageSize: number;
  query: string;
  searchMode: DirectorySearchMode;
  selectedMatchId: string | null;
};

type BuildInitialDirectoryViewStateArgs = {
  cachedState?: DirectoryViewState | null;
  hasInitialContext: boolean;
  initialQuery?: string;
  initialScope?: DirectoryScope | null;
  initialSearchMode?: DirectorySearchMode | null;
};

export type DirectoryViewStateAction =
  | { type: "hydrate"; state: DirectoryViewState }
  | { type: "set_active_scope"; activeScope: DirectoryScope }
  | { type: "set_current_page"; currentPage: number }
  | { type: "set_page_size"; pageSize: number }
  | { type: "set_query"; query: string }
  | { type: "set_search_mode"; searchMode: DirectorySearchMode }
  | { type: "set_selected_match_id"; selectedMatchId: string | null }
  | { type: "clear_selected_match" }
  | { type: "clamp_current_page"; totalPages: number };

function clampPositiveInteger(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? Math.round(value) : fallback;
}

function normalizeDirectoryViewState(state: DirectoryViewState) : DirectoryViewState {
  return {
    activeScope: state.activeScope === "pilot" || state.activeScope === "recent" || state.activeScope === "smart"
      ? state.activeScope
      : "all",
    currentPage: clampPositiveInteger(state.currentPage, 1),
    pageSize: clampPositiveInteger(state.pageSize, DEFAULT_DIRECTORY_PAGE_SIZE),
    query: typeof state.query === "string" ? state.query : "",
    searchMode: state.searchMode === "keyword" ? "keyword" : "ai",
    selectedMatchId: typeof state.selectedMatchId === "string" ? state.selectedMatchId : null,
  };
}

export function buildInitialDirectoryViewState(args: BuildInitialDirectoryViewStateArgs) : DirectoryViewState {
  if (args.cachedState) {
    return normalizeDirectoryViewState(args.cachedState);
  }

  return {
    activeScope: args.initialScope ?? (args.hasInitialContext ? "smart" : "all"),
    currentPage: 1,
    pageSize: DEFAULT_DIRECTORY_PAGE_SIZE,
    query: args.initialQuery ?? "",
    searchMode: args.initialSearchMode ?? "ai",
    selectedMatchId: null,
  };
}

export function directoryViewStateReducer(
  state: DirectoryViewState,
  action: DirectoryViewStateAction,
) : DirectoryViewState {
  switch (action.type) {
    case "hydrate":
      return normalizeDirectoryViewState(action.state);
    case "set_query":
      return state.query === action.query
        ? state
        : { ...state, query: action.query, currentPage: 1 };
    case "set_search_mode":
      return state.searchMode === action.searchMode
        ? state
        : { ...state, searchMode: action.searchMode, currentPage: 1 };
    case "set_active_scope":
      return state.activeScope === action.activeScope
        ? state
        : { ...state, activeScope: action.activeScope, currentPage: 1 };
    case "set_page_size": {
      const nextPageSize = clampPositiveInteger(action.pageSize, DEFAULT_DIRECTORY_PAGE_SIZE);
      return state.pageSize === nextPageSize
        ? state
        : { ...state, pageSize: nextPageSize, currentPage: 1 };
    }
    case "set_current_page": {
      const nextPage = clampPositiveInteger(action.currentPage, 1);
      return state.currentPage === nextPage
        ? state
        : { ...state, currentPage: nextPage };
    }
    case "set_selected_match_id":
      return state.selectedMatchId === action.selectedMatchId
        ? state
        : { ...state, selectedMatchId: action.selectedMatchId };
    case "clear_selected_match":
      return state.selectedMatchId === null
        ? state
        : { ...state, selectedMatchId: null };
    case "clamp_current_page": {
      const maxPage = Math.max(1, clampPositiveInteger(action.totalPages, 1));
      return state.currentPage > maxPage
        ? { ...state, currentPage: maxPage }
        : state;
    }
    default:
      return state;
  }
}
