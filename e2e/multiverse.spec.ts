import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";
const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
async function download(page: Page, type: string) {
  const pending = page.waitForEvent("download");
  await button(page, "Download " + type).click();
  const file = await pending;
  const img = sharp(await file.path());
  const { width, height, format } = await img.metadata();
  const stats = await img.stats();
  expect(stats.channels[0].stdev).toBeGreaterThan(5);
  return { width, height, format, name: file.suggestedFilename() };
}

test("UTC evolution scrubs one scene, pauses, restarts and shares its current month", async ({
  page,
}) => {
  await page.goto("/u/alice?mode=evolution&year=2022");
  await expect(page).toHaveTitle(
    "alice's Universe Evolution | StackDux Universe",
  );
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /alice\?mode=evolution$/,
  );
  await expect(page.getByText("2 / 4 worlds")).toBeVisible();
  await expect(page.locator(".planet-label")).toHaveCount(2);
  const original = await page.locator("canvas").elementHandle();
  await button(page, "Previous year").click();
  await expect(page.getByText("1 / 4 worlds")).toBeVisible();
  await button(page, "Next year").click();
  await page.getByLabel("Month", { exact: true }).selectOption("1");
  await expect(page).toHaveURL(/year=2022&month=2/);
  await page.getByLabel("Playback speed").selectOption("5");
  await button(page, "Restart evolution").click();
  await expect(page.getByLabel("Timeline", { exact: true })).not.toHaveValue(
    String(2020 * 12),
  );
  await button(page, "Pause evolution").click();
  const slider = page.getByLabel("Timeline", { exact: true });
  const paused = await slider.inputValue();
  await page.waitForTimeout(440);
  expect(await slider.inputValue()).toBe(paused);
  await button(page, "Jump to present").click();
  await expect(page.locator(".planet-label")).toHaveCount(4);
  expect(await original?.evaluate((c) => c.isConnected)).toBe(true);
  await button(page, "Exit evolution").click();
  await expect(button(page, "Export image")).toBeEnabled();
  await expect(page).toHaveURL(/\/u\/alice$/);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    /\/u\/alice$/,
  );
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    /\/u\/alice$/,
  );
});
test("mobile studio exports portrait JPEG without watermark and restores the viewer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/u/bob");
  await button(page, "Export image").click();
  await page.getByLabel("Aspect ratio").selectOption("9:16");
  await page.getByLabel("Composition").selectOption("Planet Portrait");
  await page
    .getByRole("combobox", { name: "Planet", exact: true })
    .selectOption("51");
  await page.getByLabel("StackDux Universe watermark").uncheck();
  await page.getByLabel("Image format").selectOption("JPEG");
  await expect(page.locator(".safe-area")).toBeVisible();
  expect(await download(page, "JPEG")).toMatchObject({
    width: 1080,
    height: 1920,
    format: "jpeg",
    name: "stackdux-universe-bob-mobile.jpg",
  });
  await button(page, "Close studio").click();
  await expect(page.getByLabel("Camera mode")).toHaveValue("System");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("one WebGL canvas supports collision, focus, shared languages and screenshot", async ({
  page,
}) => {
  await page.goto("/compare?a=alice&b=bob&mode=collision");
  await expect(page).toHaveTitle(
    "alice × bob — Galaxy Collision | StackDux Universe",
  );
  await expect(button(page, "Wallpaper Studio")).toBeEnabled();
  await expect(page.locator("canvas")).toHaveCount(1);
  for (const name of [
    "Pause animation",
    "Focus alice",
    "Focus bob",
    "Focus both universes",
    "Reset collision",
    "Play collision cinematic",
    "Binary star",
    "Shared languages",
  ])
    await button(page, name).click();
  await expect(page).toHaveURL(/mode=shared/);
  await expect(button(page, "Highlight shared languages")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Inspect repository of alice").selectOption("50");
  await expect(page.getByLabel("Repository details")).toContainText(
    "lunar-tools",
  );
  await button(page, "Close details").click();
  await button(page, "Wallpaper Studio").click();
  await page.getByLabel("Aspect ratio").selectOption("Social");
  expect(await download(page, "PNG")).toMatchObject({
    width: 1200,
    height: 630,
    format: "png",
    name: "stackdux-collision-alice-bob-social.png",
  });
});
test("mobile discovery, favorites, organization map, local history, search and error states", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/explore");
  await expect(page).toHaveTitle("Explore the Multiverse | StackDux Universe");
  await button(page, "Favorite naminc").click();
  await button(page, "Favorites").click();
  await expect(button(page, "Remove favorite naminc")).toBeVisible();
  await button(page, "Multiverse map").click();
  await button(page, "Zoom in").click();
  await page
    .getByLabel("Select universe", { exact: true })
    .selectOption("stackdux");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page
    .getByRole("link", { name: "Explore universe of stackdux" })
    .click();
  await expect(page).toHaveURL(/org\/stackdux\?from=map/);
  await page.getByLabel("Return to multiverse map").click();
  await expect(page.getByLabel("Select universe", { exact: true })).toHaveValue(
    "stackdux",
  );
  await button(page, "Discovery").click();
  await button(page, "Recently discovered").click();
  await expect(
    page.getByRole("link", { name: "Explore universe of stackdux" }),
  ).toBeVisible();
  await button(page, "Clear history").click();
  await expect(page.getByText("No recent universes yet.")).toBeVisible();
  const search = page.getByLabel("Search GitHub profiles");
  await search.fill("missing");
  await expect(page.getByText("GitHub profile not found.")).toBeVisible();
  await search.fill("bob");
  await expect(
    page.getByRole("link", { name: "Explore universe of bob" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
test("renders QHD, ultrawide, mobile QHD, square and GitHub banner pixels", async ({
  page,
}) => {
  await page.goto("/u/export");
  await button(page, "Export image").click();
  await page.getByLabel("Composition").selectOption("Cosmic Profile");
  await expect(page.getByLabel("StackDux Universe watermark")).toBeChecked();
  for (const [ratio, width, height] of [
    ["16:9", 2560, 1440],
    ["Ultrawide", 3440, 1440],
    ["9:16", 1440, 2560],
    ["Square", 1080, 1080],
    ["Banner", 1280, 640],
  ] as const) {
    await page.getByLabel("Aspect ratio").selectOption(ratio);
    await page.getByLabel("Resolution").selectOption(String(width));
    expect(await download(page, "PNG")).toMatchObject({
      width,
      height,
      format: "png",
    });
  }
});
test("fallback supports comparison and reduced-motion history without WebGL", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (type: string, ...args: unknown[]) {
        return type.startsWith("webgl")
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto("/compare?a=alice&b=bob&mode=binary");
  await expect(page.getByText(/3D unavailable/)).toBeVisible();
  await page.getByLabel("Inspect repository of bob").selectOption("52");
  await expect(page.getByLabel("Repository details")).toContainText("nova");
  await page.goto("/u/bob?mode=evolution&year=2023");
  await expect(page.locator(".evo-list li")).toHaveCount(3);
  await button(page, "Next year").click();
  await expect(page.locator(".evo-list li")).toHaveCount(4);
});
