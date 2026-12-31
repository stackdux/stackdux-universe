import { test, expect } from "@playwright/test";
test("discovery reports the GitHub cooldown and recovers after Retry-After", async ({
  page,
}) => {
  await page.goto("/explore");
  const search = page.getByLabel("Search GitHub profiles");
  const wait = page.waitForResponse((r) =>
    r.url().endsWith("/preview/limited"),
  );
  await search.fill("limited");
  const response = await wait;
  expect(response.status()).toBe(429);
  expect(Number(response.headers()["retry-after"])).toBeGreaterThan(0);
  await expect(page.getByText(/GitHub request limit reached/)).toBeVisible();
  await page.waitForTimeout(Number(response.headers()["retry-after"]) * 1000);
  await search.fill("restored");
  await expect(
    page.getByRole("link", { name: "Explore universe of restored" }),
  ).toBeVisible();
});
