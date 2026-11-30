export type InternationalAuditInput = {
  pages?: readonly unknown[];
  translations?: readonly unknown[];
  keywordMappings?: readonly unknown[];
  regulatoryReferences?: readonly unknown[];
};

export type InternationalAuditIssue = {
  ruleId: string;
  category: string;
  severity: string;
  url: string;
  description: string;
  evidence: string;
  suggestedFix: string;
  detectedAt: string;
  ruleVersion: string;
};

export function analyzeInternational(
  input: InternationalAuditInput,
): InternationalAuditIssue[];
