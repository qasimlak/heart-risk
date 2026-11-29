import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const rootDir = resolve(process.cwd());
const reportsDir = join(rootDir, "reports");

function resolvePythonExecutable() {
  const candidates =
    process.platform === "win32"
      ? [join(rootDir, "ml", ".venv", "Scripts", "python.exe"), "python"]
      : [join(rootDir, "ml", ".venv", "bin", "python"), "python3", "python"];

  for (const candidate of candidates) {
    if (candidate.includes("venv") && !existsSync(candidate)) {
      continue;
    }
    const probe = spawnSync(candidate, ["--version"], { encoding: "utf8" });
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

function runStep(name, command, args, useCmdShim = false) {
  const start = Date.now();
  console.log(`\n==> [${name}] ${command} ${args.join(" ")}`);
  const execCmd = useCmdShim ? process.env.ComSpec || "cmd.exe" : command;
  const execArgs = useCmdShim ? ["/d", "/c", command, ...args] : args;
  const res = spawnSync(execCmd, execArgs, {
    cwd: rootDir,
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
  const isWin = process.platform === "win32";
  const npmExe = isWin ? "npm.cmd" : "npm";
  const npxExe = isWin ? "npx.cmd" : "npx";

  const results = [
    runStep("Format (Prettier)", npxExe, ["prettier", "--check", "."], isWin),
    runStep("Lint (ESLint)", npmExe, ["run", "lint"], isWin),
    runStep("Typecheck (tsc)", npmExe, ["run", "typecheck"], isWin),
    runStep("Unit tests (Vitest)", npmExe, ["run", "test:unit"], isWin),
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
    runStep("Build (Next.js)", npmExe, ["run", "build"], isWin),
  ];

  const pickleStart = Date.now();
  const pklFiles = findPickleFiles(rootDir);
  const noPicklePassed = pklFiles.length === 0;
  if (!noPicklePassed) {
    console.error("ERROR: Found forbidden .pkl files:", pklFiles);
  }
  results.push({
    name: "No pickle files",
    passed: noPicklePassed,
    elapsedMs: Date.now() - pickleStart,
  });

  mkdirSync(reportsDir, { recursive: true });
  const summaryLines = [
    `heart-risk verify summary (${new Date().toISOString()})`,
    "=".repeat(60),
    ...results.map(
      (r) =>
        `${r.passed ? "PASS" : "FAIL"} | ${r.name.padEnd(30)} | ${r.elapsedMs} ms`,
    ),
  ];
  const summary = summaryLines.join("\n") + "\n";
  writeFileSync(join(reportsDir, "verify-summary.txt"), summary, "utf8");
  console.log("\n" + summary);

  if (results.some((r) => !r.passed)) {
    process.exit(1);
  }
}

main();
