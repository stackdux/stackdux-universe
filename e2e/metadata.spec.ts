import { test, expect } from "@playwright/test";
import sharp from "sharp";

test("browser, iPhone and Android icons use the advertised sizes", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const theme = await page
    .locator('meta[name="theme-color"]')
    .getAttribute("content");
  expect(theme).toBe("#040610");
  await expect(
    page.locator('link[rel="icon"][type="image/svg+xml"]'),
  ).toHaveAttribute("href", "/icon.svg");
  await expect(page.locator('link[rel="icon"][sizes="96x96"]')).toHaveAttribute(
    "href",
    "/favicon-96x96.png",
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/apple-touch-icon.png",
  );
  const ico = await (await request.get("/favicon.ico")).body();
  expect(ico.readUInt16LE(4)).toBe(3);
  for (const [index, size] of [16, 32, 48].entries()) {
    const entry = 6 + 16 * index;
    const start = ico.readUInt32LE(entry + 12);
    const frame = ico.subarray(start, start + ico.readUInt32LE(entry + 8));
    expect(await sharp(frame).metadata()).toMatchObject({
      width: size,
      height: size,
    });
  }
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    "href",
    "/manifest.webmanifest",
  );
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({
    start_url: "/",
    theme_color: theme,
    background_color: theme,
  });
  for (const size of [96, 180, 192, 512]) {
    const path =
      size === 96
        ? "/favicon-96x96.png"
        : size === 180
          ? "/apple-touch-icon.png"
          : `/icon-${size}.png`;
    if (size >= 192) {
      for (const purpose of ["any", "maskable"])
        expect(manifest.icons).toContainEqual({
          src: path,
          sizes: `${size}x${size}`,
          type: "image/png",
          purpose,
        });
    }
    const icon = await request.get(path);
    expect(await sharp(await icon.body()).metadata()).toMatchObject({
      format: "png",
      width: size,
      height: size,
    });
  }
});

test("social crawlers receive the right share card in the initial head", async ({
  request,
}) => {
  const cases = [
    ["/explore", "/og.png"],
    ["/u/alice", "/share/universe/alice"],
    ["/org/stackdux", "/share/universe/stackdux"],
    ["/u/alice?mode=evolution&year=2022", "/share/evolution/alice"],
    ["/compare?a=alice&b=bob&mode=collision", "/share/collision/alice/bob"],
  ];
  for (const [path, image] of cases) {
    const res = await request.get(path, {
      headers: { "user-agent": "Twitterbot/1.0" },
    });
    const head = (await res.text()).split("</head>")[0];
    const url = new URL(
      image,
      process.env.NEXT_PUBLIC_SITE_URL || "https://stackdux.dev",
    ).href;
    expect(head).toContain(`property="og:image" content="${url}"`);
    expect(head).toContain(`name="twitter:image" content="${url}"`);
    expect(head).toContain('property="og:image:width" content="1200"');
    expect(head).toContain('property="og:image:height" content="630"');
    const response = await request.get(image);
    expect(response.headers()["content-type"]).toContain("image/png");
    const png = sharp(await response.body());
    expect(await png.metadata()).toMatchObject({
      format: "png",
      width: 1200,
      height: 630,
    });
    expect((await png.stats()).channels[0].stdev).toBeGreaterThan(10);
  }
});

test("share images vary by handle and reject malformed routes", async ({
  request,
}) => {
  const left = await request.get("/share/universe/alice");
  const right = await request.get("/share/universe/bob");
  expect(left.headers()["cache-control"]).toContain("s-maxage");
  expect((await left.body()).equals(await right.body())).toBe(false);
  const long = "W".repeat(39);
  expect((await request.get(`/share/collision/${long}/${long}`)).ok()).toBe(
    true,
  );
  for (const path of [
    "collision/alice",
    "universe/alice/bob",
    "other/alice",
    "evolution/a--b",
    "universe/" + long + "x",
  ]) {
    expect((await request.get("/share/" + path)).status()).toBe(404);
  }
});
