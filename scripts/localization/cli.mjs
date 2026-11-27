import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { crawlDist } from "../seo/engine.mjs";
import { analyzeInternational } from "./international.mjs";
import {
  validateKeywordRecords,
  validateMarketRecord,
  validateTerminologyRecords,
} from "./validate.mjs";
import { renderEvidenceReport } from "./report.mjs";

const [command = "help", ...args] = process.argv.slice(2);
const json = args.includes("--json");
const root = resolve(process.cwd());

function option(name, fallback = "") {
  const index = args.indexOf(`--${name}`);
  return index >= 0 ? (args[index + 1] ?? fallback) : fallback;
}

async function readJson(path) {
  return JSON.parse(await readFile(resolve(root, path), "utf8"));
}

function output(value, text = JSON.stringify(value, null, 2)) {
  console.log(json ? JSON.stringify(value, null, 2) : text);
}

function fail(message) {
  console.error(`[localization] error: ${message}`);
  process.exitCode = 1;
}

async function loadKeywordSeeds() {
  const files = [
    "seo-lab/keywords/th/seed-keywords.json",
    "seo-lab/keywords/en/seed-keywords.json",
    "seo-lab/keywords/zh/seed-keywords.json",
  ];
  return (await Promise.all(files.map(readJson))).flat();
}

async function run() {
  if (command === "market:report") {
    const market = await readJson("seo-lab/markets/thailand/market.json");
    const errors = validateMarketRecord(market);
    if (errors.length > 0) return fail(errors.join("; "));
    output(
      market,
      renderEvidenceReport("Thailand market report", [
        {
          title: "Market",
          body: `Market ID: ${market.id}\n\nState: ${market.status}\n\nSource: ${market.source}`,
        },
        {
          title: "Limitations",
          body: market.limitations.map((value) => `- ${value}`).join("\n"),
        },
      ]),
    );
    return;
  }

  if (command === "keyword:research") {
    const records = await loadKeywordSeeds();
    const researched = await readJson(
      "seo-lab/keywords/th/researched-2026-11-27.json",
    );
    const errors = validateKeywordRecords(records);
    if (errors.length > 0) return fail(errors.join("; "));
    const byState = Object.groupBy(records, (record) => record.evidenceState);
    output(
      {
        total: records.length,
        states: Object.fromEntries(
          Object.entries(byState).map(([key, values]) => [key, values.length]),
        ),
        researchedExactKeywords: researched.records.filter(
          (record) => record.evidenceState === "verified",
        ).length,
      },
      renderEvidenceReport("Thailand keyword research", [
        {
          title: "Candidate data",
          body: `${records.length} candidate seed records; no demand metrics were assigned.`,
        },
        {
          title: "Verified data",
          body: `${researched.records.filter((record) => record.evidenceState === "verified").length} exact Thai keyword records contain provider metrics; see the repository evidence file.`,
        },
        {
          title: "Pending",
          body: "English and Chinese metrics, Search Console data, and additional Thai research remain pending.",
        },
      ]),
    );
    return;
  }

  if (command === "terminology:validate") {
    const records = await readJson("editorial/terminology/registry.json");
    const errors = validateTerminologyRecords(records);
    if (errors.length > 0) return fail(errors.join("; "));
    output({
      ok: true,
      records: records.length,
      approved: records.filter((record) => record.status === "medical-reviewed")
        .length,
    });
    return;
  }

  if (command === "translation:status") {
    output({
      status: "pending",
      approved: 0,
      records: 0,
      message: "No professional translation review records are present.",
    });
    return;
  }

  if (command === "localization:validate") {
    const market = await readJson("seo-lab/markets/thailand/market.json");
    const keywords = await loadKeywordSeeds();
    const terminology = await readJson("editorial/terminology/registry.json");
    const errors = [
      ...validateMarketRecord(market),
      ...validateKeywordRecords(keywords),
      ...validateTerminologyRecords(terminology),
    ];
    if (errors.length > 0) return fail(errors.join("; "));
    output({
      ok: true,
      market: market.id,
      keywords: keywords.length,
      terminology: terminology.length,
    });
    return;
  }

  if (command === "localization:audit") {
    const crawl = await crawlDist({ dist: resolve(option("dist", "dist")) });
    const report = {
      generatedAt: new Date().toISOString(),
      evidenceState: "verified",
      source: "local static dist",
      issues: analyzeInternational({ pages: crawl.pages }),
    };
    await mkdir(resolve(root, "seo-lab/reports"), { recursive: true });
    await writeFile(
      resolve(root, "seo-lab/reports/INTERNATIONAL-SEO-AUDIT.json"),
      `${JSON.stringify(report, null, 2)}\n`,
    );
    output(
      report,
      `International SEO audit: ${report.issues.length === 0 ? "PASS" : "BLOCK"}`,
    );
    if (report.issues.length > 0) process.exitCode = 1;
    return;
  }

  if (["serp:report", "competitor:report"].includes(command)) {
    output({
      status: "pending",
      evidenceState: "blocked",
      message: "No authorized external research records are present.",
    });
    return;
  }

  if (["keyword:import", "serp:import"].includes(command)) {
    const input = option("input");
    if (!input) return fail(`${command} requires --input`);
    const source = await readFile(resolve(root, input), "utf8");
    if (!source.trim()) return fail(`${command} input is empty`);
    output({
      ok: true,
      changed: false,
      message:
        "Import validation is report-only; no approval or publication record was created.",
    });
    return;
  }

  output({
    commands: [
      "market:report",
      "keyword:research",
      "keyword:import",
      "serp:import",
      "serp:report",
      "competitor:report",
      "terminology:validate",
      "localization:validate",
      "localization:audit",
      "translation:status",
    ],
  });
}

run().catch((error) =>
  fail(error instanceof Error ? error.message : String(error)),
);
