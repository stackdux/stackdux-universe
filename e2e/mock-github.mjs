// Loaded only by Playwright's server process. Fail closed for every GitHub URL.
const realFetch = globalThis.fetch;
const timestamp = "2025-04-01T00:00:00Z";
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : String(input));
  if (url.hostname !== "api.github.com") return realFetch(input, init);
  const [, kind, name, route] = url.pathname.split("/");
  if (name === "missing") return new Response(null, { status: 404 });
  if (name === "unavailable") return new Response(null, { status: 503 });
  const names = ["lunar-tools", "ocean-kit", "nova", "rocky"];
  if (name === "limited")
    return new Response(null, { status: 429, headers: { "Retry-After": "1" } });
  const n =
    { empty: 0, medium: 22, large: 150, giant: 500, massive: 500 }[name] ??
    names.length;
  const size = Number(url.searchParams.get("per_page")) || 100;
  const start = (Number(url.searchParams.get("page")) - 1) * size;
  if (!route)
    return Response.json({
      login: name,
      id: name === "alice" || name === "massive" ? 12 : 34,
      name: "Test " + name,
      type: kind === "orgs" || name === "stackdux" ? "Organization" : "User",
      avatar_url: "",
      public_repos: n,
      created_at: "2020-01-01T00:00:00Z",
    });
  if (route !== "repos") throw Error("Unexpected GitHub operation");
  return Response.json(
    Array.from(
      { length: Math.max(0, Math.min(size, n - start)) },
      (_, index) => {
        const i = start + index,
          repo = names[i] ?? "repo-" + i;
        return {
          id: 50 + i,
          name: repo,
          description: "Public " + repo,
          private: false,
          language: i ? "Go" : "TypeScript",
          size: 720 * (i + 1),
          stargazers_count: 11 + i,
          forks_count: i,
          open_issues_count: i,
          archived: i === 2,
          fork: i === 3,
          topics: ["demo"],
          created_at: `${2021 + (i % 4)}-04-01T00:00:00Z`,
          pushed_at: timestamp,
          updated_at: timestamp,
          license: { name: "MIT" },
        };
      },
    ),
  );
};
