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
});
