import { test, expect, type Page } from "@playwright/test";

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });
const counts = (page: Page) =>
  page.evaluate(
    () =>
      Reflect.get(window, "gpuPasses") as { clear: number; readPixels: number },
  );

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const passes = { clear: 0, readPixels: 0 };
    Reflect.set(window, "gpuPasses", passes);
    const proto = WebGL2RenderingContext.prototype;
    for (const name of ["clear", "readPixels"] as const) {
      const fn = proto[name];
      Object.defineProperty(proto, name, {
        value: function (...args: unknown[]) {
          passes[name]++;
          return Reflect.apply(fn, this, args);
        },
      });
    }
  });
});

async function waitForIdle(page: Page) {
  await expect
    .poll(async () => {
      const n = (await counts(page)).clear;
      await page.waitForTimeout(450);
      return n > 0 && n === (await counts(page)).clear;
    })
    .toBe(true);
  return (await counts(page)).clear;
}

test("paused scenes rest, respond to camera input and resume animation", async ({
  page,
}) => {
  await page.goto("/u/medium");
  await expect(button(page, "Export image")).toBeEnabled();
  await button(page, "Pause").click();
  const frames = await waitForIdle(page);
  await page.mouse.move(720, 300);
  await page.mouse.wheel(0, 150);
  await expect
    .poll(async () => (await counts(page)).clear)
    .toBeGreaterThan(frames);
  const settled = await waitForIdle(page);
  await button(page, "Play").click();
  await expect
    .poll(async () => (await counts(page)).clear)
    .toBeGreaterThan(settled + 3);
});
test("resting collision can refocus and a reduced-motion timeline can seek", async ({
  page,
}) => {
  await page.goto("/compare?a=alice&b=bob&mode=binary");
  await expect(button(page, "Wallpaper Studio")).toBeEnabled();
  await button(page, "Pause animation").click();
  const frames = await waitForIdle(page);
  await button(page, "Focus alice").click();
  await expect
    .poll(async () => (await counts(page)).clear)
    .toBeGreaterThan(frames + 1);
  await waitForIdle(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/u/alice?mode=evolution&year=2021");
  await expect(page.locator(".planet-label")).toHaveCount(1);
  const initial = await waitForIdle(page);
  await button(page, "Jump to present").click();
  await expect(page.locator(".planet-label")).toHaveCount(4);
  await expect
    .poll(async () => (await counts(page)).clear)
    .toBeGreaterThan(initial);
  await waitForIdle(page);
});

test("the studio reuses only the clean preview for typography and releases it on close", async ({
  page,
}) => {
  await page.goto("/u/bob");
  await button(page, "Export image").click();
  await expect
    .poll(async () => (await counts(page)).readPixels)
    .toBeGreaterThan(0);
  const preview = page.getByLabel("Wallpaper preview");
  const pixels = () =>
    preview.evaluate((c) => (c as HTMLCanvasElement).toDataURL());
  const before = await pixels();
  const reads = (await counts(page)).readPixels;
  const toggle = page.getByLabel("StackDux Universe watermark");
  await toggle.uncheck();
  await expect.poll(pixels).not.toBe(before);
  await toggle.check();
  await expect.poll(pixels).toBe(before);
  expect((await counts(page)).readPixels).toBe(reads);
  await page.getByLabel("Composition").selectOption("Central Star");
  await expect
    .poll(async () => (await counts(page)).readPixels)
    .toBeGreaterThan(reads);
  const next = (await counts(page)).readPixels;
  await button(page, "Close studio").click();
  await button(page, "Export image").click();
  await expect
    .poll(async () => (await counts(page)).readPixels)
    .toBeGreaterThan(next);
});
