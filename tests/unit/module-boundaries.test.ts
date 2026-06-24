import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SERVER_ONLY_FILES = [
  "src/lib/accelerator/bfn/pages.tsx",
  "src/lib/accelerator/network-directory/build-directory-root-props.ts",
  "src/lib/accelerator/network-directory/directory-page-data.ts",
  "src/lib/accelerator/network-directory/load-cached-profiles.ts",
  "src/lib/accelerator/network-directory/load.ts",
  "src/lib/accelerator/network-directory/render-public-directory-page.tsx",
  "src/lib/accelerator/network-directory/render-workspace-directory-page.tsx",
  "src/lib/accelerator/network-directory/route-dispatch.ts",
  "src/lib/accelerator/network-directory/route-entry.tsx",
  "src/lib/accelerator/tenant-controller/build-tenant-portfolio-index-record-immigration.ts",
  "src/lib/accelerator/tenant-controller/load-tenant-portfolio-index.ts",
  "src/lib/auth/server-user.ts",
  "src/lib/tenant/load-tenant-vertical.ts",
] as const;

const CLIENT_ONLY_FILES = [
  "src/components/accelerator/network/directory-branding.ts",
  "src/components/accelerator/network/DirectoryProfilePrimitives.tsx",
  "src/components/accelerator/network/directory-page-view-helpers.tsx",
  "src/components/dashboard/mock.ts",
] as const;

const MAX_350_LINE_FILES = [
  "src/lib/accelerator/ask/engine/shared.ts",
  "src/lib/accelerator/portfolio/render-model/shared.ts",
  "src/lib/accelerator/records/services/shared.ts",
] as const;

const FORBIDDEN_APP_ROUTE_ROOTS = [
  "src/app/admin",
  "src/app/community",
  "src/app/p",
  "src/app/portal",
  "src/app/t/fleets",
  "src/app/widget-library-demo",
  "src/app/menu",
  "src/app/pathwai",
  "src/app/dashboard/control-room",
  "src/app/dashboard/rooms",
] as const;

const WORKSPACE_GRAPH_ROOTS = [
  "src/app",
  "src/components/accelerator",
  "src/components/dashboard/accelerator",
  "src/components/dashboard/immigration",
  "src/components/portal",
  "src/components/portal-system",
  "src/lib/accelerator",
  "src/lib/immigration",
  "src/lib/public-runtime",
] as const;

const FORBIDDEN_IMPORT_PATTERNS = [
  "@/lib/hospitality/",
  "@/lib/revenue-room/",
  "@/lib/live-deal-room/",
  "@/lib/control-room/",
  "@/lib/public-runtime/hospitality/",
  "@/components/dashboard/hospitality/",
  "@/components/dashboard/fleet-workspace/",
  "@/components/dashboard/portal-controls/",
  "@/components/dashboard/room-controls/",
  "@/components/dashboard/sidebar/",
  "@/components/create/",
  "@/components/landing/",
  "@/components/community/",
  "@/components/engagement/",
] as const;

function readFirstLine(file: string) {
  return fs.readFileSync(path.join(process.cwd(), file), "utf8").split("\n")[0]?.trim() ?? "";
}

function listSourceFiles(root: string): string[] {
  const absoluteRoot = path.join(process.cwd(), root);
  if (!fs.existsSync(absoluteRoot)) {
    return [];
  }

  const entries = fs.readdirSync(absoluteRoot, { withFileTypes: true });
  const files: string[] = [];
  for (const entry of entries) {
    const relativePath = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...listSourceFiles(relativePath));
      continue;
    }

    if (/\.(ts|tsx)$/.test(entry.name)) {
      files.push(relativePath);
    }
  }

  return files;
}

function countFileLines(file: string) {
  const contents = fs.readFileSync(path.join(process.cwd(), file), "utf8");
  if (contents.length === 0) {
    return 0;
  }

  return contents.endsWith("\n")
    ? contents.slice(0, -1).split("\n").length
    : contents.split("\n").length;
}

describe("module boundaries", () => {
  it("keeps server-only markers on server route and data-loading modules", () => {
    const missing = SERVER_ONLY_FILES.filter((file) => readFirstLine(file) !== 'import "server-only";');
    expect(missing).toEqual([]);
  });

  it("keeps client-only markers on UI-only modules that should not leak into server graphs", () => {
    const missing = CLIENT_ONLY_FILES.filter((file) => readFirstLine(file) !== 'import "client-only";');
    expect(missing).toEqual([]);
  });

  it("keeps the decomposed accelerator shared modules at 350 lines or fewer", () => {
    const oversized = MAX_350_LINE_FILES
      .map((file) => ({ file, lines: countFileLines(file) }))
      .filter(({ lines }) => lines > 350)
      .map(({ file, lines }) => `${file} -> ${lines}`);

    expect(oversized).toEqual([]);
  });

  it("keeps decomposed client portal solution service modules at 200 lines or fewer", () => {
    const files = [
      "src/lib/accelerator/solutions/client-portal-service.ts",
      ...listSourceFiles("src/lib/accelerator/solutions/client-portal"),
    ];
    const oversized = files
      .map((file) => ({ file, lines: countFileLines(file) }))
      .filter(({ lines }) => lines > 200)
      .map(({ file, lines }) => `${file} -> ${lines}`);

    expect(oversized).toEqual([]);
  });

  it("removes the legacy non-workspace route roots from the app graph", () => {
    const remaining = FORBIDDEN_APP_ROUTE_ROOTS.filter((file) => fs.existsSync(path.join(process.cwd(), file)));
    expect(remaining).toEqual([]);
  });

  it("keeps accelerator and immigration workspace modules free of deleted legacy imports", () => {
    const offendingImports: string[] = [];

    for (const root of WORKSPACE_GRAPH_ROOTS) {
      for (const file of listSourceFiles(root)) {
        const contents = fs.readFileSync(path.join(process.cwd(), file), "utf8");
        for (const pattern of FORBIDDEN_IMPORT_PATTERNS) {
          if (contents.includes(pattern)) {
            offendingImports.push(`${file} -> ${pattern}`);
          }
        }
      }
    }

    expect(offendingImports).toEqual([]);
  });

  it("keeps the portfolio widget system registry free of component-layer imports", () => {
    const offendingImports: string[] = [];

    for (const file of listSourceFiles("src/lib/accelerator/portfolio/widget-system")) {
      const contents = fs.readFileSync(path.join(process.cwd(), file), "utf8");
      if (contents.includes("@/components/")) {
        offendingImports.push(file);
      }
    }

    expect(offendingImports).toEqual([]);
  });

  it("keeps the public runtime registry scoped to accelerator and immigration", () => {
    const runtimeMap = fs.readFileSync(path.join(process.cwd(), "src/lib/public-runtime/runtime-map.ts"), "utf8");
    expect(runtimeMap.includes("HOSPITALITY_PUBLIC_MUTATION_ROUTES")).toBe(false);
    expect(runtimeMap.includes("hospitality: {")).toBe(false);
  });
});
