import { describe, expect, it } from "vitest";

import { validateTerminologyRecord } from "../../../src/localization/terminology/registry";
import type { TerminologyRecord } from "../../../src/localization/terminology/types";

const term = (): TerminologyRecord => ({
  id: "TERM-000001",
  concept: "GLP-1",
  category: "medical-terminology",
  translations: {
    th: { term: "GLP-1", alternatives: [], reviewStatus: "pending" },
    en: {
      term: "Glucagon-like peptide-1",
      alternatives: ["GLP-1"],
      reviewStatus: "pending",
    },
    "zh-Hans": {
      term: "胰高血糖素样肽-1",
      alternatives: ["GLP-1"],
      reviewStatus: "pending",
    },
  },
  referenceIds: [],
  status: "candidate",
  medicalReview: { status: "pending", reviewerId: null },
});

describe("medical terminology registry", () => {
  it("accepts a three-language candidate without treating it as approved", () => {
    const result = validateTerminologyRecord(term());

    expect(result).toEqual([]);
    expect(term().status).toBe("candidate");
    expect(term().medicalReview.reviewerId).toBeNull();
  });

  it("rejects a missing locale and an unsubstantiated medical approval", () => {
    const invalid = term();
    delete invalid.translations["zh-Hans"];
    invalid.status = "medical-reviewed";
    invalid.medicalReview = { status: "approved", reviewerId: null };

    const codes = validateTerminologyRecord(invalid).map((issue) => issue.code);

    expect(codes).toEqual(
      expect.arrayContaining([
        "TERMINOLOGY_LOCALE_MISSING",
        "TERMINOLOGY_REVIEWER_REQUIRED",
      ]),
    );
  });
});
