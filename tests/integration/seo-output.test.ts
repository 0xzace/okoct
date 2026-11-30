import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";

const dist = resolve(process.cwd(), "dist");

function readOutput(relativePath: string): string {
  const filePath = resolve(dist, relativePath);

  return existsSync(filePath) ? readFileSync(filePath, "utf8") : "";
}

function expectMetadata(
  relativePath: string,
  language: string,
  canonical: string,
) {
  const html = readOutput(relativePath);

  expect(html).toContain(`<html lang="${language}"`);
  expect(html).toMatch(/<title>[^<]+<\/title>/);
  expect(html).toMatch(/<meta name="description" content="[^"]+"/);
  expect(html).toContain(`<link rel="canonical" href="${canonical}"`);
  expect(html).toContain(`hreflang="${language}"`);
}

function readMetaDescription(html: string): string {
  const match = html.match(/<meta name="description" content="([^"]+)"/);

  expect(match).not.toBeNull();
  return match?.[1] ?? "";
}

describe("generated SEO output", () => {
  it("contains only the expected public page set", () => {
    for (const page of [
      ["index.html", "en", "https://okoct.com/"],
      ["th/index.html", "th", "https://okoct.com/th/"],
      ["en/index.html", "en", "https://okoct.com/en/"],
      ["zh/index.html", "zh-Hans", "https://okoct.com/zh/"],
      ["th/about/index.html", "th", "https://okoct.com/th/about/"],
      ["en/about/index.html", "en", "https://okoct.com/en/about/"],
      ["zh/about/index.html", "zh-Hans", "https://okoct.com/zh/about/"],
      ["th/safety/index.html", "th", "https://okoct.com/th/safety/"],
      ["en/safety/index.html", "en", "https://okoct.com/en/safety/"],
    ] as const) {
      expectMetadata(page[0], page[1], page[2]);
    }

    expect(readOutput("zh/safety/index.html")).toBe("");
  });

  it("publishes a locale-aware sitemap and robots policy", () => {
    const sitemap = readOutput("sitemap.xml");
    const robots = readOutput("robots.txt");

    expect(sitemap).toContain("https://okoct.com/th/");
    expect(sitemap).toContain("https://okoct.com/en/about/");
    expect(sitemap).not.toContain("https://okoct.com/zh/safety/");
    expect(robots).toContain("User-agent: *");
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Sitemap: https://okoct.com/sitemap.xml");
  });

  it("does not expose the draft fixture in generated content", () => {
    const html = [
      readOutput("index.html"),
      readOutput("th/index.html"),
      readOutput("en/index.html"),
      readOutput("zh/index.html"),
      readOutput("sitemap.xml"),
    ].join("\n");

    expect(html).not.toContain("V0.1 test content");
    expect(html).not.toContain("v0-1-test-content");
  });

  it("does not publish repeated empty homepage sections without reviewed content", () => {
    const homepage = readOutput("en/index.html");

    expect(homepage).not.toContain("Reviewed content is being prepared");
    expect(homepage).not.toContain("GLP-1 and weight management");
    expect(homepage).not.toContain("Sources should be traceable");
    expect(homepage).toContain("General knowledge is not personal care");
    expect(homepage).toContain("Careful reading starts at the source");
  });

  it("keeps the language gateway useful without exposing medical claims", () => {
    const gateway = readOutput("index.html");

    expect(gateway).toContain("What you can expect");
    expect(gateway).toContain("How to read this site safely");
    expect(gateway).toContain(
      "does not provide diagnosis, treatment, or medicine sales",
    );
  });

  it("gives the about and safety pages substantive localized sections", () => {
    const about = readOutput("en/about/index.html");
    const safety = readOutput("en/safety/index.html");

    expect(about).toContain("How our content is prepared");
    expect(about).toContain("What OKOCT Health does not provide");
    expect(safety).toContain("What this website does not do");
    expect(safety).toContain("How to use health information responsibly");
  });

  it("keeps indexable localized descriptions specific and within the configured range", () => {
    for (const page of [
      "index.html",
      "th/index.html",
      "en/index.html",
      "zh/index.html",
      "th/about/index.html",
      "en/about/index.html",
      "zh/about/index.html",
      "th/safety/index.html",
      "en/safety/index.html",
    ]) {
      const description = readMetaDescription(readOutput(page));

      expect(description.length).toBeGreaterThanOrEqual(70);
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });

  it("keeps the not-found page out of search indexes", () => {
    expect(readOutput("404.html")).toContain(
      '<meta name="robots" content="noindex,nofollow"',
    );
  });

  it("keeps the localized search page out of the sitemap", () => {
    const sitemap = readOutput("sitemap.xml");

    for (const locale of ["th", "en", "zh"]) {
      expect(readOutput(`${locale}/search/index.html`)).toContain(
        '<meta name="robots" content="noindex,nofollow"',
      );
      expect(sitemap).not.toContain(`https://okoct.com/${locale}/search/`);
    }
  });

  it("excludes noindex and error pages from the Pagefind index", () => {
    const pagefindEntry = JSON.parse(
      readOutput("pagefind/pagefind-entry.json"),
    ) as { languages: Record<string, { page_count: number }> };

    expect(pagefindEntry.languages).toMatchObject({
      en: { page_count: 4 },
      th: { page_count: 3 },
      "zh-hans": { page_count: 2 },
    });
  });
});
