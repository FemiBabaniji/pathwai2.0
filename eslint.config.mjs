import { defineConfig } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

function buildFamilyBoundaryRule(message, patterns, extraPaths = []) {
  return ["error", {
    paths: extraPaths,
    patterns: patterns.map((group) => ({ group: [group], message })),
  }];
}

const SDK_CLIENT_IMPORT_RESTRICTIONS = [
  {
    name: "openai",
    message: "Use '@/lib/ai/client' instead of importing the SDK directly.",
  },
  {
    name: "@anthropic-ai/sdk",
    message: "Use '@/lib/ai/client' instead of importing the SDK directly.",
  },
];

const IMMIGRATION_ACCELERATOR_BRIDGE_EXCEPTIONS = [
  "src/lib/immigration/admin-settings.ts",
  "src/lib/immigration/analytics-health/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/background-jobs/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/discord-agent/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/document-policy.ts",
  "src/lib/immigration/document-security.ts",
  "src/lib/immigration/display.ts",
  "src/lib/immigration/founder-ai-note.ts",
  "src/lib/immigration/founder-context-draft.ts",
  "src/lib/immigration/founder-document-access.ts",
  "src/lib/immigration/founder-document-classification.ts",
  "src/lib/immigration/founder-network.ts",
  "src/lib/immigration/founder-portal-session.ts",
  "src/lib/immigration/founder-profile-draft.ts",
  "src/lib/immigration/mentors/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/portfolio/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/public-api.ts",
  "src/lib/immigration/published-snapshot.ts",
  "src/lib/immigration/rollout-experiments/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/security-profile.ts",
  "src/lib/immigration/tenant-controller/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/update-packet/**/*.{js,jsx,ts,tsx}",
  "src/lib/immigration/workspace/documents-widget.ts",
  "src/lib/immigration/workspace/published-snapshot.ts",
  "src/lib/immigration/workspace/service.ts",
  "src/lib/immigration/workspace/types.ts",
];

const eslintConfig = defineConfig([
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "next-env.d.ts",
      ".worktrees/**",
      "**/.worktrees/**",
    ],
  },
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/**/*.{js,jsx,ts,tsx}"],
    ignores: ["src/lib/ai/client.ts"],
    rules: {
      "no-restricted-imports": ["error", {
        paths: SDK_CLIENT_IMPORT_RESTRICTIONS,
      }],
    },
  },
  {
    files: ["src/lib/immigration/**/*.{js,jsx,ts,tsx}"],
    ignores: IMMIGRATION_ACCELERATOR_BRIDGE_EXCEPTIONS,
    rules: {
      "no-restricted-imports": buildFamilyBoundaryRule(
        "Immigration library modules must not import accelerator directly. Use immigration-owned adapters or shared portal-ai modules instead.",
        [
          "@/lib/accelerator/**",
        ],
        SDK_CLIENT_IMPORT_RESTRICTIONS,
      ),
    },
  },
  {
    files: [
      "src/app/portal/**/*.{js,jsx,ts,tsx}",
      "src/app/api/portal/**/*.{js,jsx,ts,tsx}",
      "src/lib/public-runtime/hospitality/**/*.{js,jsx,ts,tsx}",
      "src/components/portal/hospitality/**/*.{js,jsx,ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": buildFamilyBoundaryRule(
        "Hospitality public surfaces must stay inside hospitality or shared boundary modules.",
        [
          "@/lib/accelerator/**",
          "@/lib/immigration/**",
          "@/lib/public-runtime/accelerator/**",
          "@/lib/public-runtime/immigration/**",
          "@/components/portal/accelerator/**",
          "@/components/portal/founder/**",
          "@/components/portal/immigration/**",
        ],
        SDK_CLIENT_IMPORT_RESTRICTIONS,
      ),
    },
  },
  {
    files: [
      "src/app/t/portal/**/*.{js,jsx,ts,tsx}",
      "src/app/api/t/portal/**/*.{js,jsx,ts,tsx}",
      "src/lib/public-runtime/accelerator/**/*.{js,jsx,ts,tsx}",
      "src/components/portal/accelerator/**/*.{js,jsx,ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": buildFamilyBoundaryRule(
        "Accelerator public surfaces must stay inside accelerator or shared boundary modules.",
        [
          "@/lib/hospitality/**",
          "@/lib/immigration/**",
          "@/lib/public-runtime/hospitality/**",
          "@/lib/public-runtime/immigration/**",
          "@/components/portal/hospitality/**",
          "@/components/portal/immigration/**",
        ],
        SDK_CLIENT_IMPORT_RESTRICTIONS,
      ),
    },
  },
  {
    files: [
      "src/lib/accelerator/**/*.{js,jsx,ts,tsx}",
      "src/components/accelerator/**/*.{js,jsx,ts,tsx}",
      "src/components/dashboard/accelerator/**/*.{js,jsx,ts,tsx}",
      "src/components/portal/accelerator/**/*.{js,jsx,ts,tsx}",
      "src/lib/public-runtime/accelerator/**/*.{js,jsx,ts,tsx}",
      "src/app/api/accelerator/**/*.{js,jsx,ts,tsx}",
    ],
    rules: {
      "max-lines": ["warn", {
        max: 400,
        skipBlankLines: true,
        skipComments: true,
      }],
      "max-lines-per-function": ["warn", {
        max: 80,
        skipBlankLines: true,
        skipComments: true,
        IIFEs: true,
      }],
    },
  },
  {
    files: [
      "src/app/i/portal/**/*.{js,jsx,ts,tsx}",
      "src/app/api/i/portal/**/*.{js,jsx,ts,tsx}",
      "src/lib/public-runtime/immigration/**/*.{js,jsx,ts,tsx}",
      "src/components/portal/immigration/**/*.{js,jsx,ts,tsx}",
    ],
    rules: {
      "no-restricted-imports": buildFamilyBoundaryRule(
        "Immigration public surfaces must stay inside immigration or shared boundary modules.",
        [
          "@/lib/accelerator/**",
          "@/lib/hospitality/**",
          "@/lib/public-runtime/accelerator/**",
          "@/lib/public-runtime/hospitality/**",
          "@/components/portal/accelerator/**",
          "@/components/portal/hospitality/**",
        ],
        [
          ...SDK_CLIENT_IMPORT_RESTRICTIONS,
          {
            name: "@/lib/portal/accelerator-access",
            message: "Use immigration-owned access adapters instead of the shared accelerator namespace.",
          },
          {
            name: "@/lib/portal/accelerator-public-api",
            message: "Use immigration-owned read adapters instead of the shared accelerator namespace.",
          },
          {
            name: "@/lib/portal/accelerator-discord-callback",
            message: "Use immigration-owned Discord callback adapters instead of the shared accelerator namespace.",
          },
          {
            name: "@/lib/portal/load-published-portal-runtime",
            message: "Use immigration-owned published-runtime adapters instead of the shared portal loader namespace.",
          },
        ],
      ),
    },
  },
]);

export default eslintConfig;
