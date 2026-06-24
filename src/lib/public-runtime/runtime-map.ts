import { ACCELERATOR_PUBLIC_MUTATION_ROUTES } from "@/lib/public-runtime/accelerator/mutations";
import { IMMIGRATION_PUBLIC_MUTATION_ROUTES } from "@/lib/public-runtime/immigration/mutations";
import type { PortalRuntimeFamily } from "@/lib/public-runtime/shared/boundary";

type PublicRuntimeSurfaceEntry = {
  runtimeFamily: PortalRuntimeFamily;
  canonicalPageBase: string;
  canonicalApiBase: string;
  page: {
    routeFiles: readonly string[];
    handlerFiles: readonly string[];
    clientFiles: readonly string[];
  };
  access: {
    routeFile: string;
    handlerFile: string;
    resolverFile: string;
  };
  read: {
    routeFile: string;
    handlerFile: string;
  };
  loaderFiles: readonly string[];
  mutationRoutes: readonly {
    action: string;
    route: string;
    methods: readonly string[];
    file: string;
    handlerFile?: string;
    purpose: string;
  }[];
};

export const PUBLIC_RUNTIME_SHARED_BOUNDARY_FILES = [
  "src/lib/public-runtime/shared/boundary.ts",
  "src/lib/public-runtime/shared/routes.ts",
  "src/lib/portal/runtime-family.ts",
  "src/lib/portal/public-boundary.ts",
  "src/lib/portal/public-route-guard.ts",
  "src/lib/portal/service-role-boundary.ts",
] as const;

type ActivePublicRuntimeFamily = Extract<PortalRuntimeFamily, "accelerator" | "immigration">;

export const PUBLIC_RUNTIME_MAP: Record<ActivePublicRuntimeFamily, PublicRuntimeSurfaceEntry> = {
  accelerator: {
    runtimeFamily: "accelerator",
    canonicalPageBase: "/t/portal",
    canonicalApiBase: "/api/t/portal",
    page: {
      routeFiles: [
        "src/app/t/portal/[slug]/page.tsx",
        "src/app/t/portal/[slug]/mentors/page.tsx",
        "src/app/t/portal/[slug]/[roomKey]/page.tsx",
      ],
      handlerFiles: [
        "src/lib/public-runtime/accelerator/page.tsx",
        "src/lib/public-runtime/accelerator/mentors-page.tsx",
        "src/lib/public-runtime/accelerator/room-page.tsx",
      ],
      clientFiles: [
        "src/components/portal/accelerator/AcceleratorPortalPageClient.tsx",
        "src/components/portal/accelerator/AssignedMentorsPageClient.tsx",
      ],
    },
    access: {
      routeFile: "src/app/api/t/portal/[slug]/access/route.ts",
      handlerFile: "src/lib/public-runtime/accelerator/access-route.ts",
      resolverFile: "src/lib/public-runtime/accelerator/access.ts",
    },
    read: {
      routeFile: "src/app/api/t/portal/[slug]/route.ts",
      handlerFile: "src/lib/public-runtime/accelerator/read-route.ts",
    },
    loaderFiles: [
      "src/lib/public-runtime/accelerator/loader.ts",
    ],
    mutationRoutes: ACCELERATOR_PUBLIC_MUTATION_ROUTES,
  },
  immigration: {
    runtimeFamily: "immigration",
    canonicalPageBase: "/i/portal",
    canonicalApiBase: "/api/i/portal",
    page: {
      routeFiles: [
        "src/app/i/portal/[slug]/page.tsx",
        "src/app/i/portal/[slug]/mentors/page.tsx",
      ],
      handlerFiles: [
        "src/lib/public-runtime/immigration/page.tsx",
        "src/lib/public-runtime/immigration/mentors-page.tsx",
      ],
      clientFiles: [
        "src/components/portal/immigration/ImmigrationPortalPageClient.tsx",
        "src/components/portal/immigration/ImmigrationAssignedMentorsPageClient.tsx",
      ],
    },
    access: {
      routeFile: "src/app/api/i/portal/[slug]/access/route.ts",
      handlerFile: "src/lib/public-runtime/immigration/access-route.ts",
      resolverFile: "src/lib/public-runtime/immigration/access.ts",
    },
    read: {
      routeFile: "src/app/api/i/portal/[slug]/route.ts",
      handlerFile: "src/lib/public-runtime/immigration/read-route.ts",
    },
    loaderFiles: [
      "src/lib/public-runtime/immigration/loader.ts",
    ],
    mutationRoutes: IMMIGRATION_PUBLIC_MUTATION_ROUTES,
  },
};

export const PUBLIC_RUNTIME_WRITE_ACTIONS = [
  ...ACCELERATOR_PUBLIC_MUTATION_ROUTES.map((entry) => ({
    runtimeFamily: "accelerator" as const,
    ...entry,
  })),
  ...IMMIGRATION_PUBLIC_MUTATION_ROUTES.map((entry) => ({
    runtimeFamily: "immigration" as const,
    ...entry,
  })),
];
