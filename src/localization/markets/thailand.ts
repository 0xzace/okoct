import type { MarketConfig } from "../types";

export const THAILAND_MARKET: MarketConfig = {
  id: "THAILAND",
  countryCode: "TH",
  primaryLanguage: "th",
  supportedLanguages: ["th", "en", "zh-Hans"],
  searchEngine: "google",
  searchMarket: "Thailand",
  regulatoryJurisdiction: "Thailand",
  timezone: "Asia/Bangkok",
  localizedUrlStrategy: "subdirectory",
  contentPriority: { th: "P0", en: "P1", "zh-Hans": "P2" },
};
