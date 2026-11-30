import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "tests/unit/**/*.test.ts",
      "tests/property/**/*.test.ts",
      "tests/parity/**/*.test.ts",
    ],
    reporters: ["default"],
    coverage: {
      provider: "v8",
      include: ["packages/risk-engine/src/**/*.ts"],
      exclude: ["packages/risk-engine/src/index.ts"],
      reporter: ["text", "json-summary"],
      reportsDirectory: "reports/coverage",
      thresholds: {
        lines: 90,
        branches: 90,
        functions: 90,
        statements: 90,
      },
    },
  },
});
