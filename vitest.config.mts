import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["tests/unit/**/*.test.ts", "tests/api/**/*.test.ts", "tests/integration/**/*.test.ts"],
    setupFiles: ["./tests/setup/vitest.setup.ts"],
    coverage: {
      reporter: ["text", "html"],
      include: ["src/lib/**/*.ts", "src/app/api/**/*.ts"],
      thresholds: {
        "src/lib/accelerator/**/*.ts": {
          lines: 25,
          statements: 25,
          functions: 25,
          branches: 20,
        },
        "src/app/api/accelerator/**/*.ts": {
          lines: 25,
          statements: 25,
          functions: 25,
          branches: 20,
        },
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "client-only": path.resolve(__dirname, "./tests/shims/marker-package.ts"),
      "server-only": path.resolve(__dirname, "./tests/shims/marker-package.ts"),
    },
  },
});
