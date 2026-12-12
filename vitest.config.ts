import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    testTimeout: 25_000,
    include: [
      "packages/*/test/**/*.test.ts",
      "pipeline/test/**/*.test.ts",
      "apps/worker/test/**/*.test.ts",
      "apps/web/test/**/*.test.ts",
    ],
  },
});
