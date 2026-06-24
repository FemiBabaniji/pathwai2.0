import type { DirectoryScope, DirectorySearchMode } from "./search-state";

export type AcceleratorDirectorySavedSearch = {
  createdAt: string;
  href: string;
  id: string;
  label: string;
  query: string;
  scope: DirectoryScope;
  searchMode: DirectorySearchMode;
};

export const DIRECTORY_SAVED_SEARCHES_EVENT =
  "accelerator-directory-saved-searches:update";
