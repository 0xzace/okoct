import type { Locale } from "../i18n/config";

export type LocalePriority = "P0" | "P1" | "P2";

export type SearchIntent =
  | "informational"
  | "navigational"
  | "commercial-investigation"
  | "transactional"
  | "mixed";

export type MarketConfig = {
  id: "THAILAND";
  countryCode: "TH";
  primaryLanguage: Locale;
  supportedLanguages: readonly Locale[];
  searchEngine: "google";
  searchMarket: string;
  regulatoryJurisdiction: string;
  timezone: "Asia/Bangkok";
  localizedUrlStrategy: "subdirectory";
  contentPriority: Readonly<Record<Locale, LocalePriority>>;
};

export type LocalizedMetadata = {
  locale: Locale;
  title: string;
  description: string;
  h1: string;
  slug: string;
  summary: string;
  primaryKeyword: string;
  secondaryKeywords: readonly string[];
  searchIntent: SearchIntent;
};

export type ValidationIssue = {
  code: string;
  message: string;
  locale?: Locale;
};
