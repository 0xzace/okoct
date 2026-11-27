import { expect, test } from "@playwright/test";

test("localized homepages expose self metadata and real alternate targets", async ({
  page,
}) => {
  for (const route of [
    { path: "/th/", language: "th", prefix: "/th/" },
    { path: "/en/", language: "en", prefix: "/en/" },
    { path: "/zh/", language: "zh-Hans", prefix: "/zh/" },
  ]) {
    await page.goto(route.path);

    await expect(page.locator("html")).toHaveAttribute("lang", route.language);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /.+/,
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://okoct.com${route.prefix}`,
    );
    await expect(
      page.locator(`link[rel="alternate"][hreflang="${route.language}"]`),
    ).toHaveAttribute("href", `https://okoct.com${route.prefix}`);
    await expect(
      page.locator('link[rel="alternate"][hreflang="x-default"]'),
    ).toHaveAttribute("href", "https://okoct.com/");
  }
});

test("Thai mobile navigation and reading width remain usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/th/");

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await expect(page.getByRole("main")).toBeVisible();

  const menu = page.locator("header details").first();
  await expect(menu.locator("summary")).toBeVisible();
  await menu.locator("summary").click();
  await expect(menu).toHaveAttribute("open", "");
  await expect(menu.getByRole("link", { name: "เกี่ยวกับเรา" })).toBeVisible();
});

test("Pagefind publishes separate Thai, English, and Chinese indexes", async ({
  page,
}) => {
  const response = await page.request.get("/pagefind/pagefind-entry.json");

  expect(response.ok()).toBe(true);
  const entry = (await response.json()) as {
    languages: Record<string, { page_count: number }>;
  };

  expect(entry.languages.th).toBeDefined();
  expect(entry.languages.en).toBeDefined();
  expect(entry.languages["zh-hans"]).toBeDefined();
  expect(entry.languages.th?.page_count ?? 0).toBeGreaterThan(0);
  expect(entry.languages.en?.page_count ?? 0).toBeGreaterThan(0);
  expect(entry.languages["zh-hans"]?.page_count ?? 0).toBeGreaterThan(0);
});

test("public navigation contains no unreviewed article route", async ({
  page,
}) => {
  await page.goto("/th/");

  await expect(page.locator('a[href*="/articles/"]')).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText("V0.1 test content");
});
