export function focusDirectoryMobileSearchInput() {
  const input = document.getElementById(
    "directory-mobile-search-input",
  ) as HTMLInputElement | null;
  input?.focus();
  input?.scrollIntoView({ block: "center", behavior: "smooth" });
}
