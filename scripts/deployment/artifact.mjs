import { createHash } from "node:crypto";
import {
  cp,
  mkdir,
  readdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import { basename, join, relative, resolve, sep } from "node:path";

const ARTIFACT_VERSION = "1";
const REQUIRED_FILES = [
  "dist/index.html",
  "dist/robots.txt",
  "dist/sitemap.xml",
];
const LEAKAGE_PATTERN =
  /editorial\/|seo-lab\/|REVREC-|APPROVAL-|BRIEF-\d+|review-pending|test-only/i;

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function collectFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collectFiles(path)));
    else files.push(path);
  }

  return files.sort();
}

function artifactRelative(path, artifact) {
  return relative(artifact, path).split(sep).join("/");
}

async function hashFile(path) {
  const content = await readFile(path);
  return createHash("sha256").update(content).digest("hex");
}

async function buildManifest(artifact) {
  const files = await collectFiles(artifact);
  const entries = [];

  for (const path of files) {
    const relativePath = artifactRelative(path, artifact);
    if (relativePath === "manifest.json") continue;
    const file = await stat(path);
    entries.push({
      path: relativePath,
      bytes: file.size,
      sha256: await hashFile(path),
    });
  }

  return {
    artifactVersion: ARTIFACT_VERSION,
    commitSha: process.env.GITHUB_SHA ?? null,
    artifactName: process.env.GITHUB_SHA
      ? `okoct-release-${process.env.GITHUB_SHA}`
      : null,
    files: entries.map((entry) => entry.path),
    entries,
  };
}

async function copyReports(reports, output) {
  const reportsDirectory = join(output, "reports");
  await mkdir(reportsDirectory, { recursive: true });

  for (const report of reports) {
    if (!(await exists(report))) {
      throw new Error(`missing configured report input: ${report}`);
    }
    const reportStat = await stat(report);
    if (reportStat.isDirectory()) {
      await cp(report, reportsDirectory, { recursive: true });
    } else {
      await cp(report, join(reportsDirectory, basename(report)));
    }
  }
}

