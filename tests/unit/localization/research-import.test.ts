import { describe, expect, it } from "vitest";

import {
  parseKeywordImport,
  validateResearchRecord,
} from "../../../src/localization/research/import";
import type { KeywordResearchRecord } from "../../../src/localization/research/types";
import { validateSerpRecords } from "../../../scripts/localization/validate.mjs";

const record = (
  overrides: Partial<KeywordResearchRecord> = {},
): KeywordResearchRecord => ({
  id: "KW-TH-000001",
  keyword: "ปากกาลดน้ำหนัก",
  locale: "th",
  market: "TH",
  searchEngine: "google",
  intent: "informational",
  evidenceState: "candidate",
  topicId: null,
  source: {
    provider: "user-supplied",
    dataset: "V0.5 seed list",
    method: "manual seed transcription",
    researchedAt: "2026-11-27",
    sourceUrl: null,
    limitations: ["Seed candidate; demand metrics not researched."],
  },
  metrics: {
    searchVolume: null,
    keywordDifficulty: null,
    cpc: null,
  },
  serpFeatures: [],
  ...overrides,
});

describe("international research import", () => {
  it("accepts a candidate seed and preserves unknown metrics as null", () => {
    const result = parseKeywordImport(JSON.stringify([record()]), "json");

    expect(result.issues).toEqual([]);
    expect(result.records[0]).toMatchObject({
      id: "KW-TH-000001",
      evidenceState: "candidate",
      metrics: { searchVolume: null, keywordDifficulty: null, cpc: null },
    });
  });

  it("imports CSV records and supports quoted keywords", () => {
    const csv = [
      "id,keyword,locale,market,searchEngine,provider,dataset,method,evidenceState,researchedAt,limitations,searchVolume,keywordDifficulty,cpc",
      'KW-TH-000002,"GLP-1 คืออะไร",th,TH,google,manual,"V0.5 import","manual import",pending,2026-11-27,"candidate record",,,',
    ].join("\n");

    const result = parseKeywordImport(csv, "csv");

    expect(result.issues).toEqual([]);
    expect(result.records[0]).toMatchObject({
      id: "KW-TH-000002",
      keyword: "GLP-1 คืออะไร",
      evidenceState: "pending",
      metrics: { searchVolume: null, keywordDifficulty: null, cpc: null },
    });
  });

  it("rejects CSV rows that omit provenance instead of inventing defaults", () => {
    const csv = [
      "id,keyword,locale,market",
      'KW-TH-000003,"GLP-1 คืออะไร",th,TH',
    ].join("\n");

    const result = parseKeywordImport(csv, "csv");

    expect(result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "RESEARCH_SEARCH_ENGINE_INVALID",
        "RESEARCH_PROVIDER_UNSUPPORTED",
        "RESEARCH_DATASET_REQUIRED",
        "RESEARCH_METHOD_REQUIRED",
        "RESEARCH_DATE_REQUIRED",
        "RESEARCH_LIMITATIONS_REQUIRED",
      ]),
    );
  });

  it("rejects whitespace-only numeric metrics", () => {
    const csv = [
      "id,keyword,locale,market,searchEngine,provider,dataset,method,evidenceState,researchedAt,limitations,searchVolume,keywordDifficulty,cpc",
      'KW-TH-000004,"GLP-1 คืออะไร",th,TH,google,manual,"V0.5 import","manual import",pending,2026-11-27,"candidate record"," ",,',
    ].join("\n");

    const result = parseKeywordImport(csv, "csv");

    expect(result.issues.map((issue) => issue.code)).toContain(
      "RESEARCH_METRIC_INVALID",
    );
  });

  it("rejects malformed CSV rows and unterminated quotes", () => {
    const extraColumn = parseKeywordImport(
      "id,keyword\nKW-TH-000005,GLP-1,extra",
      "csv",
    );
    const unterminated = parseKeywordImport(
      'id,keyword\nKW-TH-000006,"GLP-1',
      "csv",
    );
    const unexpectedQuote = parseKeywordImport(
      'id,keyword\nKW-TH-000007,a"b"',
      "csv",
    );

    expect(extraColumn.issues[0]?.code).toBe("RESEARCH_IMPORT_INVALID");
    expect(unterminated.issues[0]?.code).toBe("RESEARCH_IMPORT_INVALID");
    expect(unexpectedQuote.issues[0]?.code).toBe("RESEARCH_IMPORT_INVALID");
  });

  it("rejects duplicates, market mismatch, unsupported providers, and invalid metrics", () => {
    const result = parseKeywordImport(
      JSON.stringify([
        record(),
        record({
          locale: "en",
          market: "US" as "TH",
          source: { ...record().source, provider: "unknown" as "manual" },
          metrics: { searchVolume: -1, keywordDifficulty: null, cpc: null },
        }),
      ]),
      "json",
    );

    expect(result.records).toHaveLength(2);
    expect(result.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "RESEARCH_DUPLICATE_ID",
        "RESEARCH_MARKET_MISMATCH",
        "RESEARCH_PROVIDER_UNSUPPORTED",
        "RESEARCH_METRIC_INVALID",
      ]),
    );
  });

  it("validates SERP evidence without inventing ranking data", () => {
    expect(
      validateResearchRecord({
        ...record(),
        evidenceState: "blocked",
        source: {
          ...record().source,
          method: "no authorized SERP source available",
          limitations: ["No SERP result was collected."],
        },
      }),
    ).toEqual([]);
  });

  it("rejects duplicate positions, empty verified SERPs, and unknown keyword IDs", () => {
    const issues = validateSerpRecords(
      [
        {
          id: "SERP-TH-000001",
          keywordId: "KW-UNKNOWN",
          keyword: "GLP-1",
          market: "TH",
          locale: "th",
          searchEngine: "google",
          device: "desktop",
          searchedAt: "2026-11-27",
          method: "test",
          evidenceState: "verified",
          serpFeatures: [],
          organicResults: [
            { position: 1, url: null, title: "One" },
            { position: 1, url: null, title: "Duplicate" },
          ],
          source: {
            provider: "openseo",
            dataset: "test",
            method: "test",
            researchedAt: "2026-11-27",
            sourceUrl: null,
            limitations: [],
          },
        },
        {
          id: "SERP-TH-000002",
          keywordId: "KW-TH-000001",
          keyword: "GLP-1",
          market: "TH",
          locale: "th",
          searchEngine: "google",
          device: "desktop",
          searchedAt: "2026-11-27",
          method: "test",
          evidenceState: "verified",
          serpFeatures: [],
          organicResults: [],
          source: {
            provider: "openseo",
            dataset: "test",
            method: "test",
            researchedAt: "2026-11-27",
            sourceUrl: null,
            limitations: [],
          },
        },
      ],
      new Set(["KW-TH-000001"]),
    );

    expect(issues).toEqual(
      expect.arrayContaining([
        "SERP keyword ID unknown: KW-UNKNOWN",
        "SERP positions must be unique: SERP-TH-000001",
        "verified SERP requires organic results: SERP-TH-000002",
      ]),
    );
  });

  it("returns an error instead of throwing when SERP results are missing", () => {
    expect(() =>
      validateSerpRecords([
        {
          id: "SERP-TH-000003",
          keywordId: "KW-TH-000001",
          keyword: "GLP-1",
          market: "TH",
          locale: "th",
          searchEngine: "google",
          device: "desktop",
          searchedAt: "2026-11-27",
          method: "test",
          evidenceState: "verified",
          serpFeatures: [],
          source: {
            provider: "openseo",
            dataset: "test",
            method: "test",
            researchedAt: "2026-11-27",
            sourceUrl: null,
            limitations: [],
          },
        },
      ]),
    ).not.toThrow();
  });
});
