/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
const config = {
  packageManager: "npm",
  testRunner: "vitest",
  mutate: [
    "packages/risk-engine/src/**/*.ts",
    "!packages/risk-engine/src/index.ts",
  ],
  vitest: {
    configFile: "vitest.config.mts",
  },
  reporters: ["clear-text", "json", "progress"],
  jsonReporter: {
    fileName: "reports/stryker-report.json",
  },
  thresholds: {
    high: 90,
    low: 80,
    break: 80,
  },
  concurrency: 4,
};

export default config;
