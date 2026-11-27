import { describe, expect, it } from "vitest";

import { validateRegulatorySource } from "../../../src/localization/regulatory/registry";
import type { RegulatorySource } from "../../../src/localization/regulatory/types";

const source = (jurisdiction = "Thailand"): RegulatorySource => ({
  id: "SRC-TH-000001",
  publisher: "Thai FDA",
  url: "https://www.fda.moph.go.th/",
  jurisdiction,
  documentType: "official website",
  publicationDate: null,
  effectiveDate: null,
  accessDate: "2026-11-27",
  verificationStatus: "pending",
  applicableTopics: ["medicine safety"],
});

describe("regulatory source registry", () => {
  it("accepts a traceable pending source", () => {
    expect(validateRegulatorySource(source())).toEqual([]);
  });

  it("rejects a foreign source when Thailand jurisdiction is required", () => {
    const issues = validateRegulatorySource(
      source("United States"),
      "Thailand",
    );

    expect(issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "REGULATORY_JURISDICTION_MISMATCH" }),
      ]),
    );
  });
});
