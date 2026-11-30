import { describe, expect, it } from "vitest";

import { analyzeInternational } from "../../scripts/localization/international.mjs";

const page = (
  url: string,
  language: string,
  alternates: { hreflang: string; href: string }[] = [],
) => ({
  url,
  language,
  title: `${language} title`,
  description: `${language} description`,
  canonical: url,
  alternates,
  noindex: false,
});

describe("international SEO audit", () => {
  it("accepts reciprocal two-language and three-language relationships", () => {
    const th = "https://okoct.com/th/articles/glp-1/";
    const en = "https://okoct.com/en/articles/glp-1/";
    const zh = "https://okoct.com/zh/articles/glp-1/";
    const alternates = [
      { hreflang: "th", href: th },
      { hreflang: "en", href: en },
      { hreflang: "zh-Hans", href: zh },
    ];

    expect(
      analyzeInternational({
        pages: [
          page(th, "th", alternates),
          page(en, "en", alternates),
          page(zh, "zh-Hans", alternates),
        ],
        translations: [
          {
            sourceArticleId: "ART-TH",
            targetArticleId: "ART-EN",
            sourceRevision: 1,
            targetRevision: 1,
            sourceContentHash: "hash-1",
            targetPublished: true,
            review: {
              sourceRevision: 1,
              targetRevision: 1,
              contentHash: "hash-1",
              reviewerId: "REV-1",
              reviewScope: ["language"],
              reviewDate: "2026-11-27",
            },
          },
        ],
        keywordMappings: [th, en, zh].map((url) => ({
          url,
          locale: "th",
          primaryKeyword: "glp-1",
        })),
        regulatoryReferences: [
          { url: "https://www.fda.moph.go.th/", jurisdiction: "Thailand" },
        ],
      }),
    ).toEqual([]);
  });

  it("reports missing targets and invalid locale codes", () => {
    const source = "https://okoct.com/th/articles/glp-1/";
    const issues = analyzeInternational({
      pages: [
        page(source, "xx", [
          { hreflang: "en", href: "https://okoct.com/en/articles/glp-1/" },
        ]),
      ],
    });

    expect(issues.map((issue) => issue.ruleId)).toEqual(
      expect.arrayContaining(["I18N_LOCALE_INVALID", "I18N_HREFLANG_TARGET"]),
    );
  });

  it("rejects a hreflang code that points to a page in another locale", () => {
    const th = "https://okoct.com/th/articles/glp-1/";
    const en = "https://okoct.com/en/articles/glp-1/";
    const issues = analyzeInternational({
      pages: [
        page(th, "th", [{ hreflang: "en", href: th }]),
        page(en, "en", [
          { hreflang: "en", href: en },
          { hreflang: "th", href: th },
        ]),
      ],
    });

    expect(issues.map((issue) => issue.ruleId)).toContain(
      "I18N_HREFLANG_LANGUAGE",
    );
  });

  it("blocks unpublished translations, revision mismatches, missing mappings, and foreign jurisdiction references", () => {
    const source = "https://okoct.com/th/articles/glp-1/";
    const target = "https://okoct.com/en/articles/glp-1/";
    const issues = analyzeInternational({
      pages: [
        page(source, "th", [{ hreflang: "en", href: target }]),
        page(target, "en"),
      ],
      translations: [
        {
          sourceArticleId: "ART-TH",
          targetArticleId: "ART-EN",
          sourceRevision: 2,
          targetRevision: 1,
          targetPublished: false,
          review: { sourceRevision: 1, targetRevision: 1, contentHash: "old" },
        },
      ],
      keywordMappings: [],
      regulatoryReferences: [
        { url: "https://example.com/source", jurisdiction: "United States" },
      ],
    });

    expect(issues.map((issue) => issue.ruleId)).toEqual(
      expect.arrayContaining([
        "I18N_UNPUBLISHED_TRANSLATION",
        "I18N_TRANSLATION_REVISION_MISMATCH",
        "I18N_KEYWORD_MAPPING_MISSING",
        "I18N_JURISDICTION_MISMATCH",
      ]),
    );
  });

  it("requires a self hreflang and a real translation review record", () => {
    const source = "https://okoct.com/th/articles/glp-1/";
    const issues = analyzeInternational({
      pages: [page(source, "th", [])],
      translations: [
        {
          sourceArticleId: "ART-TH",
          targetArticleId: "ART-EN",
          sourceRevision: 1,
          targetRevision: 1,
          targetPublished: true,
          review: {
            sourceRevision: 1,
            targetRevision: 1,
            contentHash: "hash-1",
          },
        },
      ],
    });

    expect(issues.map((issue) => issue.ruleId)).toEqual(
      expect.arrayContaining([
        "I18N_HREFLANG_SELF",
        "I18N_TRANSLATION_REVIEW_REQUIRED",
      ]),
    );
  });
});
