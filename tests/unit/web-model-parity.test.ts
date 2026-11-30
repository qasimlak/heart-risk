import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  EMERGENCY_NOTICE_TEXT,
  MODEL_INFO,
} from "../../apps/web/src/lib/model-info.js";

function collectSourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSourceFiles(full, acc);
    } else if (/\.(ts|tsx|css)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

describe("web app model parity and safety invariants (REQ-002, REQ-009, REQ-010, REQ-022)", () => {
  it("keeps apps/web/public/models byte-identical to ml/models and synchronized with MODEL_INFO", () => {
    const mlJson = readFileSync("ml/models/prevent-base-v1.0.0.json");
    const webJson = readFileSync(
      "apps/web/public/models/prevent-base-v1.0.0.json",
    );
    expect(webJson.equals(mlJson)).toBe(true);

    const mlSha = readFileSync("ml/models/prevent-base-v1.0.0.sha256", "utf8");
    const webSha = readFileSync(
      "apps/web/public/models/prevent-base-v1.0.0.sha256",
      "utf8",
    );
    expect(webSha).toBe(mlSha);

    const fileDigest = webSha.trim().split(/\s+/)[0];
    expect(MODEL_INFO.expectedFileSha256).toBe(fileDigest);

    const pkg = JSON.parse(webJson.toString("utf8")) as {
      modelId: string;
      modelVersion: string;
      publishedDate: string;
      lastReviewedDate: string;
      checksum: { digest: string };
    };
    expect(MODEL_INFO.modelId).toBe(pkg.modelId);
    expect(MODEL_INFO.modelVersion).toBe(pkg.modelVersion);
    expect(MODEL_INFO.publishedDate).toBe(pkg.publishedDate);
    expect(MODEL_INFO.lastReviewedDate).toBe(pkg.lastReviewedDate);
    expect(MODEL_INFO.expectedPayloadSha256).toBe(pkg.checksum.digest);
  });

  it("enforces zero dangerouslySetInnerHTML, zero inline scripts, and safe wording in apps/web/src", () => {
    const files = collectSourceFiles("apps/web/src");
    expect(files.length).toBeGreaterThan(0);

    for (const filePath of files) {
      const content = readFileSync(filePath, "utf8");
      expect(content, `${filePath} uses dangerouslySetInnerHTML`).not.toContain(
        "dangerouslySetInnerHTML",
      );
      expect(content, `${filePath} contains inline <script>`).not.toMatch(
        /<script\b/i,
      );
      expect(
        content,
        `${filePath} contains forbidden diagnostic phrase`,
      ).not.toMatch(/\byou (?:do not )?have\b/i);
      expect(
        content,
        `${filePath} contains forbidden treatment advice phrase`,
      ).not.toMatch(/personalised suggestions/i);
    }
  });

  it("wires the canonical emergency notice and model footer inside RootLayout", () => {
    const layout = readFileSync("apps/web/src/app/layout.tsx", "utf8");
    expect(layout).toContain("EMERGENCY_NOTICE_TEXT");
    expect(layout).toContain("SiteFooter");
    expect(EMERGENCY_NOTICE_TEXT).toBe(
      "For chest pain, pressure or sudden breathlessness, call the local emergency number now. Do not use this tool.",
    );
  });
});
