import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const tokensCss = readFileSync("apps/web/src/styles/tokens.css", "utf8");
const globalsCss = readFileSync("apps/web/src/app/globals.css", "utf8");

describe("design tokens (Phase 0 foundation)", () => {
  it("defines a 4 px and 8 px spacing scale", () => {
    expect(tokensCss).toContain("--space-1: 4px");
    expect(tokensCss).toContain("--space-2: 8px");
    expect(tokensCss).toContain("--space-4: 16px");
    expect(tokensCss).toContain("--space-8: 32px");
  });

  it("enforces a minimum 44 px interactive target token", () => {
    expect(tokensCss).toContain("--target-min: 44px");
  });

  it("defines light and dark themes and reduced-motion override", () => {
    expect(tokensCss).toContain('[data-theme="dark"]');
    expect(tokensCss).toContain("prefers-color-scheme: dark");
    expect(tokensCss).toContain("prefers-reduced-motion: reduce");
  });

  it("keeps emergency red tokens distinct from the calm accent token", () => {
    expect(tokensCss).toContain("--color-accent:");
    expect(tokensCss).toContain("--color-emergency-bg:");
    expect(tokensCss).toContain("--color-emergency-text:");
  });

  it("loads no external fonts or network URLs in stylesheets", () => {
    expect(tokensCss).not.toMatch(/https?:\/\//i);
    expect(globalsCss).not.toMatch(/https?:\/\//i);
  });
});
