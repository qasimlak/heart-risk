import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const REPORTS_DIR = "reports";

function resolvePythonExecutable() {
  if (
    process.platform === "win32" &&
    existsSync("ml/.venv/Scripts/python.exe")
  ) {
    return "ml/.venv/Scripts/python.exe";
  }
  if (process.platform !== "win32" && existsSync("ml/.venv/bin/python")) {
    return "ml/.venv/bin/python";
  }
  for (const candidate of ["python3", "python"]) {
    const probe = spawnSync(candidate, ["--version"], {
      encoding: "utf8",
      shell: false,
    });
    if (probe.status === 0) {
      return candidate;
    }
  }
  throw new Error("Could not find a working Python interpreter.");
}

function findPickleFiles(dir, results = []) {
  const ignored = new Set([
    ".git",
    "node_modules",
    ".venv",
    ".next",
    "reports",
  ]);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (ignored.has(entry.name)) {
      continue;
    }
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      findPickleFiles(fullPath, results);
    } else if (entry.name.endsWith(".pkl")) {
      results.push(fullPath);
    }
  }
  return results;
}

function runStep(name, command, args, cwd) {
  const start = Date.now();
  console.log(`\n==> [${name}] ${command} ${args.join(" ")}`);
  const res = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: false,
  });
  const elapsedMs = Date.now() - start;
  const passed = res.status === 0;
  console.log(`==> [${name}] ${passed ? "PASS" : "FAIL"} (${elapsedMs} ms)`);
  return { name, passed, elapsedMs };
}

function main() {
  const pythonExe = resolvePythonExecutable();

  const results = [
    runStep("Format (Prettier)", "node", [
      "node_modules/prettier/bin/prettier.cjs",
      "--check",
      ".",
    ]),
    runStep("Lint (ESLint root)", "node", [
      "node_modules/eslint/bin/eslint.js",
      ".",
    ]),
    runStep(
      "Lint (ESLint web)",
      "node",
      ["../../node_modules/eslint/bin/eslint.js", "."],
      "apps/web",
    ),
    runStep("Typecheck (tsc root)", "node", [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
    ]),
    runStep("Typecheck (tsc model-schema)", "node", [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
      "-p",
      "packages/model-schema/tsconfig.json",
    ]),
    runStep("Typecheck (tsc risk-engine)", "node", [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
      "-p",
      "packages/risk-engine/tsconfig.json",
    ]),
    runStep("Typecheck (tsc web)", "node", [
      "node_modules/typescript/bin/tsc",
      "--noEmit",
      "-p",
      "apps/web/tsconfig.json",
    ]),
    runStep("Unit tests + coverage (Vitest)", "node", [
      "node_modules/vitest/vitest.mjs",
      "run",
      "--coverage",
    ]),
    runStep("Python lint (ruff check)", pythonExe, [
      "-m",
      "ruff",
      "check",
      "ml/",
    ]),
    runStep("Python format (ruff format)", pythonExe, [
      "-m",
      "ruff",
      "format",
      "--check",
      "ml/",
    ]),
    runStep("Python types (mypy)", pythonExe, [
      "-m",
      "mypy",
      "--config-file",
      "ml/pyproject.toml",
      "ml/src",
      "ml/tests",
    ]),
    runStep("Python tests (pytest)", pythonExe, [
      "-m",
      "pytest",
      "-c",
      "ml/pyproject.toml",
      "ml/tests",
    ]),
    runStep("Build (Next.js)", "node", [
      "node_modules/next/dist/bin/next",
      "build",
      "apps/web",
    ]),
  ];

  const pickleStart = Date.now();
  const pklFiles = findPickleFiles(".");
  const noPicklePassed = pklFiles.length === 0;
  if (!noPicklePassed) {
    console.error("ERROR: Found forbidden .pkl files:", pklFiles);
  }
  results.push({
    name: "No pickle files",
    passed: noPicklePassed,
    elapsedMs: Date.now() - pickleStart,
  });

  mkdirSync(REPORTS_DIR, { recursive: true });
  const summaryLines = [
    `heart-risk verify summary (${new Date().toISOString()})`,
    "=".repeat(60),
    ...results.map(
      (r) =>
        `${r.passed ? "PASS" : "FAIL"} | ${r.name.padEnd(30)} | ${r.elapsedMs} ms`,
    ),
  ];
  const summary = summaryLines.join("\n") + "\n";
  writeFileSync(join(REPORTS_DIR, "verify-summary.txt"), summary, "utf8");
  console.log("\n" + summary);

  if (results.some((r) => !r.passed)) {
    process.exit(1);
  }
}

main();
