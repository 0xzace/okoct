import type { Locale } from "../../i18n/config";
import type { SearchIntent, ValidationIssue } from "../types";

export type ResearchEvidenceState =
  "verified" | "candidate" | "inference" | "pending" | "blocked";

export type ResearchProvider =
  | "google-keyword-planner"
  | "google-trends"
  | "google-autocomplete"
  | "google-related-searches"
  | "search-console"
  | "openseo"
  | "dataforseo"
  | "ahrefs"
  | "semrush"
  | "manual"
  | "user-supplied";

export type ResearchSource = {
  provider: ResearchProvider;
  dataset: string;
  method: string;
  researchedAt: string;
  sourceUrl: string | null;
  limitations: readonly string[] | null;
};

export type ResearchMetrics = {
  searchVolume: number | null;
  keywordDifficulty: number | null;
  cpc: number | null;
  paidCompetition?: number | null;
};

export type ResearchIntent = SearchIntent | "unknown";

export type KeywordResearchRecord = {
  id: string;
  keyword: string;
  locale: Locale;
  market: "TH";
  searchEngine: "google";
  intent: ResearchIntent;
  evidenceState: ResearchEvidenceState;
  topicId: string | null;
  source: ResearchSource;
  metrics: ResearchMetrics;
  serpFeatures: readonly string[];
};

export type SerpResearchRecord = {
  id: string;
  keywordId: string;
  keyword: string;
  market: "TH";
  locale: Locale;
  searchEngine: "google";
  device: "desktop" | "mobile";
  searchedAt: string;
  method: string;
  evidenceState: ResearchEvidenceState;
  organicResults: readonly {
    position: number;
    url: string | null;
    title: string;
    domain?: string;
    seenIn?: number;
  }[];
  serpFeatures: readonly string[];
  source: ResearchSource;
};

export type CompetitorRecord = {
  id: string;
  domain: string;
  market: "TH";
  locale: Locale;
  evidenceState: ResearchEvidenceState;
  source: ResearchSource;
  observations: readonly string[];
};

export type ResearchImportResult = {
  records: KeywordResearchRecord[];
  issues: ValidationIssue[];
};
