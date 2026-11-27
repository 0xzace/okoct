import type { LocalizedMetadata, ValidationIssue } from "../types";

const REQUIRED_FIELDS: readonly (keyof LocalizedMetadata)[] = [
  "locale",
  "title",
  "description",
  "h1",
  "slug",
  "summary",
  "primaryKeyword",
  "secondaryKeywords",
  "searchIntent",
];

function comparableText(entry: LocalizedMetadata): string {
  return JSON.stringify({
    title: entry.title,
    description: entry.description,
    h1: entry.h1,
    slug: entry.slug,
    summary: entry.summary,
    primaryKeyword: entry.primaryKeyword,
    secondaryKeywords: entry.secondaryKeywords,
    searchIntent: entry.searchIntent,
  });
}

export function validateLocalizedMetadata(
  metadata: readonly Partial<LocalizedMetadata>[],
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const locales = new Set<string>();
  const fingerprints = new Map<string, string>();

  for (const entry of metadata) {
    const locale = entry.locale;
    const issueLocale = locale;

    for (const field of REQUIRED_FIELDS) {
      const value = entry[field];
      const emptyArray = Array.isArray(value) && value.length === 0;

      if (value === undefined || value === null || value === "" || emptyArray) {
        const issue: ValidationIssue = {
          code: "LOCALIZED_METADATA_REQUIRED",
          message: `Localized metadata is missing ${String(field)}.`,
        };
        if (issueLocale) issue.locale = issueLocale;
        issues.push(issue);
      }
    }

    if (!locale || locales.has(locale)) {
      const issue: ValidationIssue = {
        code: "LOCALIZED_METADATA_DUPLICATE_LOCALE",
        message:
          "Localized metadata must contain at most one entry per locale.",
      };
      if (issueLocale) issue.locale = issueLocale;
      issues.push(issue);
    } else {
      locales.add(locale);
    }

    if (
      locale &&
      entry.title &&
      entry.description &&
      entry.h1 &&
      entry.slug &&
      entry.summary &&
      entry.primaryKeyword &&
      entry.secondaryKeywords &&
      entry.searchIntent
    ) {
      const fingerprint = comparableText(entry as LocalizedMetadata);
      const previousLocale = fingerprints.get(fingerprint);

      if (previousLocale && previousLocale !== locale) {
        issues.push({
          code: "LOCALIZED_METADATA_COPIED",
          message: `Metadata for ${locale} is identical to ${previousLocale}.`,
          locale,
        });
      } else {
        fingerprints.set(fingerprint, locale);
      }
    }
  }

  return issues;
}
