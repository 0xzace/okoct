import { SUPPORTED_LOCALES } from "../../i18n/config";
import type { ValidationIssue } from "../types";
import type { TerminologyRecord, TerminologyStatus } from "./types";

const STATUSES: readonly TerminologyStatus[] = [
  "candidate",
  "source-verified",
  "language-reviewed",
  "medical-reviewed",
  "deprecated",
];

function issue(code: string, message: string): ValidationIssue {
  return { code, message };
}

export function validateTerminologyRecord(
  record: TerminologyRecord,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!/^TERM-[A-Z0-9-]+$/.test(record.id)) {
    issues.push(
      issue(
        "TERMINOLOGY_ID_INVALID",
        "Terminology ID must use the TERM- prefix.",
      ),
    );
  }
  if (!record.concept.trim()) {
    issues.push(
      issue("TERMINOLOGY_CONCEPT_REQUIRED", "Terminology concept is required."),
    );
  }
  if (!STATUSES.includes(record.status)) {
    issues.push(
      issue("TERMINOLOGY_STATUS_INVALID", "Terminology status is unsupported."),
    );
  }

  for (const locale of SUPPORTED_LOCALES) {
    const translation = record.translations[locale];
    if (!translation?.term.trim()) {
      issues.push({
        ...issue(
          "TERMINOLOGY_LOCALE_MISSING",
          `Terminology translation is missing for ${locale}.`,
        ),
        locale,
      });
    }
  }

  if (
    record.medicalReview.status === "approved" &&
    (!record.medicalReview.reviewerId || record.status !== "medical-reviewed")
  ) {
    issues.push(
      issue(
        "TERMINOLOGY_REVIEWER_REQUIRED",
        "Medical-reviewed terminology requires a real reviewer ID and medical-reviewed status.",
      ),
    );
  }

  return issues;
}
