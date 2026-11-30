import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseAndVerifyModelPackage } from "../../packages/model-schema/src/index.js";

describe("exported PREVENT model JSON integrity (REQ-002)", () => {
  it("loads ml/models/prevent-base-v1.0.0.json and verifies both file and payload SHA-256", async () => {
    const rawJson = readFileSync("ml/models/prevent-base-v1.0.0.json", "utf8");
    const shaFile = readFileSync(
      "ml/models/prevent-base-v1.0.0.sha256",
      "utf8",
    );
    const expectedFileSha = shaFile.trim().split(/\s+/)[0];
    expect(expectedFileSha).toMatch(/^[a-f0-9]{64}$/);

    const pkg = await parseAndVerifyModelPackage(rawJson, expectedFileSha);
    expect(pkg.modelId).toBe("aha-prevent-base");
    expect(pkg.modelVersion).toBe("1.0.0");
    expect(pkg.eligibility.minAge).toBe(30);
    expect(pkg.eligibility.maxAge10Yr).toBe(79);
    expect(pkg.eligibility.maxAge30Yr).toBe(59);
  });
});
