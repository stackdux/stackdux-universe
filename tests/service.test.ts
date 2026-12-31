import { afterEach, expect, it, vi } from "vitest";
import { raw, profile } from "./fixtures";
vi.mock("server-only", () => ({}));
afterEach(() => {
  vi.resetModules();
  vi.unstubAllEnvs();
});
async function setup(...responses: Response[]) {
  const fetcher = vi.fn(async () => responses.shift()!);
  vi.stubGlobal("fetch", fetcher);
  const { GET } = await import("@/app/api/github/user/[username]/route");
  const run = (username = "orbit") =>
    GET(new Request("https://stackdux.dev/"), {
      params: Promise.resolve({ username }),
    });
  return { run, fetcher };
}
it("handles pagination, deduplication, TTL and token isolation", async () => {
  vi.stubEnv("GITHUB_TOKEN", "fixture-only");
  const { run, fetcher } = await setup(
    Response.json({ ...profile, public_repos: 101 }),
    Response.json(Array.from({ length: 100 }, (_, i) => raw(i))),
    Response.json([raw(100)]),
    Response.json({ ...profile, public_repos: 0 }),
  );
  const [a, b] = await Promise.all([run(), run("Orbit")]);
  expect(await a.json()).toMatchObject({ partial: false });
  expect((await b.json()).repos).toHaveLength(101);
  expect(await (await run()).text()).not.toContain("fixture-only");
  expect(fetcher).toHaveBeenCalledTimes(3);
  expect(fetcher).toHaveBeenLastCalledWith(
    expect.stringMatching(/page=2$/),
    expect.objectContaining({
      headers: expect.objectContaining({
        Authorization: "Bearer fixture-only",
      }),
    }),
  );
  const now = Date.now();
  vi.spyOn(Date, "now").mockReturnValue(now + 13 * 60 * 1000);
  expect((await (await run()).json()).repos).toHaveLength(0);
});
it("rejects invalid input before connecting", async () => {
  const { run, fetcher } = await setup();
  expect((await run("../admin")).status).toBe(400);
  expect(fetcher).not.toHaveBeenCalled();
});
it("skips private and malformed records and marks results partial", async () => {
  const { run } = await setup(
    Response.json(profile),
    Response.json([raw(1), { ...raw(2), private: true }, {}]),
  );
  const result = await (await run()).json();
  expect(result.partial).toBe(true);
  expect(result.repos).toHaveLength(1);
});
it("preserves the first page on later failure", async () => {
  const { run } = await setup(
    Response.json({ ...profile, public_repos: 350 }),
    Response.json(Array.from({ length: 100 }, (_, i) => raw(i))),
    new Response(null, { status: 502 }),
  );
  const result = await (await run()).json();
  expect(result.partial).toBe(true);
  expect(result.repos).toHaveLength(100);
});
it("honors rate headers across new names", async () => {
  const { run, fetcher } = await setup(
    new Response(null, { status: 403, headers: { "Retry-After": "90" } }),
  );
  const r = await run();
  expect(r.status).toBe(429);
  expect(r.headers.get("retry-after")).toBe("90");
  expect((await run("bob")).status).toBe(429);
  expect(fetcher).toHaveBeenCalledOnce();
});
it.each([
  [404, 404],
  [500, 502],
])("handles GitHub status %s", async (code, status) => {
  const { run } = await setup(new Response(null, { status: code }));
  expect((await run()).status).toBe(status);
});
it("bounds very large profiles and exposes partial totals", async () => {
  const { run, fetcher } = await setup(
    Response.json({ ...profile, public_repos: 1800 }),
    ...Array.from({ length: 5 }, (_, p) =>
      Response.json(Array.from({ length: 100 }, (_, i) => raw(p * 100 + i))),
    ),
  );
  const data = await (await run()).json();
  expect(data.repos).toHaveLength(500);
  expect(data.partial).toBe(true);
  expect(fetcher).toHaveBeenCalledTimes(6);
});
it("reports first page failure instead of showing an empty system", async () => {
  const { run } = await setup(
    Response.json(profile),
    new Response(null, { status: 503 }),
  );
  expect((await run()).status).toBe(502);
});
it("does not request empty repository lists", async () => {
  const { run, fetcher } = await setup(
    Response.json({ ...profile, public_repos: 0 }),
  );
  expect(await (await run()).json()).toMatchObject({
    partial: false,
    repos: [],
  });
  expect(fetcher).toHaveBeenCalledOnce();
});
