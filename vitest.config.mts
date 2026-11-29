import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: [
      "tests/unit/**/*.test.ts",
      "tests/property/**/*.test.ts",
      "tests/parity/**/*.test.ts",
    ],
    reporters: ["default"],
  },
});
