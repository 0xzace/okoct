const LOCALES = ["th", "en", "zh-Hans"];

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
    if (ids.has(record.id)) errors.push(`duplicate keyword ID: ${record.id}`);
    ids.add(record.id);
    if (record.market !== "TH")
      errors.push(`keyword market mismatch: ${record.id}`);
    if (!LOCALES.includes(record.locale))
      errors.push(`keyword locale invalid: ${record.id}`);
    if (record.metrics?.searchVolume !== null) {
      errors.push(`unknown search volume must remain null: ${record.id}`);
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
