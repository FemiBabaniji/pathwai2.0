import { PUBLIC_RUNTIME_MAP, PUBLIC_RUNTIME_SHARED_BOUNDARY_FILES } from "@/lib/public-runtime/runtime-map";

export const PUBLIC_RUNTIME_ARCHITECTURE_DOC_PATH = "docs/architecture/PUBLIC_RUNTIME_MAP.md";

const FAMILY_ORDER = Object.keys(PUBLIC_RUNTIME_MAP) as Array<keyof typeof PUBLIC_RUNTIME_MAP>;

const PUBLIC_RUNTIME_CORE_BOUNDARY_FILES = [
  "src/lib/public-runtime/runtime-map.ts",
  "src/lib/portal/access-core.ts",
  "src/lib/portal/accelerator-access.ts",
  "src/lib/portal/public-boundary.ts",
] as const;

function uniqueSorted(values: readonly string[]) {
  return [...new Set(values)].sort((left, right) => left.localeCompare(right));
}

export const PUBLIC_RUNTIME_ARCHITECTURE_FAMILIES = FAMILY_ORDER.map((runtimeFamily) => {
  const surface = PUBLIC_RUNTIME_MAP[runtimeFamily];

  return {
    runtimeFamily,
    canonicalPageBase: surface.canonicalPageBase,
    canonicalApiBase: surface.canonicalApiBase,
    namespaceRoot: `src/lib/public-runtime/${runtimeFamily}/`,
    pageHandlers: surface.page.handlerFiles,
    accessHandler: surface.access.handlerFile,
    readHandler: surface.read.handlerFile,
    loaderFiles: surface.loaderFiles,
    mutationIndexFile: `src/lib/public-runtime/${runtimeFamily}/mutations.ts`,
  };
});

export const PUBLIC_RUNTIME_ARCHITECTURE_TRACKED_FILES = uniqueSorted([
  ...PUBLIC_RUNTIME_SHARED_BOUNDARY_FILES,
  ...PUBLIC_RUNTIME_CORE_BOUNDARY_FILES,
  ...PUBLIC_RUNTIME_ARCHITECTURE_FAMILIES.flatMap((entry) => [
    ...entry.pageHandlers,
    entry.accessHandler,
    entry.readHandler,
    ...entry.loaderFiles,
    entry.mutationIndexFile,
  ]),
]);
