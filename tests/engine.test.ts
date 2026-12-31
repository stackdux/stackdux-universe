import { it, expect } from "vitest";
import {
  generate,
  position,
  random,
  seed,
  radius,
  palette,
  sectorFor,
} from "@/features/universe/engine";
import {
  parseLogin,
  repoSchema,
  defaultFilters,
  filterRepos,
  summarize,
} from "@/features/github/model";
import { badge, escapeXML } from "@/features/github/badge";
import { raw, data } from "./fixtures";

it.each([
  "naminc",
  "Nam-Inc",
  "https://github.com/naminc/",
  "github.com/naminc",
  "a".repeat(39),
])("accepts a valid handle or URL %s", (v) =>
  expect(parseLogin(v)).toBeTruthy(),
);
it.each([
  "",
  "-user",
  "user-",
  "a--b",
  "x.y",
  "a".repeat(40),
  "https://github.com/a/b",
  "github.com.evil.org/a",
  "joe?url=a",
  "https://evil.test",
])("rejects %s", (v) => expect(parseLogin(v)).toBeUndefined());
it("normalizes only public data", () => {
  expect(repoSchema.parse({ ...raw(1), extra: "discard" })).toMatchObject({
    stars: 499,
    forks: 4,
    openIssues: 1,
  });
  expect(repoSchema.parse({ ...raw(1), extra: "discard" })).not.toHaveProperty(
    "extra",
  );
  expect(repoSchema.safeParse({ ...raw(1), private: true }).success).toBe(
    false,
  );
});
it("separates numeric seed components and repeats pseudorandom streams", () => {
  expect(seed(11, 2)).not.toEqual(seed(1, 12));
  const a = random(923),
    b = random(923);
  for (let i = 0; i < 100; i++) {
    const x = a();
    expect(x).toBe(b());
    expect(x).toBeGreaterThanOrEqual(0);
    expect(x).toBeLessThan(1);
  }
});
it("bounds large populations and normalizes sizes and language colors", () => {
  expect(radius(0)).toBeLessThan(radius(100));
  expect(radius(10 ** 15)).toBeCloseTo(1.33);
  expect(palette("TypeScript")).not.toEqual(palette("JavaScript"));
  expect(palette("unlisted")).toEqual(palette(null));
  const d = data();
  Object.assign(d.repos[0], { stars: 1e8, forks: 1e9 });
  expect(generate(d).planets[0]).toMatchObject({
    moons: 3,
    asteroids: 60,
    rings: true,
  });
  expect(generate(d).planets[1]).toMatchObject({
    type: 4,
    energy: 0,
    archived: true,
  });
});
it("keeps orbits stable and spaced across sectors, time and filters", () => {
  const d = data(100),
    a = generate(d);
  expect(generate({ ...d, repos: [...d.repos].reverse() })).toEqual(a);
  const sector = sectorFor(d.repos, a, 0);
  expect(sector).toHaveLength(24);
  for (const t of [0, 300, 50000])
    for (const p of sector)
      for (const q of sector) {
        if (p === q) continue;
        const x = position(p, t),
          y = position(q, t);
        expect(Math.hypot(...x.map((n, i) => n - y[i]))).toBeGreaterThan(
          p.radius + q.radius,
        );
      }
  expect(sectorFor(d.repos.slice(4, 5), a, 0)[0]).toBe(a.planets[4]);
});
it("filters, sorts and counts loaded data only", () => {
  const { repos } = data();
  expect(
    filterRepos(repos, {
      ...defaultFilters,
      query: "REPO-",
      language: "Go",
      fork: "true",
    }),
  ).toEqual([repos[0]]);
  expect(filterRepos(repos, { ...defaultFilters, archived: "true" })).toEqual([
    repos[1],
  ]);
  expect(filterRepos(repos, { ...defaultFilters, sort: "size" })[0]).toBe(
    repos[1],
  );
  expect(summarize(repos)).toMatchObject({ stars: 997, forks: 8 });
});
it("escapes badge data and produces deterministic inert SVG", async () => {
  expect(escapeXML(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&apos;");
  const d = data();
  d.profile.login = "<script>";
  const svg = await badge(d).text();
  expect(svg).not.toContain("<script>");
  expect(svg).toBe(await badge(d).text());
});
