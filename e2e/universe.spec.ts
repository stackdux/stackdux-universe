import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true });
async function disable3D(p: Page) {
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type.startsWith("webgl")
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
}
test("home, submission, selection, sharing, settings and camera modes", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-write", "clipboard-read"]);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Every developer",
  );
  await page.getByRole("textbox").fill("bad--login");
  await button(page, "Explore My Universe").click();
  await expect(
    page.getByRole("alert").filter({ hasText: "valid GitHub" }),
  ).toBeVisible();
  await page.getByRole("textbox").fill("https://github.com/alice");
  await button(page, "Explore My Universe").click();
  await expect(page).toHaveURL(/\/u\/alice$/);
  await expect(page.getByText("Test alice")).toBeVisible();
  await expect(button(page, "Export image")).toBeEnabled();
  await button(page, "Search planets").click();
  await page.getByLabel("Search repositories").fill("lunar");
  await page.getByRole("button", { name: /lunar-tools/ }).click();
  await expect(page.getByLabel("Repository details")).toContainText(
    "Public lunar-tools",
  );
  await expect(page.getByLabel("Camera mode")).toHaveValue("Planet focus");
  await button(page, "Close details").click();
  await page.getByLabel("Camera mode").selectOption("Cinematic");
  await button(page, "Pause").click();
  await button(page, "Play").click();
  await page.getByLabel("Camera mode").selectOption("Free exploration");
  await button(page, "System overview").click();
  await button(page, "Graphics settings").click();
  await page.getByLabel("Graphics quality").selectOption("Low");
  await page.keyboard.press("Escape");
  await button(page, "Share universe").click();
  await button(page, "Copy link").click();
  await expect(page.getByText("Copied", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(
    /\/u\/alice$/,
  );
  await expect(page.getByLabel("GitHub README card")).toHaveValue(
    /api\/badge\/alice/,
  );
});
test("selects a visible 3D body with a pointer, resets and handles drag and zoom", async ({
  page,
}) => {
  await page.goto("/u/pointer");
  await expect(button(page, "Export image")).toBeEnabled();
  await button(page, "Pause").click();
  await button(page, "Collapse overview").click();
  await page.waitForTimeout(2100);
  const label = page.locator(".planet-label:visible").first();
  const name = await label.textContent();
  const box = await label.boundingBox();
  if (!box) throw Error("No visible planet labels");
  await page.mouse.click(box.x + box.width / 2, box.y - 75);
  await expect(
    page.getByLabel("Repository details").getByRole("heading"),
  ).toHaveText(name!);
  await button(page, "System overview").click();
  await expect(page.getByLabel("Universe overview")).toBeVisible();
  await page.mouse.move(770, 380);
  await page.mouse.down();
  await page.mouse.move(875, 410, { steps: 5 });
  await page.mouse.up();
  await page.mouse.wheel(0, 90);
  await expect(page.locator("canvas")).toBeVisible();
});
test("mobile demo, preview controls, fullscreen and motion preferences", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await button(page, "Next planet").click();
  await expect(page.locator(".sequence")).toContainText("02");
  await button(page, "Previous planet").click();
  await expect(button(page, "Play preview")).toBeVisible();
  await button(page, "Explore Demo").click();
  await expect(page).toHaveURL(/\/u\/naminc$/);
  await expect(button(page, "Export image")).toBeEnabled();
  await expect(button(page, "Play")).toBeVisible();
  await button(page, "Fullscreen").click();
  await expect(button(page, "Exit fullscreen")).toBeVisible();
  await button(page, "Exit fullscreen").click();
  await button(page, "Search planets").click();
  await page.getByLabel("Fork status").selectOption("true");
  await page.getByRole("button", { name: /rocky/ }).click();
  await expect(page.getByLabel("Repository details")).toContainText(
    "Satellite fork",
  );
});
test("mobile WebGL fallback, keyboard search and details", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await disable3D(page);
  await page.goto("/u/bob");
  await expect(page.getByText(/3D unavailable/)).toBeVisible();
  await page.getByLabel("Language").selectOption("TypeScript");
  await page.getByRole("button", { name: /lunar-tools/ }).press("Enter");
  await expect(page.getByLabel("Repository details")).toBeVisible();
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375);
  await button(page, "Close details").click();
  await expect(page.getByLabel("Search repositories")).toBeVisible();
});
test("unavailable, empty, invalid and missing profile states", async ({
  page,
  request,
}) => {
  await disable3D(page);
  const response = await page.goto("/u/missing");
  expect(response?.status()).toBe(404);
  await expect(page.getByText("Universe not found.")).toBeVisible();
  await page.goto("/u/empty");
  await expect(page.getByText("No public repositories yet.")).toBeVisible();
  await page.goto("/u/unavailable");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "unavailable",
  );
  expect((await request.get("/api/github/user/bad--name")).status()).toBe(400);
  expect((await request.get("/api/github/user/missing")).status()).toBe(404);
  const badge = await request.get("/api/badge/alice");
  expect(badge.headers()["content-type"]).toContain("image/svg+xml");
  expect(await badge.text()).toContain("@alice");
});
test("comparison link and organization", async ({ page }) => {
  await disable3D(page);
  await page.goto("/compare");
  await page.getByLabel("GitHub username 1").fill("alice");
  await page.getByLabel("GitHub username 2").fill("bob");
  await button(page, "Compare").click();
  await expect(page).toHaveURL(/compare\?a=alice&b=bob/);
  await expect(page.getByText("Latest push", { exact: false })).toHaveCount(2);
  await page.goto("/org/stars");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("stars");
});
test("WebGL scene exports nonblank PNGs at both resolutions and recovers to a list on context loss", async ({
  page,
}) => {
  await page.goto("/u/export");
  await button(page, "Export image").click();
  for (const width of [1920, 3840]) {
    await page.getByLabel("Resolution").selectOption(String(width));
    const pending = page.waitForEvent("download");
    await button(page, "Download PNG").click();
    const file = await (await pending).path();
    const png = sharp(file);
    const info = await png.metadata();
    expect([info.width, info.height, info.format]).toEqual([
      width,
      (width * 9) / 16,
      "png",
    ]);
    const stats = await png.resize(100).stats();
    expect(stats.channels[2].stdev).toBeGreaterThan(5);
  }
  await page.keyboard.press("Escape");
  await page
    .locator("canvas")
    .evaluate((c) => c.dispatchEvent(new Event("webglcontextlost")));
  await expect(page.getByText(/3D unavailable/)).toBeVisible();
});
