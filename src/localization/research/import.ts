import { isLocale } from "../../i18n/config";
import type { ValidationIssue } from "../types";
import type {
  KeywordResearchRecord,
  ResearchEvidenceState,
  ResearchImportResult,
  ResearchProvider,
} from "./types";

const RESEARCH_STATES: readonly ResearchEvidenceState[] = [
  "verified",
  "candidate",
  "inference",
  "pending",
  "blocked",
];

const RESEARCH_PROVIDERS: readonly ResearchProvider[] = [
  "google-keyword-planner",
  "google-trends",
  "google-autocomplete",
  "google-related-searches",
  "search-console",
  "openseo",
  "dataforseo",
  "ahrefs",
  "semrush",
  "manual",
  "user-supplied",
];

function issue(code: string, message: string): ValidationIssue {
  return { code, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function validateMetric(value: unknown, field: string): ValidationIssue[] {
  if (value === null) return [];
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return [
      issue(
        "RESEARCH_METRIC_INVALID",
        `${field} must be null or a non-negative number.`,
      ),
    ];
  }
  return [];
}

export function validateResearchRecord(value: unknown): ValidationIssue[] {
  if (!isRecord(value))
    return [
      issue("RESEARCH_RECORD_INVALID", "Research record must be an object."),
    ];

  const errors: ValidationIssue[] = [];
  const record = value as Partial<KeywordResearchRecord>;

  if (typeof record.id !== "string" || !/^KW-[A-Z0-9-]+$/.test(record.id)) {
    errors.push(
      issue(
        "RESEARCH_ID_INVALID",
        "Keyword research ID must use the KW- prefix.",
      ),
    );
  }
  if (typeof record.keyword !== "string" || record.keyword.trim() === "") {
    errors.push(issue("RESEARCH_KEYWORD_REQUIRED", "Keyword is required."));
  }
  if (typeof record.locale !== "string" || !isLocale(record.locale)) {
    errors.push(
      issue("RESEARCH_LOCALE_INVALID", "Keyword locale is unsupported."),
    );
  }
  if (record.market !== "TH") {
    errors.push(
      issue("RESEARCH_MARKET_MISMATCH", "Research record market must be TH."),
    );
  }
  if (record.searchEngine !== "google") {
    errors.push(
      issue(
        "RESEARCH_SEARCH_ENGINE_INVALID",
        "Research search engine must be google.",
      ),
    );
  }
  if (
    !RESEARCH_STATES.includes(record.evidenceState as ResearchEvidenceState)
  ) {
    errors.push(
      issue(
        "RESEARCH_EVIDENCE_STATE_INVALID",
        "Research evidence state is unsupported.",
      ),
    );
  }

  const source = isRecord(record.source) ? record.source : undefined;
  if (
    !source ||
    !RESEARCH_PROVIDERS.includes(source.provider as ResearchProvider)
  ) {
    errors.push(
      issue(
        "RESEARCH_PROVIDER_UNSUPPORTED",
        "Research provider is unsupported or missing.",
      ),
    );
  }
  if (
    !source ||
    typeof source.dataset !== "string" ||
    source.dataset.trim() === ""
  ) {
    errors.push(
      issue("RESEARCH_DATASET_REQUIRED", "Research dataset is required."),
    );
  }
  if (
    !source ||
    typeof source.method !== "string" ||
    source.method.trim() === ""
  ) {
    errors.push(
      issue("RESEARCH_METHOD_REQUIRED", "Research method is required."),
    );
  }
  if (
    !source ||
    typeof source.researchedAt !== "string" ||
    source.researchedAt.trim() === ""
  ) {
    errors.push(issue("RESEARCH_DATE_REQUIRED", "Research date is required."));
  }
  if (!source || !Array.isArray(source.limitations)) {
    errors.push(
      issue(
        "RESEARCH_LIMITATIONS_REQUIRED",
        "Research limitations are required.",
      ),
    );
  }

  const metrics = isRecord(record.metrics) ? record.metrics : undefined;
  for (const field of ["searchVolume", "keywordDifficulty", "cpc"] as const) {
    errors.push(...validateMetric(metrics?.[field], field));
  }

  return errors;
}

function parseNullableNumber(value: unknown): number | null {
  if (value === "" || value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return Number.NaN;
  return typeof value === "number" ? value : Number(value);
}

function fromRow(row: Record<string, string>): KeywordResearchRecord {
  return {
    id: row.id ?? "",
    keyword: row.keyword ?? "",
    locale: row.locale as KeywordResearchRecord["locale"],
    market: row.market as "TH",
    searchEngine: row.searchEngine as "google",
    intent: (row.intent || "") as KeywordResearchRecord["intent"],
    evidenceState: (row.evidenceState ||
      "") as KeywordResearchRecord["evidenceState"],
    topicId: row.topicId || null,
    source: {
      provider: (row.provider || "") as ResearchProvider,
      dataset: row.dataset || "",
      method: row.method || "",
      researchedAt: row.researchedAt || row.researchDate || "",
      sourceUrl: row.sourceUrl || null,
      limitations: row.limitations
        ? row.limitations.split("|").filter(Boolean)
        : null,
    },
    metrics: {
      searchVolume: parseNullableNumber(row.searchVolume),
      keywordDifficulty: parseNullableNumber(row.keywordDifficulty),
      cpc: parseNullableNumber(row.cpc),
    },
    serpFeatures: row.serpFeatures
      ? row.serpFeatures.split("|").filter(Boolean)
      : [],
  };
}

function parseCsv(input: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let closedQuote = false;

  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    const next = input[index + 1];
    if (quoted) {
      if (character === '"' && next === '"') {
        cell += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
        closedQuote = true;
      } else {
        cell += character;
      }
      continue;
    }
    if (closedQuote) {
      if (character !== "," && character !== "\n" && character !== "\r") {
        throw new Error("CSV contains characters after a closing quote");
      }
      closedQuote = false;
    } else if (character === '"') {
      if (cell !== "") throw new Error("CSV contains an unexpected quote");
      quoted = true;
      continue;
    }
    if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && next === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (cell || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  if (quoted) throw new Error("CSV contains an unterminated quoted field");

  const headers = rows.shift() ?? [];
  if (
    headers.length === 0 ||
    headers.some((header) => !header) ||
    new Set(headers).size !== headers.length
  ) {
    throw new Error("CSV headers must be non-empty and unique");
  }
  const dataRows = rows.filter((values) =>
    values.some((value) => value !== ""),
  );
  for (const values of dataRows) {
    if (values.length !== headers.length) {
      throw new Error("CSV row width does not match the header");
    }
  }
  return dataRows.map((values) =>
    Object.fromEntries(
      headers.map((header, index) => [header, values[index] ?? ""]),
    ),
  );
}

function parseInput(input: string, format: "json" | "csv"): unknown[] {
  if (format === "csv") return parseCsv(input).map(fromRow);
  const parsed: unknown = JSON.parse(input);
  if (!Array.isArray(parsed))
    throw new Error("JSON research import must be an array.");
  return parsed;
}

export function parseKeywordImport(
  input: string,
  format: "json" | "csv",
): ResearchImportResult {
  let values: unknown[];
  try {
    values = parseInput(input, format);
  } catch (error) {
    return {
      records: [],
      issues: [
        issue(
          "RESEARCH_IMPORT_INVALID",
          error instanceof Error ? error.message : String(error),
        ),
      ],
    };
  }

  const records = values as KeywordResearchRecord[];
  const issues = records.flatMap((record) => validateResearchRecord(record));
  const ids = new Set<string>();

  for (const record of records) {
    if (ids.has(record.id))
      issues.push(
        issue("RESEARCH_DUPLICATE_ID", `Duplicate research ID: ${record.id}.`),
      );
    ids.add(record.id);
  }

  return { records, issues };
}
