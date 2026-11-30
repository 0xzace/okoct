import type { KeywordResearchRecord, ResearchEvidenceState } from "./types";

export function summarizeEvidence(
  records: readonly KeywordResearchRecord[],
): Record<ResearchEvidenceState, number> {
  const summary: Record<ResearchEvidenceState, number> = {
    verified: 0,
    candidate: 0,
    inference: 0,
    pending: 0,
    blocked: 0,
  };

  for (const record of records) summary[record.evidenceState] += 1;
  return summary;
}

export function renderResearchSummary(
  title: string,
  records: readonly KeywordResearchRecord[],
): string {
  const summary = summarizeEvidence(records);
  const lines = [
    `# ${title}`,
    "",
    "## Evidence classification",
    "",
    "| State | Records |",
    "| --- | ---: |",
    ...Object.entries(summary).map(
      ([state, count]) => `| ${state} | ${count} |`,
    ),
    "",
    "Unknown search volume, keyword difficulty, and CPC remain null until a source provides them.",
    "",
  ];

  return lines.join("\n");
}
