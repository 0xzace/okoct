export type TranslationRevision = {
  id: string;
  revision: number;
  contentHash: string;
};

export type TranslationReviewRecord = {
  sourceArticleId: string;
  sourceRevision: number;
  targetArticleId: string;
  targetRevision: number;
  contentHash: string;
  reviewerId: string | null;
  reviewScope: readonly string[];
  reviewDate: string;
  status?: "pending" | "approved" | "invalidated" | "withdrawn";
};