/** 打包静态产物。 @param {{ dist: string, output: string, reports?: string[] }} input */
export async function packageArtifact({ dist, output, reports = [] }) {
  const sourceDist = resolve(dist);
  const artifact = resolve(output);

  if (!(await exists(join(sourceDist, "index.html")))) {
    throw new Error(`missing build output: ${join(sourceDist, "index.html")}`);
  }

  await rm(artifact, { recursive: true, force: true });
  await mkdir(artifact, { recursive: true });
  await cp(sourceDist, join(artifact, "dist"), { recursive: true });
  await copyReports(reports, artifact);

  const manifest = await buildManifest(artifact);
  await writeFile(
    join(artifact, "manifest.json"),
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  return { artifact, manifest };
}

function addError(errors, message) {
  if (!errors.includes(message)) errors.push(message);
}

async function readManifest(artifact, errors) {
  const path = join(artifact, "manifest.json");
  if (!(await exists(path))) {
    addError(errors, "missing required artifact file: manifest.json");
    return null;
  }

  try {
    const manifest = JSON.parse(await readFile(path, "utf8"));
    if (manifest.artifactVersion !== ARTIFACT_VERSION) {
      addError(
        errors,
        `unsupported artifact version: ${manifest.artifactVersion}`,
      );
    }
    if (!Array.isArray(manifest.entries) || manifest.entries.length === 0) {
      addError(errors, "artifact manifest entries are required");
    }
    if (!Array.isArray(manifest.files) || manifest.files.length === 0) {
      addError(errors, "artifact manifest files are required");
    }
    return manifest;
  } catch {
    addError(errors, "invalid artifact manifest: manifest.json");
    return null;
  }
}

async function validateRequiredFiles(artifact, errors) {
  for (const path of REQUIRED_FILES) {
    if (!(await exists(join(artifact, path)))) {
      addError(errors, `missing required artifact file: ${path}`);
    }
  }

  if (!(await exists(join(artifact, "dist", "pagefind")))) {
    addError(errors, "missing required artifact directory: dist/pagefind");
  }

  if (!(await exists(join(artifact, "reports")))) {
    addError(errors, "missing required artifact directory: reports");
  }
}

async function validateManifestEntries(artifact, manifest, errors) {
  if (!manifest?.entries) return;

  const entryPaths = manifest.entries.map((entry) => entry.path).sort();
  const listedPaths = Array.isArray(manifest.files)
    ? [...manifest.files].sort()
    : [];
  if (JSON.stringify(entryPaths) !== JSON.stringify(listedPaths)) {
    addError(errors, "manifest files list does not match manifest entries");
  }

  const uniquePaths = new Set();
  for (const entry of manifest.entries) {
    if (
      !entry ||
      typeof entry.path !== "string" ||
      !Number.isInteger(entry.bytes) ||
      entry.bytes < 0 ||
      typeof entry.sha256 !== "string" ||
      !/^[a-f0-9]{64}$/.test(entry.sha256)
    ) {
      addError(errors, "artifact manifest entry is malformed");
      continue;
    }
    if (uniquePaths.has(entry.path)) {
      addError(errors, `duplicate manifest path: ${entry.path}`);
    }
    uniquePaths.add(entry.path);
  }

  for (const entry of manifest.entries) {
    const path = resolve(artifact, entry.path);
    if (path !== artifact && !path.startsWith(`${artifact}${sep}`)) {
      addError(errors, `manifest path escapes artifact root: ${entry.path}`);
      continue;
    }
    if (!(await exists(path))) {
      addError(errors, `manifest file missing: ${entry.path}`);
      continue;
    }

    const file = await stat(path);
    if (file.size !== entry.bytes || (await hashFile(path)) !== entry.sha256) {
      addError(errors, `manifest hash mismatch: ${entry.path}`);
    }
  }
}

async function validateExactFileList(artifact, manifest, errors) {
  if (!manifest?.entries) return;

  const listed = new Set(manifest.entries.map((entry) => entry.path));
  const actual = (await collectFiles(artifact))
    .map((path) => artifactRelative(path, artifact))
    .filter((path) => path !== "manifest.json");

  for (const path of actual) {
    if (!listed.has(path)) addError(errors, `unlisted artifact file: ${path}`);
  }
}

async function validateStaticLeakage(artifact, errors) {
  const dist = join(artifact, "dist");
  if (!(await exists(dist))) return;

  for (const path of await collectFiles(dist)) {
    if (!/\.(html|xml|txt|js|css|json)$/i.test(path)) continue;
    const content = await readFile(path, "utf8");
    if (LEAKAGE_PATTERN.test(content)) {
      addError(
        errors,
        `content leakage detected: ${artifactRelative(path, artifact)}`,
      );
    }
  }
}

/** 校验静态产物。 @param {{ artifact: string, expectedCommitSha?: string }} input */
export async function validateArtifact({ artifact, expectedCommitSha }) {
  const artifactRoot = resolve(artifact);
  const errors = [];
  const manifest = await readManifest(artifactRoot, errors);
  if (
    manifest &&
    expectedCommitSha &&
    manifest.commitSha !== expectedCommitSha
  ) {
    addError(
      errors,
      `artifact commit mismatch: expected ${expectedCommitSha}, got ${manifest.commitSha ?? "null"}`,
    );
  }
  await validateRequiredFiles(artifactRoot, errors);
  await validateManifestEntries(artifactRoot, manifest, errors);
  await validateExactFileList(artifactRoot, manifest, errors);
  await validateStaticLeakage(artifactRoot, errors);

  return { passed: errors.length === 0, errors, artifact: artifactRoot };
}

function parseArguments(argumentsList) {
  const [command, ...rest] = argumentsList;
  const values = {};

  for (let index = 0; index < rest.length; index += 2) {
    const key = rest[index];
    const value = rest[index + 1];
    if (!key?.startsWith("--") || value === undefined) {
      throw new Error("arguments must use --key value pairs");
    }
    values[key.slice(2)] = value;
  }

  return { command, values };
}

async function main(argumentsList) {
  const { command, values } = parseArguments(argumentsList);

  if (command === "package") {
    const reports = values.reports ? values.reports.split(",") : [];
    await packageArtifact({
      dist: values.dist ?? "dist",
      output: values.output ?? ".artifacts/okoct-release",
      reports,
    });
    return;
  }

  if (command === "validate") {
    const result = await validateArtifact({
      artifact: values.artifact ?? ".artifacts/okoct-release",
      expectedCommitSha: values["commit-sha"] ?? "",
    });
    if (!result.passed) {
      for (const error of result.errors) console.error(`[artifact] ${error}`);
      process.exitCode = 1;
    } else {
      console.log(`[artifact] validation passed: ${result.artifact}`);
    }
    return;
  }

  throw new Error(`unsupported artifact command: ${command ?? ""}`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(
      `[artifact] ${error instanceof Error ? error.message : String(error)}`,
    );
    process.exitCode = 1;
  });
}
