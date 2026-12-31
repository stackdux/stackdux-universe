import {
  profileSchema,
  repoSchema,
  type Dataset,
} from "@/features/github/model";
export const profile = {
  id: 25,
  login: "orbit",
  name: "Orbit",
  type: "User",
  avatar_url: "https://avatars.githubusercontent.com/u/25",
  public_repos: 2,
};
export const raw = (id: number) => ({
  id,
  name: "repo-" + id,
  description: "Planet " + id,
  private: false,
  language: id % 2 ? "Go" : "Python",
  size: 1000 + id,
  stargazers_count: 500 - id,
  forks_count: 4,
  open_issues_count: 1,
  archived: id === 2,
  fork: id === 1,
  topics: ["orbital"],
  created_at: "2020-05-01T09:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  pushed_at: "2025-11-21T10:00:00Z",
  license: null,
});
export function data(n = 2): Dataset {
  return {
    profile: profileSchema.parse({ ...profile, public_repos: n }),
    repos: Array.from({ length: n }, (_, i) => repoSchema.parse(raw(i + 1))),
    partial: false,
    fetchedAt: "2026-01-01T00:00:00Z",
  };
}
