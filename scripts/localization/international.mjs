const LOCALES = new Set(["th", "en", "zh-Hans"]);
const HREFLANG_CODES = new Set(["th", "en", "zh-Hans", "x-default"]);

function issue(ruleId, url, description, evidence, suggestedFix) {
  return {
    ruleId,
    category: "International SEO",
    severity: "Error",
    url,
    description,
    evidence,
    suggestedFix,
    ruleVersion: "0.5.0",
  };
}

function isContentPage(url) {
  return /\/(articles|topics)\//.test(url);
}

function isRootEntry(url) {
  try {
    return new URL(url).pathname === "/";
  } catch {
    return false;
  }
}

/** 审计国际化静态页面和研究关系。 @param {{ pages?: any[], translations?: any[], keywordMappings?: any[], regulatoryReferences?: any[] }} input */
export function analyzeInternational(input) {
  const {
    pages = [],
    translations = [],
    keywordMappings = [],
    regulatoryReferences = [],
  } = input;
  const issues = [];
  const pagesByUrl = new Map(pages.map((page) => [page.url, page]));
  const mappingUrls = new Set(keywordMappings.map((mapping) => mapping.url));

  for (const page of pages) {
    if (!LOCALES.has(page.language)) {
      issues.push(
        issue(
          "I18N_LOCALE_INVALID",
          page.url,
          "Page language is not a supported locale.",
          page.language || "missing",
          "Use th, en, or zh-Hans.",
        ),
      );
    }
    if (!page.title || !page.description || !page.canonical) {
      issues.push(
        issue(
          "I18N_LOCALE_METADATA",
          page.url,
          "Localized page is missing title, description, or canonical metadata.",
          JSON.stringify({
            title: page.title,
            description: page.description,
            canonical: page.canonical,
          }),
          "Add explicit localized metadata.",
        ),
      );
    }
    if (page.canonical !== page.url) {
      issues.push(
        issue(
          "I18N_CANONICAL_CONFLICT",
          page.url,
          "Localized page canonical must reference itself.",
          page.canonical || "missing",
          "Use the current localized URL as canonical.",
        ),
      );
    }

    const alternates = page.alternates ?? [];
    if (
      !page.noindex &&
      !isRootEntry(page.url) &&
      !alternates.some(
        (alternate) =>
          alternate.hreflang === page.language && alternate.href === page.url,
      )
    ) {
      issues.push(
        issue(
          "I18N_HREFLANG_SELF",
          page.url,
          "Indexable localized page does not reference itself with hreflang.",
          page.language || "missing",
          "Add a self-referencing hreflang alternate.",
        ),
      );
    }
    if (!page.noindex) {
      for (const alternate of alternates) {
        if (!HREFLANG_CODES.has(alternate.hreflang)) {
          issues.push(
            issue(
              "I18N_HREFLANG_CODE",
              page.url,
              "Localized alternate uses an unsupported hreflang code.",
              alternate.hreflang,
              "Use a supported language code or x-default.",
            ),
          );
        }
        const target = pagesByUrl.get(alternate.href);
        if (!target) {
          issues.push(
            issue(
              "I18N_HREFLANG_TARGET",
              page.url,
              "Localized alternate target does not exist in the crawl.",
              alternate.href,
              "Remove unavailable translations from hreflang and sitemap output.",
            ),
          );
          continue;
        }
        if (
          alternate.hreflang !== "x-default" &&
          target.language !== alternate.hreflang
        ) {
          issues.push(
            issue(
              "I18N_HREFLANG_LANGUAGE",
              page.url,
              "Localized alternate hreflang does not match the target page language.",
              `${alternate.hreflang} -> ${target.language}`,
              "Use the target page's actual locale in the hreflang attribute.",
            ),
          );
        }
        if (target.noindex) {
          issues.push(
            issue(
              "I18N_UNPUBLISHED_TRANSLATION",
              page.url,
              "Localized alternate points to a noindex or unpublished translation.",
              alternate.href,
              "Withdraw the relationship until the translation is approved and indexable.",
            ),
          );
        }
        if (alternate.href !== page.url && alternate.hreflang !== "x-default") {
          const reciprocal = (target.alternates ?? []).some(
            (candidate) => candidate.href === page.url,
          );
          if (!reciprocal) {
            issues.push(
              issue(
                "I18N_HREFLANG_RECIPROCAL",
                page.url,
                "Localized alternate does not point back to the source page.",
                `${page.url} -> ${alternate.href}`,
                "Add reciprocal hreflang references or remove the relationship.",
              ),
            );
          }
        }
      }
    }

    if (
      isContentPage(page.url) &&
      !page.noindex &&
      !mappingUrls.has(page.url)
    ) {
      issues.push(
        issue(
          "I18N_KEYWORD_MAPPING_MISSING",
          page.url,
          "Indexable localized content page has no localized keyword mapping.",
          page.url,
          "Add a reviewed localized keyword mapping before publication.",
        ),
      );
    }
  }

  for (const translation of translations) {
    if (
      !translation.review?.reviewerId ||
      !Array.isArray(translation.review.reviewScope) ||
      translation.review.reviewScope.length === 0 ||
      !translation.review.reviewDate
    ) {
      issues.push(
        issue(
          "I18N_TRANSLATION_REVIEW_REQUIRED",
          translation.targetArticleId,
          "Translation relationship requires a real reviewer, scope, and review date.",
          JSON.stringify(translation.review ?? null),
          "Bind the relationship to a completed professional translation review.",
        ),
      );
    }
    if (!translation.targetPublished) {
      issues.push(
        issue(
          "I18N_UNPUBLISHED_TRANSLATION",
          translation.targetArticleId,
          "Translation relationship points to an unpublished or withdrawn target.",
          `${translation.sourceArticleId} -> ${translation.targetArticleId}`,
          "Remove the public relationship until publication approval exists.",
        ),
      );
    }
    if (
      translation.review?.sourceRevision !== translation.sourceRevision ||
      translation.review?.targetRevision !== translation.targetRevision
    ) {
      issues.push(
        issue(
          "I18N_TRANSLATION_REVISION_MISMATCH",
          translation.targetArticleId,
          "Translation review does not match the source or target revision.",
          JSON.stringify(translation),
          "Re-review the translation after the source or target revision changes.",
        ),
      );
    }
    if (
      !translation.sourceContentHash ||
      translation.review?.contentHash !== translation.sourceContentHash
    ) {
      issues.push(
        issue(
          "I18N_TRANSLATION_HASH_MISMATCH",
          translation.targetArticleId,
          "Translation review hash does not match the source content.",
          translation.review?.contentHash ?? "missing",
          "Invalidate the review and re-run language and medical consistency review.",
        ),
      );
    }
  }

  for (const reference of regulatoryReferences) {
    if (reference.jurisdiction !== "Thailand") {
      issues.push(
        issue(
          "I18N_JURISDICTION_MISMATCH",
          reference.url,
          "A regulatory reference is being used without an explicit Thailand jurisdiction.",
          reference.jurisdiction,
          "Keep foreign evidence distinct and add a Thailand-specific source for regulatory claims.",
        ),
      );
    }
  }

  return issues;
}
