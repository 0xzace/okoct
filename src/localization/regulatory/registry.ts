import type { ValidationIssue } from "../types";
import type { RegulatorySource, RegulatoryVerificationStatus } from "./types";

const STATUSES: readonly RegulatoryVerificationStatus[] = [
  "pending",
  "verified",
  "deprecated",
];

function issue(code: string, message: string): ValidationIssue {
  return { code, message };
}

export function validateRegulatorySource(
  source: RegulatorySource,
  requiredJurisdiction?: string,
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!/^SRC-[A-Z0-9-]+$/.test(source.id)) {
    issues.push(
      issue(
        "REGULATORY_ID_INVALID",
        "Regulatory source ID must use the SRC- prefix.",
      ),
    );
  }
  try {
    const url = new URL(source.url);
    if (!/^https?:$/.test(url.protocol))
      throw new Error("unsupported protocol");
  } catch {
    issues.push(
      issue(
        "REGULATORY_URL_INVALID",
        "Regulatory source URL must be an HTTP(S) URL.",
      ),
    );
  }
  if (!source.publisher.trim() || !source.jurisdiction.trim()) {
    issues.push(
      issue(
        "REGULATORY_PROVENANCE_REQUIRED",
        "Publisher and jurisdiction are required.",
      ),
    );
  }
  if (!STATUSES.includes(source.verificationStatus)) {
    issues.push(
      issue(
        "REGULATORY_STATUS_INVALID",
        "Regulatory verification status is unsupported.",
      ),
    );
  }
  if (!source.accessDate) {
    issues.push(
      issue(
        "REGULATORY_ACCESS_DATE_REQUIRED",
        "Regulatory source access date is required.",
      ),
    );
  }
  if (requiredJurisdiction && source.jurisdiction !== requiredJurisdiction) {
    issues.push(
      issue(
        "REGULATORY_JURISDICTION_MISMATCH",
        `Source jurisdiction must be ${requiredJurisdiction} for this use.`,
      ),
    );
  }

  return issues;
}
