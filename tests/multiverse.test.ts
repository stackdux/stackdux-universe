import { expect, it, vi } from "vitest";
import {
  historyRange,
  historyCursor,
  monthOf,
  historyPath,
} from "@/features/universe/history";
import { generate } from "@/features/universe/engine";
import { formats } from "@/features/universe/wallpaper";
import { data, raw, profile } from "./fixtures";
vi.mock("server-only", () => ({}));
it("bounds UTC playback by observed dates, including transferred repositories", () => {
  const sample = data();
  sample.profile.created = "2021-01-01T00:00:00Z";
  const range = historyRange(sample);
  expect(range.start).toBe(monthOf("2020-05"));
  expect(historyCursor(range, "2024")).toBe(monthOf("2024-12"));
  expect(historyCursor(range, "2030", "4")).toBe(range.end);
  expect(historyCursor(range, "2010", "08")).toBe(range.start);
  expect(historyCursor(range, "invalid")).toBe(range.start);
  expect(historyPath("/u/orbit", historyCursor(range, "2022", "5"))).toBe(
    "/u/orbit?mode=evolution&year=2022&month=5",
  );
  expect(historyRange(data(0)).start).toBe(historyRange(data(0)).end);
});
it.each([0, 4, 22, 150, 500])(
  "retains the complete set of %i worlds with creation dates and current languages",
  (n) => {
    const d = data(n);
    const s = generate(d);
    expect(s.planets).toHaveLength(n);
    expect(s.planets.map((p) => [p.id, p.language, p.created])).toEqual(
      d.repos.map((r) => [r.id, r.language, r.created]),
    );
    expect(s.planets).toEqual(
      generate({ ...d, repos: [...d.repos].reverse() }).planets,
    );
  },
);
it("has nine real export resolutions", () => {
  expect(new Set(formats.map((f) => f.width + "x" + f.height)).size).toBe(9);
});
it("limits discovery to one sample page and keeps full dataset cache separate", async () => {
  const items = Array.from({ length: 40 }, (_, i) => raw(i));
  const responses = [
    Response.json({ ...profile, public_repos: 40 }),
    Response.json(items.slice(0, 24)),
    Response.json({ ...profile, public_repos: 40 }),
    Response.json(items),
  ];
  const request = vi.fn(async () => responses.shift());
  vi.stubGlobal("fetch", request);
  try {
    const { GET } = await import("@/app/api/github/preview/[username]/route");
    const preview = () =>
      GET(new Request("https://stackdux.dev"), {
        params: Promise.resolve({ username: "orbit" }),
      });
    const [first, second] = await Promise.all([preview(), preview()]);
    expect((await first.json()).planets).toHaveLength(24);
    expect(await second.json()).not.toHaveProperty("repos");
    expect(request).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenLastCalledWith(
      expect.stringContaining("per_page=24"),
      expect.anything(),
    );
    const { getDataset } = await import("@/features/github/service");
    expect((await getDataset("orbit", "user")).repos).toHaveLength(40);
    expect((await (await preview()).json()).planets).toHaveLength(24);
    expect(request).toHaveBeenCalledTimes(4);
  } finally {
    vi.unstubAllGlobals();
  }
});
