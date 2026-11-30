import { describe, expect, it } from "vitest";

import { validateTranslationRevision } from "../../../src/localization/translation/validation";
import type {
  TranslationRevision,
  TranslationReviewRecord,
} from "../../../src/localization/translation/types";

const source: TranslationRevision = {
  id: "ART-000001-TH",
  revision: 2,
  contentHash: "source-hash-2",
};
const target: TranslationRevision = {
  id: "ART-000001-EN",
  revision: 4,
  contentHash: "target-hash-4",
};
const review: TranslationReviewRecord = {
  sourceArticleId: source.id,
  sourceRevision: source.revision,
  targetArticleId: target.id,
  targetRevision: target.revision,
  contentHash: source.contentHash,
  reviewerId: "REV-000001",
  reviewScope: ["language", "medical-consistency"],
  reviewDate: "2026-11-27",
};

describe("translation review revisions", () => {
  it("accepts a review bound to the source and target revisions", () => {
    expect(validateTranslationRevision(review, source, target)).toEqual([]);
  });

  it("invalidates a source revision or hash change and a missing reviewer", () => {
    const issues = validateTranslationRevision(
      { ...review, reviewerId: null },
      { ...source, revision: 3, contentHash: "source-hash-3" },
      target,
    );

    expect(issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "TRANSLATION_SOURCE_REVISION_MISMATCH",
        "TRANSLATION_SOURCE_HASH_MISMATCH",
        "TRANSLATION_REVIEWER_REQUIRED",
      ]),
    );
  });

  it("returns validation issues for malformed review scope and date", () => {
    const issues = validateTranslationRevision(
      { ...review, reviewScope: undefined as never, reviewDate: "not-a-date" },
      source,
      target,
    );

    expect(issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "TRANSLATION_REVIEW_SCOPE_REQUIRED",
        "TRANSLATION_REVIEW_DATE_REQUIRED",
      ]),
    );
  });
});
