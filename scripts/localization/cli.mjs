import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { crawlDist } from "../seo/engine.mjs";
import { analyzeInternational } from "./international.mjs";
import {
  parseKeywordImport,
  validateKeywordRecords,
  validateMarketRecord,
  validateRegulatoryRecords,
  validateRegulatoryUsages,
  validateSerpRecords,
  validateTerminologyRecords,
  validateTranslationReviews,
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
    const serp = await readJson("seo-lab/serp/researched-2026-11-27.json");
    const serpRecords = serp.records.map((record) => ({
      ...record,
      market: record.market ?? serp.market,
      locale: record.locale ?? serp.locale,
    }));
    const keywordIds = new Set([
      ...records.map((record) => record.id),
      ...researched.records.map((record) => record.id),
    ]);
    const errors = [
      ...validateKeywordRecords(records),
      ...validateKeywordRecords(researched.records),
      ...validateSerpRecords(serpRecords, keywordIds),
    ];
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
    const records = await readJson(
      "editorial/translation-reviews/records.json",
    );
    const currentRevisions = await readJson(
      "editorial/translation-reviews/current-revisions.json",
    );
    const reviewErrors = validateTranslationReviews(records, currentRevisions);
    if (reviewErrors.length > 0) return fail(reviewErrors.join("; "));
    const approved = records.filter(
      (record) => record.status === "approved",
    ).length;
    output({
      status:
        records.length > 0 && approved === records.length
          ? "approved"
          : "pending",
      approved,
      records: records.length,
      message:
        records.length > 0
          ? "Translation review status is derived from Git records."
          : "No professional translation review records are present.",
    });
    return;
  }

  if (command === "localization:validate") {
    const market = await readJson("seo-lab/markets/thailand/market.json");
    const keywords = await loadKeywordSeeds();
    const researched = await readJson(
      "seo-lab/keywords/th/researched-2026-11-27.json",
    );
    const terminology = await readJson("editorial/terminology/registry.json");
    const regulatory = await readJson(
      "editorial/regulatory-research/sources.json",
    );
    const translationReviews = await readJson(
      "editorial/translation-reviews/records.json",
    );
    const currentRevisions = await readJson(
      "editorial/translation-reviews/current-revisions.json",
    );
    const regulatoryUsages = await readJson(
      "seo-lab/localization/regulatory-usage.json",
    );
    const serp = await readJson("seo-lab/serp/researched-2026-11-27.json");
    const serpRecords = serp.records.map((record) => ({
      ...record,
      market: record.market ?? serp.market,
      locale: record.locale ?? serp.locale,
    }));
    const keywordIds = new Set([
      ...keywords.map((record) => record.id),
      ...researched.records.map((record) => record.id),
    ]);
    const errors = [
      ...validateMarketRecord(market),
      ...validateKeywordRecords(keywords),
      ...validateKeywordRecords(researched.records),
      ...validateSerpRecords(serpRecords, keywordIds),
      ...validateTerminologyRecords(terminology),
      ...validateRegulatoryRecords(regulatory),
      ...validateTranslationReviews(translationReviews, currentRevisions),
      ...validateRegulatoryUsages(regulatoryUsages, regulatory),
    ];
    if (errors.length > 0) return fail(errors.join("; "));
    output({
      ok: true,
      market: market.id,
      keywords: keywords.length,
      researchedKeywords: researched.records.length,
      serpRecords: serpRecords.length,
      terminology: terminology.length,
      regulatorySources: regulatory.length,
      translationReviews: translationReviews.length,
    });
    return;
  }

  if (command === "localization:audit") {
    const crawl = await crawlDist({ dist: resolve(option("dist", "dist")) });
    const translationReviews = await readJson(
      "editorial/translation-reviews/records.json",
    );
    const currentRevisions = await readJson(
      "editorial/translation-reviews/current-revisions.json",
    );
    const regulatorySources = await readJson(
      "editorial/regulatory-research/sources.json",
    );
    const regulatoryUsages = await readJson(
      "seo-lab/localization/regulatory-usage.json",
    );
    const keywordMappings = await readJson(
      "seo-lab/localization/keyword-mappings.json",
    );
    const usageErrors = [
      ...validateTranslationReviews(translationReviews, currentRevisions),
      ...validateRegulatoryUsages(regulatoryUsages, regulatorySources),
    ];
    if (usageErrors.length > 0) return fail(usageErrors.join("; "));
    const regulatoryById = new Map(
      regulatorySources.map((source) => [source.id, source]),
    );
    const currentById = new Map(
      currentRevisions.map((record) => [record.id, record]),
    );
    const auditTranslations = translationReviews.map((record) => ({
      sourceArticleId: record.sourceArticleId,
      targetArticleId: record.targetArticleId,
      sourceRevision: currentById.get(record.sourceArticleId)?.revision,
      targetRevision: currentById.get(record.targetArticleId)?.revision,
      sourceContentHash: currentById.get(record.sourceArticleId)?.contentHash,
      targetPublished: record.status === "approved",
      review: {
        sourceRevision: record.sourceRevision,
        targetRevision: record.targetRevision,
        contentHash: record.contentHash,
        reviewerId: record.reviewerId,
        reviewScope: record.reviewScope,
        reviewDate: record.reviewDate,
      },
    }));
    const report = {
      evidenceState: "verified",
      source: "local static dist",
      issues: analyzeInternational({
        pages: crawl.pages,
        translations: auditTranslations,
        keywordMappings,
        regulatoryReferences: regulatoryUsages.map((usage) => ({
          ...usage,
          ...regulatoryById.get(usage.sourceId),
        })),
      }),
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

  if (command === "serp:report") {
    const report = await readJson("seo-lab/serp/researched-2026-11-27.json");
    const serpRecords = report.records.map((record) => ({
      ...record,
      market: record.market ?? report.market,
      locale: record.locale ?? report.locale,
    }));
    const seedKeywords = await loadKeywordSeeds();
    const researchedKeywords = await readJson(
      "seo-lab/keywords/th/researched-2026-11-27.json",
    );
    const keywordIds = new Set([
      ...seedKeywords.map((record) => record.id),
      ...researchedKeywords.records.map((record) => record.id),
    ]);
    const serpErrors = validateSerpRecords(serpRecords, keywordIds);
    if (serpErrors.length > 0) return fail(serpErrors.join("; "));
    const verified = report.records.filter(
      (record) => record.evidenceState === "verified",
    ).length;
    output(
      { ...report, status: verified > 0 ? "verified" : "pending" },
      `SERP report: ${verified} verified record(s), ${report.records.length - verified} pending record(s)`,
    );
    return;
  }

  if (command === "competitor:report") {
    const report = await readJson(
      "seo-lab/competitors/observed-2026-11-27.json",
    );
    output(
      report,
      `Competitor report: ${report.records.length} candidate SEO observation(s)`,
    );
    return;
  }

  if (["keyword:import", "serp:import"].includes(command)) {
    const input = option("input");
    if (!input) return fail(`${command} requires --input`);
    const source = await readFile(resolve(root, input), "utf8");
    if (!source.trim()) return fail(`${command} input is empty`);
    if (command === "keyword:import") {
      const format = option("format", input.endsWith(".csv") ? "csv" : "json");
      const result = parseKeywordImport(source, format);
      if (result.errors.length > 0) return fail(result.errors.join("; "));
      output({
        ok: true,
        records: result.records.length,
        changed: false,
        message:
          "Import validation passed; no approval or publication record was created.",
      });
      return;
    }
    let serpRecords;
    let serpDocument;
    try {
      serpDocument = JSON.parse(source);
    } catch (error) {
      return fail(error instanceof Error ? error.message : String(error));
    }
    if (Array.isArray(serpDocument)) {
      serpRecords = serpDocument;
    } else if (Array.isArray(serpDocument?.records)) {
      serpRecords = serpDocument.records.map((record) => ({
        ...record,
        market: record.market ?? serpDocument.market,
        locale: record.locale ?? serpDocument.locale,
      }));
    }
    if (!Array.isArray(serpRecords))
      return fail("SERP import must be an array");
    const seedKeywords = await loadKeywordSeeds();
    const researchedKeywords = await readJson(
      "seo-lab/keywords/th/researched-2026-11-27.json",
    );
    const keywordIds = new Set([
      ...seedKeywords.map((record) => record.id),
      ...researchedKeywords.records.map((record) => record.id),
    ]);
    const serpErrors = validateSerpRecords(serpRecords, keywordIds);
    if (serpErrors.length > 0) return fail(serpErrors.join("; "));
    output({
      ok: true,
      records: serpRecords.length,
      changed: false,
      message:
        "Import validation passed; no approval or publication record was created.",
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
