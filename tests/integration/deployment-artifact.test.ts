import { cp, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import {
  packageArtifact,
  validateArtifact,
} from "../../scripts/deployment/artifact.mjs";

async function createDist(root: string) {
  const dist = join(root, "dist");
  await writeFile(join(root, "placeholder"), "placeholder");
  await mkdir(join(dist, "pagefind", "index"), { recursive: true });
  await writeFile(join(dist, "index.html"), "<!doctype html><html></html>");
  await writeFile(join(dist, "robots.txt"), "User-agent: *\nAllow: /\n");
  await writeFile(join(dist, "sitemap.xml"), "<urlset></urlset>");
  await writeFile(join(dist, "pagefind", "index", "fragment"), "index");
  return dist;
}

describe("deployment artifact contract", () => {
  it("packages the static root, reports, and manifest with hashes", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-package-"));
    const dist = await createDist(root);
    const output = join(root, "artifact");
    await writeFile(join(root, "reports.json"), '{"status":"pass"}');

    const result = await packageArtifact({
      dist,
      output,
      reports: [join(root, "reports.json")],
    });

    expect(result.manifest.artifactVersion).toBe("1");
    expect(result.manifest.files).toContain("dist/index.html");
    expect(await readFile(join(output, "manifest.json"), "utf8")).toContain(
      '"artifactVersion": "1"',
    );
    expect(
      await readFile(join(output, "dist", "robots.txt"), "utf8"),
    ).toContain("User-agent: *");
    expect(
      await readFile(join(output, "reports", "reports.json"), "utf8"),
    ).toContain('"status":"pass"');
  });

  it("validates the downloaded artifact root rather than a nested sibling", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-validate-"));
    const dist = await createDist(root);
    const output = join(root, "artifact");
    await packageArtifact({ dist, output });

    await expect(validateArtifact({ artifact: output })).resolves.toMatchObject(
      {
        passed: true,
        errors: [],
      },
    );

    const downloadedRoot = join(root, "downloaded", "okoct-release");
    await cp(output, downloadedRoot, { recursive: true });

    await expect(
      validateArtifact({ artifact: downloadedRoot }),
    ).resolves.toMatchObject({ passed: true, errors: [] });
  });

  it("rejects an artifact missing required static files", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-missing-"));
    const dist = join(root, "dist");
    await mkdir(dist, { recursive: true });
    await writeFile(join(dist, "index.html"), "<!doctype html><html></html>");
    const output = join(root, "artifact");
    await packageArtifact({ dist, output });

    const result = await validateArtifact({ artifact: output });

    expect(result.passed).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        "missing required artifact file: dist/robots.txt",
        "missing required artifact file: dist/sitemap.xml",
        "missing required artifact directory: dist/pagefind",
      ]),
    );
  });

  it("rejects content leakage from reports or static files", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-leak-"));
    const dist = await createDist(root);
    await writeFile(join(dist, "leak.html"), "editorial/secret draft");
    const output = join(root, "artifact");
    await packageArtifact({ dist, output });

    const result = await validateArtifact({ artifact: output });

    expect(result.passed).toBe(false);
    expect(result.errors).toContain("content leakage detected: dist/leak.html");
  });

  it("rejects a changed file when the manifest hash no longer matches", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-hash-"));
    const dist = await createDist(root);
    const output = join(root, "artifact");
    await packageArtifact({ dist, output });
    await writeFile(join(output, "dist", "index.html"), "changed");

    const result = await validateArtifact({ artifact: output });

    expect(result.passed).toBe(false);
    expect(result.errors).toContain("manifest hash mismatch: dist/index.html");
  });

  it("rejects files not listed in the manifest and manifest paths outside the root", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-manifest-"));
    const dist = await createDist(root);
    const output = join(root, "artifact");
    await packageArtifact({ dist, output });
    await writeFile(join(output, "dist", "unlisted.js"), "unlisted");

    const unlisted = await validateArtifact({ artifact: output });

    expect(unlisted.passed).toBe(false);
    expect(unlisted.errors).toContain(
      "unlisted artifact file: dist/unlisted.js",
    );

    const manifest = JSON.parse(
      await readFile(join(output, "manifest.json"), "utf8"),
    );
    manifest.entries.push({ path: "../outside", bytes: 0, sha256: "" });
    await writeFile(join(output, "manifest.json"), JSON.stringify(manifest));

    const traversal = await validateArtifact({ artifact: output });

    expect(traversal.passed).toBe(false);
    expect(traversal.errors).toContain(
      "manifest path escapes artifact root: ../outside",
    );
  });

  it("rejects a manifest without an explicit file list", async () => {
    const root = await mkdtemp(
      join(tmpdir(), "okoct-artifact-empty-manifest-"),
    );
    const dist = await createDist(root);
    const output = join(root, "artifact");
    await packageArtifact({ dist, output });
    await writeFile(
      join(output, "manifest.json"),
      JSON.stringify({ artifactVersion: "1" }),
    );

    const result = await validateArtifact({ artifact: output });

    expect(result.passed).toBe(false);
    expect(result.errors).toEqual(
      expect.arrayContaining([
        "artifact manifest entries are required",
        "artifact manifest files are required",
      ]),
    );
  });

  it("rejects a missing configured report input", async () => {
    const root = await mkdtemp(join(tmpdir(), "okoct-artifact-report-"));
    const dist = await createDist(root);

    await expect(
      packageArtifact({
        dist,
        output: join(root, "artifact"),
        reports: [join(root, "missing-report.json")],
      }),
    ).rejects.toThrow("missing configured report input");
  });
});
