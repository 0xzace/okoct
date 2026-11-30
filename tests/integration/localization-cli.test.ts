import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";

function run(...args: string[]) {
  return execFileSync(
    process.execPath,
    ["scripts/localization/cli.mjs", ...args],
    {
      cwd: process.cwd(),
      encoding: "utf8",
    },
  );
}

describe("localization CLI", () => {
  it("reports the Thailand market and seed research classification", () => {
    expect(run("market:report")).toContain("THAILAND");
    expect(run("keyword:research")).toContain("candidate");
  });

  it("validates the candidate terminology registry without creating approvals", () => {
    const output = run("terminology:validate", "--json");

    expect(JSON.parse(output)).toMatchObject({ ok: true, records: 3 });
  });

  it("returns a pending translation status", () => {
    const output = run("translation:status", "--json");

    expect(JSON.parse(output)).toMatchObject({
      status: "pending",
      approved: 0,
    });
  });

  it("validates JSON keyword and SERP imports instead of accepting any non-empty file", () => {
    expect(
      run(
        "keyword:import",
        "--input",
        "seo-lab/keywords/th/researched-2026-11-27.json",
        "--format",
        "json",
      ),
    ).toContain('"ok": true');
    expect(
      run("serp:import", "--input", "seo-lab/serp/researched-2026-11-27.json"),
    ).toContain('"ok": true');
  });

  it("reports retained SERP evidence without claiming live research", () => {
    expect(run("serp:report")).toContain("verified record");
    expect(run("competitor:report")).toContain("candidate SEO observation");
  });
});
