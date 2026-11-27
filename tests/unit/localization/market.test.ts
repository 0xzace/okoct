import { describe, expect, it } from "vitest";

import { DEFAULT_LOCALE, LOCALE_PREFIXES } from "../../../src/i18n/config";
import { getLocalizedPath, getRouteLocales } from "../../../src/i18n/routes";
import { THAILAND_MARKET } from "../../../src/localization/markets/thailand";

describe("Thailand market configuration", () => {
  it("declares the Thailand locale and research contract", () => {
    expect(THAILAND_MARKET).toMatchObject({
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
    });
  });

  it("keeps stable locale prefixes and does not force missing translations", () => {
    expect(DEFAULT_LOCALE).toBe("th");
    expect(LOCALE_PREFIXES).toEqual({ th: "th", en: "en", "zh-Hans": "zh" });
    expect(getLocalizedPath("home", "th")).toBe("/th/");
    expect(getLocalizedPath("home", "en")).toBe("/en/");
    expect(getLocalizedPath("home", "zh-Hans")).toBe("/zh/");
    expect(getRouteLocales("safety")).toEqual(["th", "en"]);
    expect(getLocalizedPath("safety", "zh-Hans")).toBeUndefined();
  });
});
