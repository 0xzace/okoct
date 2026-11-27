import type { Locale } from "../../i18n/config";
import type { ValidationIssue } from "../types";

export type TerminologyStatus =
  | "candidate"
  | "source-verified"
  | "language-reviewed"
  | "medical-reviewed"
  | "deprecated";

export type TerminologyReviewStatus = "pending" | "approved";

export type TerminologyTranslation = {
  term: string;
  alternatives: readonly string[];
  reviewStatus: TerminologyReviewStatus;
};

export type TerminologyRecord = {
  id: string;
  concept: string;
  category: string;
  translations: Partial<Record<Locale, TerminologyTranslation>>;
  referenceIds: readonly string[];
  status: TerminologyStatus;
  medicalReview: {
    status: TerminologyReviewStatus;
    reviewerId: string | null;
  };
};

export type TerminologyValidationIssue = ValidationIssue;
