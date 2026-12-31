import "server-only";
import {
  handle,
  profileSchema,
  repoSchema,
  type Repo,
  type Kind,
  type Dataset,
} from "./model";

export class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
    public retry?: number,
  ) {
    super(message);
  }
}
const unavailable = () =>
  new GitHubError(502, "GitHub data is unavailable. Please try again shortly.");
const limited = (seconds: number) =>
  new GitHubError(
    429,
    "GitHub request limit reached. Please try again later.",
    seconds,
  );
let reset = 0;
async function request(path: string, deadline: number) {
  const now = Date.now();
  if (reset > now) throw limited(Math.ceil((reset - now) / 1000));
  if (deadline <= now)
    throw new GitHubError(504, "GitHub took too long to respond.");
  const token = process.env.GITHUB_TOKEN;
  const signal = AbortSignal.timeout(Math.min(deadline - now, 8000));
  try {
    const response = await fetch("https://api.github.com/" + path, {
      cache: "no-store",
      redirect: "error",
      signal,
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "StackDux-Universe",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
    });
    const h = response.headers;
    if (
      response.status === 429 ||
      response.status === 403 ||
      h.get("x-ratelimit-remaining") === "0"
    ) {
      const until =
        h.get("x-ratelimit-remaining") === "0"
          ? Number(h.get("x-ratelimit-reset")) * 1000
          : 0;
      reset = Math.max(
        reset,
        until || 0,
        Date.now() + 1000 * (Number(h.get("retry-after")) || (until ? 1 : 60)),
      );
      if (!response.ok) throw limited(Math.ceil((reset - Date.now()) / 1000));
    }
    if (response.status === 404)
      throw new GitHubError(404, "GitHub profile not found.");
    if (!response.ok) throw unavailable();
    return (await response.json()) as unknown;
  } catch (e) {
    if (e instanceof GitHubError) throw e;
    if (signal.aborted)
      throw new GitHubError(504, "GitHub took too long to respond.");
    throw unavailable();
  }
}
const maxPages = 5;
async function acquire(
  name: string,
  kind: Kind,
  preview: boolean,
): Promise<Dataset> {
  const deadline = Date.now() + 16000;
  const path = (kind === "org" ? "orgs/" : "users/") + name;
  const result = profileSchema.safeParse(await request(path, deadline));
  if (!result.success || result.data.login.toLowerCase() !== name)
    throw unavailable();
  const profile = result.data;
  if (kind === "org" && !profile.org)
    throw new GitHubError(404, "Organization not found.");
  const pageSize = preview ? 24 : 100;
  const repos = new Map<number, Repo>();
  let partial = false;
  for (
    let page = 1;
    page <= (preview ? 1 : maxPages) && repos.size < profile.publicRepos;
    page++
  ) {
    try {
      const data = await request(
        `${path}/repos?type=${kind === "org" ? "public" : "owner"}&sort=pushed&direction=desc&per_page=${pageSize}&page=${page}`,
        deadline,
      );
      if (!Array.isArray(data)) throw unavailable();
      for (const item of data) {
        const repo = repoSchema.safeParse(item);
        if (repo.success) repos.set(repo.data.id, repo.data);
        else partial = true;
      }
      if (data.length < pageSize) break;
    } catch (error) {
      if (page === 1) throw error;
      partial = true;
      break;
    }
  }
  return {
    profile,
    repos: Array.from(repos.values()),
    partial: partial || repos.size !== profile.publicRepos,
    fetchedAt: new Date().toISOString(),
  };
}
// Bounded per-process cache and in-flight coalescing. No credentials in keys or values.
const results = new Map<string, { expires: number; data: Dataset }>();
const pending = new Map<string, Promise<Dataset>>();
const limits = new Map<string, { expires: number; count: number }>();
function bound<T>(m: Map<string, T>, max: number) {
  if (m.size >= max) m.delete(m.keys().next().value!);
}
export async function getDataset(
  login: string,
  kind: Kind,
  client = "shared",
  preview = false,
) {
  if (!handle.safeParse(login).success)
    throw new GitHubError(400, "Enter a valid GitHub username.");
  const name = login.toLowerCase(),
    full = kind + ":" + name,
    key = preview ? "preview:" + full : full,
    now = Date.now();
  if (preview) {
    const complete = results.get(full);
    if (complete && complete.expires > now) return complete.data;
    const loading = pending.get(full);
    if (loading) return loading;
  }
  const cached = results.get(key);
  if (cached && cached.expires > now) return cached.data;
  const current = pending.get(key);
  if (current) return current;
  let bucket = limits.get(client);
  if (!bucket || bucket.expires <= now) {
    bound(limits, 4096);
    bucket = { expires: now + 60000, count: 0 };
    limits.set(client, bucket);
  }
  if (++bucket.count > 25 || pending.size >= 20)
    throw new GitHubError(429, "Too many requests. Please wait a minute.", 60);
  const task = acquire(name, kind, preview)
    .then((data) => {
      bound(results, 100);
      results.set(key, {
        data,
        expires: Date.now() + (data.partial && !preview ? 60000 : 720000),
      });
      return data;
    })
    .finally(() => pending.delete(key));
  pending.set(key, task);
  return task;
}
export function clientKey(headers: Headers | Pick<Headers, "get">) {
  return (
    headers.get("x-real-ip")?.slice(0, 64) ||
    headers.get("x-forwarded-for")?.split(",")[0].trim().slice(0, 64) ||
    "shared"
  );
}
export function failure(e: unknown) {
  return e instanceof GitHubError ? e : unavailable();
}
export async function respond(
  req: Request,
  login: string,
  kind: Kind,
  render?: (d: Dataset) => Response,
  preview = false,
) {
  try {
    const data = await getDataset(login, kind, clientKey(req.headers), preview);
    return render ? render(data) : Response.json(data);
  } catch (e) {
    const err = failure(e);
    return Response.json(
      { error: err.message },
      {
        status: err.status,
        headers: err.retry ? { "Retry-After": String(err.retry) } : {},
      },
    );
  }
}
