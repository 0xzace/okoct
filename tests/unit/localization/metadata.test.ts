import { describe, expect, it } from "vitest";

import type { LocalizedMetadata } from "../../../src/localization/types";
import { validateLocalizedMetadata } from "../../../src/localization/validation/metadata";

const metadata = (locale: LocalizedMetadata["locale"], suffix: string) => ({
  locale,
  title: `Weight management ${suffix}`,
  description: `Educational health information ${suffix}.`,
  h1: `Understand weight management ${suffix}`,
  slug: `weight-management-${locale}`,
  summary: `A source-led overview ${suffix}.`,
  primaryKeyword: `weight management ${suffix}`,
  secondaryKeywords: [`healthy weight ${suffix}`],
  searchIntent: "informational" as const,
});

describe("localized metadata", () => {
  it("accepts independent metadata for available locales", () => {
    expect(
      validateLocalizedMetadata([
        metadata("th", "ไทย"),
        metadata("en", "in Thailand"),
      ]),
    ).toEqual([]);
  });

  it("rejects duplicate locale entries and mechanically copied metadata", () => {
    const thai = metadata("th", "ไทย");
    const copied = { ...thai, locale: "en" as const };

    expect(validateLocalizedMetadata([thai, { ...thai }])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "LOCALIZED_METADATA_DUPLICATE_LOCALE",
        }),
      ]),
    );
    expect(validateLocalizedMetadata([thai, copied])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "LOCALIZED_METADATA_COPIED" }),
      ]),
    );
  });

  it("allows a missing translation without inventing metadata", () => {
    expect(validateLocalizedMetadata([metadata("th", "ไทย")])).toEqual([]);
  });

  it("reports missing required metadata fields", () => {
    const invalid = { ...metadata("th", "ไทย"), title: "" };

    expect(validateLocalizedMetadata([invalid])).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "LOCALIZED_METADATA_REQUIRED" }),
      ]),
    );
  });
});
