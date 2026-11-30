import type { ValidationIssue } from "../types";

export type RegulatoryVerificationStatus =
  "pending" | "verified" | "deprecated";

export type RegulatorySource = {
  id: string;
  publisher: string;
  url: string;
  jurisdiction: string;
  documentType: string;
  publicationDate: string | null;
  effectiveDate: string | null;
  accessDate: string;
  verificationStatus: RegulatoryVerificationStatus;
  applicableTopics: readonly string[];
};

export type RegulatoryValidationIssue = ValidationIssue;
