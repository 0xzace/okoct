const LOCALES = ["th", "en", "zh-Hans"];
const INTENTS = [
  "informational",
  "navigational",
  "commercial-investigation",
  "transactional",
  "mixed",
  "unknown",
];
const EVIDENCE_STATES = [
  "verified",
  "candidate",
  "inference",
  "pending",
  "blocked",
];
const PROVIDERS = [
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

export function validateMarketRecord(record) {
  const errors = [];
  if (record.id !== "THAILAND") errors.push("market ID must be THAILAND");
  if (record.countryCode !== "TH")
    errors.push("market country code must be TH");
  if (record.primaryLanguage !== "th")
    errors.push("primary language must be th");
  if (JSON.stringify(record.supportedLanguages) !== JSON.stringify(LOCALES)) {
    errors.push("supported languages must be th, en, zh-Hans");
  }
  if (record.regulatoryJurisdiction !== "Thailand") {
    errors.push("regulatory jurisdiction must be Thailand");
  }
  return errors;
}

export function validateKeywordRecords(records) {
  const errors = [];
  const ids = new Set();
  for (const record of records) {
    if (typeof record.id !== "string" || !/^KW-[A-Z0-9-]+$/.test(record.id))
      errors.push(`keyword ID invalid: ${record.id ?? "missing"}`);
    if (ids.has(record.id)) errors.push(`duplicate keyword ID: ${record.id}`);
    ids.add(record.id);
    if (typeof record.keyword !== "string" || !record.keyword.trim())
      errors.push(`keyword text missing: ${record.id}`);
    if (record.market !== "TH")
      errors.push(`keyword market mismatch: ${record.id}`);
    if (!LOCALES.includes(record.locale))
      errors.push(`keyword locale invalid: ${record.id}`);
    if (record.searchEngine !== "google")
      errors.push(`keyword search engine invalid: ${record.id}`);
    if (!INTENTS.includes(record.intent))
      errors.push(`keyword intent invalid: ${record.id}`);
    if (!EVIDENCE_STATES.includes(record.evidenceState))
      errors.push(`keyword evidence state invalid: ${record.id}`);

    const source = record.source;
    if (!source || !PROVIDERS.includes(source.provider))
      errors.push(`keyword provider invalid: ${record.id}`);
    for (const field of ["dataset", "method", "researchedAt"]) {
      if (!source?.[field])
        errors.push(`keyword provenance missing ${field}: ${record.id}`);
    }
    if (!Array.isArray(source?.limitations))
      errors.push(`keyword limitations missing: ${record.id}`);

    const metrics = record.metrics;
    for (const field of ["searchVolume", "keywordDifficulty", "cpc"]) {
      if (!metrics || !Object.hasOwn(metrics, field)) {
        errors.push(`keyword metric missing ${field}: ${record.id}`);
      }
    }
    for (const field of [
      "searchVolume",
      "keywordDifficulty",
      "cpc",
      "paidCompetition",
    ]) {
      const value = metrics?.[field];
      if (
        value !== null &&
        value !== undefined &&
        (typeof value !== "number" || !Number.isFinite(value) || value < 0)
      ) {
        errors.push(`keyword metric invalid ${field}: ${record.id}`);
      }
    }
  }
  return errors;
}

function parseCsv(input) {
  const rows = [];
  let row = [];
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

function nullableNumber(value) {
  if (value === "" || value === undefined || value === null) return null;
  if (typeof value === "string" && value.trim() === "") return Number.NaN;
  return Number(value);
}

function csvKeywordRecords(input) {
  return parseCsv(input).map((row) => ({
    id: row.id ?? "",
    keyword: row.keyword ?? "",
    locale: row.locale ?? "",
    market: row.market ?? "",
    searchEngine: row.searchEngine || "",
    intent: row.intent || "",
    evidenceState: row.evidenceState || "",
    topicId: row.topicId || null,
    source: {
      provider: row.provider || "",
      dataset: row.dataset || "",
      method: row.method || "",
      researchedAt: row.researchedAt || row.researchDate || "",
      sourceUrl: row.sourceUrl || null,
      limitations: row.limitations
        ? row.limitations.split("|").filter(Boolean)
        : null,
    },
    metrics: {
      searchVolume: nullableNumber(row.searchVolume),
      keywordDifficulty: nullableNumber(row.keywordDifficulty),
      cpc: nullableNumber(row.cpc),
      paidCompetition: nullableNumber(row.paidCompetition),
    },
    serpFeatures: row.serpFeatures
      ? row.serpFeatures.split("|").filter(Boolean)
      : [],
  }));
}

export function parseKeywordImport(input, format) {
  if (!["json", "csv"].includes(format)) {
    return {
      records: [],
      errors: [`unsupported keyword import format: ${format}`],
    };
  }
  let records;
  try {
    records = format === "csv" ? csvKeywordRecords(input) : JSON.parse(input);
  } catch (error) {
    return {
      records: [],
      errors: [error instanceof Error ? error.message : String(error)],
    };
  }
  if (!Array.isArray(records) && Array.isArray(records?.records)) {
    records = records.records;
  }
  if (!Array.isArray(records))
    return { records: [], errors: ["keyword import must be an array"] };
  return { records, errors: validateKeywordRecords(records) };
}

/** 校验 SERP records。 @param {unknown[]} records @param {Set<string> | null} [keywordIds] @returns {string[]} */
export function validateSerpRecords(records, keywordIds = null) {
  const errors = [];
  const ids = new Set();
  for (const record of records) {
    if (!/^SERP-[A-Z0-9-]+$/.test(record.id ?? ""))
      errors.push(`SERP ID invalid: ${record.id ?? "missing"}`);
    if (ids.has(record.id)) errors.push(`duplicate SERP ID: ${record.id}`);
    ids.add(record.id);
    if (
      !record.keyword ||
      record.market !== "TH" ||
      !LOCALES.includes(record.locale)
    )
      errors.push(`SERP market/locale/keyword invalid: ${record.id}`);
    if (
      !/^KW-[A-Z0-9-]+$/.test(record.keywordId ?? "") ||
      record.searchEngine !== "google" ||
      !["desktop", "mobile"].includes(record.device)
    )
      errors.push(`SERP typed fields missing: ${record.id}`);
    if (keywordIds && !keywordIds.has(record.keywordId)) {
      errors.push(`SERP keyword ID unknown: ${record.keywordId}`);
    }
    if (
      !record.searchedAt ||
      Number.isNaN(Date.parse(record.searchedAt)) ||
      !record.method
    )
      errors.push(`SERP provenance missing: ${record.id}`);
    if (!Array.isArray(record.organicResults))
      errors.push(`SERP organic results missing: ${record.id}`);
    if (!EVIDENCE_STATES.includes(record.evidenceState))
      errors.push(`SERP evidence state invalid: ${record.id}`);
    if (!Array.isArray(record.serpFeatures))
      errors.push(`SERP features missing: ${record.id}`);
    if (
      !record.source ||
      record.source.provider !== "openseo" ||
      !record.source.dataset ||
      !record.source.researchedAt ||
      !Array.isArray(record.source.limitations)
    )
      errors.push(`SERP source provenance missing: ${record.id}`);
    for (const result of record.organicResults ?? []) {
      if (
        !Number.isInteger(result.position) ||
        result.position < 1 ||
        !result.title ||
        (result.url !== null &&
          (typeof result.url !== "string" ||
            !/^https?:\/\//.test(result.url))) ||
        (result.domain !== undefined && typeof result.domain !== "string") ||
        (result.seenIn !== undefined &&
          (!Number.isInteger(result.seenIn) || result.seenIn < 1))
      ) {
        errors.push(`SERP organic result invalid: ${record.id}`);
      }
    }
    const positions = (record.organicResults ?? []).map(
      (result) => result.position,
    );
    if (new Set(positions).size !== positions.length) {
      errors.push(`SERP positions must be unique: ${record.id}`);
    }
    if (
      record.evidenceState === "verified" &&
      Array.isArray(record.organicResults) &&
      record.organicResults.length === 0
    ) {
      errors.push(`verified SERP requires organic results: ${record.id}`);
    }
  }
  return errors;
}

export function validateTerminologyRecords(records) {
  const errors = [];
  for (const record of records) {
    for (const locale of LOCALES) {
      if (!record.translations?.[locale]?.term) {
        errors.push(`terminology locale missing: ${record.id}/${locale}`);
      }
    }
    if (
      record.status === "medical-reviewed" &&
      !record.medicalReview?.reviewerId
    ) {
      errors.push(`medical reviewer missing: ${record.id}`);
    }
  }
  return errors;
}

export function validateRegulatoryRecords(records) {
  const errors = [];
  const ids = new Set();
  for (const record of records) {
    if (!/^SRC-[A-Z0-9-]+$/.test(record.id ?? ""))
      errors.push(`regulatory ID invalid: ${record.id ?? "missing"}`);
    if (ids.has(record.id))
      errors.push(`duplicate regulatory ID: ${record.id}`);
    ids.add(record.id);
    if (!record.publisher || !record.jurisdiction || !record.documentType)
      errors.push(`regulatory provenance missing: ${record.id}`);
    try {
      const url = new URL(record.url);
      if (!/^https?:$/.test(url.protocol))
        throw new Error("unsupported protocol");
    } catch {
      errors.push(`regulatory URL invalid: ${record.id}`);
    }
    if (
      !record.accessDate ||
      !["pending", "verified", "deprecated"].includes(record.verificationStatus)
    )
      errors.push(`regulatory status/date invalid: ${record.id}`);
    if (!Array.isArray(record.applicableTopics))
      errors.push(`regulatory topics missing: ${record.id}`);
  }
  return errors;
}

export function validateTranslationReviews(records, currentRevisions = []) {
  const errors = [];
  const current = new Map(
    currentRevisions.map((record) => [record.id, record]),
  );
  for (const record of records) {
    if (!record.sourceArticleId || !record.targetArticleId)
      errors.push("translation article IDs are required");
    if (!Number.isInteger(record.sourceRevision) || record.sourceRevision < 1)
      errors.push(
        `translation source revision invalid: ${record.targetArticleId ?? "missing"}`,
      );
    if (!Number.isInteger(record.targetRevision) || record.targetRevision < 1)
      errors.push(
        `translation target revision invalid: ${record.targetArticleId ?? "missing"}`,
      );
    if (!record.contentHash || !record.reviewerId)
      errors.push(
        `translation reviewer/hash missing: ${record.targetArticleId ?? "missing"}`,
      );
    if (!Array.isArray(record.reviewScope) || record.reviewScope.length === 0)
      errors.push(
        `translation review scope missing: ${record.targetArticleId ?? "missing"}`,
      );
    if (!record.reviewDate || Number.isNaN(Date.parse(record.reviewDate)))
      errors.push(
        `translation review date invalid: ${record.targetArticleId ?? "missing"}`,
      );
    if (records.length > 0) {
      const source = current.get(record.sourceArticleId);
      const target = current.get(record.targetArticleId);
      if (!source || !target) {
        errors.push(
          `translation current revision missing: ${record.targetArticleId ?? "missing"}`,
        );
      } else {
        if (
          source.revision !== record.sourceRevision ||
          target.revision !== record.targetRevision
        ) {
          errors.push(
            `translation current revision mismatch: ${record.targetArticleId}`,
          );
        }
        if (source.contentHash !== record.contentHash) {
          errors.push(
            `translation current hash mismatch: ${record.targetArticleId}`,
          );
        }
      }
    }
  }
  return errors;
}

export function validateRegulatoryUsages(usages, sources) {
  const errors = [];
  const sourceIds = new Map(sources.map((source) => [source.id, source]));
  for (const usage of usages) {
    if (!/^REGUSE-[A-Z0-9-]+$/.test(usage.id ?? "")) {
      errors.push(`regulatory usage ID invalid: ${usage.id ?? "missing"}`);
    }
    if (!usage.articleId || !usage.claim) {
      errors.push(`regulatory usage linkage missing: ${usage.id ?? "missing"}`);
    }
    const source = sourceIds.get(usage.sourceId);
    if (!source) {
      errors.push(
        `regulatory usage source missing: ${usage.sourceId ?? "missing"}`,
      );
      continue;
    }
    if (
      !usage.jurisdiction ||
      usage.jurisdiction !== source.jurisdiction ||
      source.jurisdiction !== "Thailand"
    ) {
      errors.push(`regulatory usage jurisdiction mismatch: ${usage.sourceId}`);
    }
    if (source.verificationStatus !== "verified") {
      errors.push(`regulatory usage source is not verified: ${usage.sourceId}`);
    }
  }
  return errors;
}
