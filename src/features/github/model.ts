import { z } from "zod";

export const handle = z
  .string()
  .regex(/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i);
export function parseLogin(input: string) {
  const candidate = input
    .trim()
    .replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([^/?#]+)\/?$/i, "$1");
  return handle.safeParse(candidate).data;
}
export type Kind = "user" | "org";
const count = z.number().int().nonnegative();
export const profileSchema = z
  .object({
    id: count,
    login: handle,
    name: z.string().nullable(),
    type: z.enum(["User", "Organization", "Bot"]),
    avatar_url: z.string(),
    public_repos: count,
    created_at: z.iso.datetime().optional(),
  })
  .transform((p) => ({
    id: p.id,
    login: p.login,
    name: p.name || p.login,
    avatar: /^https:\/\/avatars\.githubusercontent\.com\//.test(p.avatar_url)
      ? p.avatar_url
      : null,
    publicRepos: p.public_repos,
    created: p.created_at ?? null,
    org: p.type === "Organization",
  }));
const date = z.iso.datetime();
export const repoSchema = z
  .object({
    id: count,
    name: z
      .string()
      .regex(/^[\w.-]+$/)
      .refine((n) => n !== "." && n !== ".."),
    description: z.string().nullable(),
    private: z.literal(false),
    visibility: z.literal("public").optional(),
    language: z.string().nullable(),
    size: count,
    stargazers_count: count,
    forks_count: count,
    open_issues_count: count,
    archived: z.boolean(),
    fork: z.boolean(),
    topics: z.array(z.string()).optional(),
    created_at: date,
    pushed_at: date.nullable(),
    updated_at: date,
    license: z.object({ name: z.string() }).nullable(),
  })
  .transform((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    language: r.language,
    size: r.size,
    stars: r.stargazers_count,
    forks: r.forks_count,
    openIssues: r.open_issues_count,
    archived: r.archived,
    fork: r.fork,
    topics: r.topics ?? [],
    created: r.created_at,
    pushed: r.pushed_at,
    updated: r.updated_at,
    license: r.license?.name ?? null,
  }));
export type Repo = z.infer<typeof repoSchema>;
export type Profile = z.infer<typeof profileSchema>;
export type Dataset = {
  profile: Profile;
  repos: Repo[];
  partial: boolean;
  fetchedAt: string;
};
export function summarize(repos: Repo[]) {
  const langs = new Map<string, number>();
  let stars = 0,
    forks = 0,
    latest: string | null = null;
  for (const r of repos) {
    stars += r.stars;
    forks += r.forks;
    const lang = r.language || "Unknown";
    langs.set(lang, (langs.get(lang) ?? 0) + 1);
    if (r.pushed && (!latest || r.pushed > latest)) latest = r.pushed;
  }
  return {
    stars,
    forks,
    latest,
    languages: [...langs.entries()].sort((a, b) => b[1] - a[1]),
  };
}
export type Filters = {
  query: string;
  language: string;
  archived: string;
  fork: string;
  sort: "stars" | "updated" | "size";
};
export const defaultFilters: Filters = {
  query: "",
  language: "",
  archived: "",
  fork: "",
  sort: "stars",
};
export function filterRepos(repos: Repo[], f: Filters) {
  const q = f.query.trim().toLowerCase();
  return repos
    .filter(
      (r) =>
        r.name.toLowerCase().includes(q) &&
        (!f.language || (r.language || "Unknown") === f.language) &&
        (!f.archived || String(r.archived) === f.archived) &&
        (!f.fork || String(r.fork) === f.fork),
    )
    .sort((a, b) =>
      f.sort === "updated"
        ? b.updated.localeCompare(a.updated)
        : b[f.sort] - a[f.sort] || a.id - b.id,
    );
}
