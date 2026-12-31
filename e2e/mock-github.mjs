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
  if (!route)
    return Response.json({
      login: name,
      id: name === "alice" ? 12 : 34,
      name: "Test " + name,
      type: kind === "orgs" ? "Organization" : "User",
      avatar_url: "",
      public_repos: name === "empty" ? 0 : names.length,
    });
  if (route !== "repos") throw Error("Unexpected GitHub operation");
  return Response.json(
    names.map((repo, i) => ({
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
      created_at: timestamp,
      pushed_at: timestamp,
      updated_at: timestamp,
      license: { name: "MIT" },
    })),
  );
};
