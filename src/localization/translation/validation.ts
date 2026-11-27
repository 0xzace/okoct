import type { ValidationIssue } from "../types";
import type { TranslationRevision, TranslationReviewRecord } from "./types";

function issue(code: string, message: string): ValidationIssue {
  return { code, message };
}

export function validateTranslationRevision(
  review: TranslationReviewRecord,
  source: TranslationRevision,
  target: TranslationRevision,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (
    review.sourceArticleId !== source.id ||
    review.sourceRevision !== source.revision
  ) {
    issues.push(
      issue(
        "TRANSLATION_SOURCE_REVISION_MISMATCH",
        "Translation review is bound to a different source revision.",
      ),
    );
  }
  if (review.contentHash !== source.contentHash) {
    issues.push(
      issue(
        "TRANSLATION_SOURCE_HASH_MISMATCH",
        "Translation review content hash does not match the source revision.",
      ),
    );
  }
  if (
    review.targetArticleId !== target.id ||
    review.targetRevision !== target.revision
  ) {
    issues.push(
      issue(
        "TRANSLATION_TARGET_REVISION_MISMATCH",
        "Translation review is bound to a different target revision.",
      ),
    );
  }
  if (!review.reviewerId) {
    issues.push(
      issue(
        "TRANSLATION_REVIEWER_REQUIRED",
        "Translation review requires a real reviewer ID.",
      ),
    );
  }
  if (review.reviewScope.length === 0) {
    issues.push(
      issue(
        "TRANSLATION_REVIEW_SCOPE_REQUIRED",
        "Translation review scope is required.",
      ),
    );
  }
  if (!review.reviewDate) {
    issues.push(
      issue(
        "TRANSLATION_REVIEW_DATE_REQUIRED",
        "Translation review date is required.",
      ),
    );
  }

  return issues;
}
