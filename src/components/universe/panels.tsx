import Image from "next/image";
import { useMemo } from "react";
import { ArrowUpRight, ExternalLink, GitFork, Star, X } from "lucide-react";
import {
  type Dataset,
  type Repo,
  type Filters,
  summarize,
  defaultFilters,
} from "@/features/github/model";
import { palette, type Planet } from "@/features/universe/engine";
import { Button, Tool, buttonVariants } from "../ui/button";
import { GitHub } from "../layout";

const date = (d: string | null) =>
  d
    ? new Date(d).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      })
    : "Unavailable";
export function Stats({
  data,
  compare = false,
}: {
  data: Dataset;
  compare?: boolean;
}) {
  const { profile, repos, partial } = data;
  const stats = useMemo(() => summarize(repos), [repos]);
  return (
    <>
      <div className="identity">
        {/* GitHub avatar host is validated at the API boundary. */}
        {profile.avatar && (
          <Image
            unoptimized
            src={
              profile.avatar +
              (profile.avatar.includes("?") ? "&" : "?") +
              "s=96"
            }
            width="48"
            height="48"
            alt=""
            referrerPolicy="no-referrer"
          />
        )}
        <div>
          <h2>{profile.name}</h2>
          <a
            target="_blank"
            rel="noreferrer"
            href={"https://github.com/" + profile.login}
          >
            @{profile.login} <ArrowUpRight size={14} />
          </a>
        </div>
      </div>
      {partial && (
        <p className="notice">
          Showing {repos.length} of {profile.publicRepos} public repositories.
          Stars, forks and activity cover loaded repositories only.
        </p>
      )}
      <dl className="numbers">
        <div>
          <dt>Public repos</dt>
          <dd>{profile.publicRepos.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Stars</dt>
          <dd>{stats.stars.toLocaleString("en-US")}</dd>
        </div>
        <div>
          <dt>Forks</dt>
          <dd>{stats.forks.toLocaleString("en-US")}</dd>
        </div>
      </dl>
      {compare && (
        <>
          <p className="text-sm">Account created · {date(profile.created)}</p>
          <p className="text-sm">Latest push · {date(stats.latest)}</p>
        </>
      )}
      {repos.length > 0 && (
        <>
          <h3 className="sub">Languages by repository</h3>
          <div className="dist">
            {stats.languages.map(([lang, count]) => (
              <span
                key={lang}
                style={{ flex: count, background: palette(lang)[0] }}
              />
            ))}
          </div>
          <ul className="langs">
            {stats.languages.map(([lang, count]) => (
              <li key={lang}>
                <i style={{ background: palette(lang)[0] }} />
                {lang}
                <span>{count}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
export function Details({
  repo: r,
  login,
  planet,
  close,
}: {
  repo: Repo;
  login: string;
  planet: Planet;
  close: () => void;
}) {
  return (
    <aside className="panel detail" aria-label="Repository details">
      <Tool title="Close details" onClick={close}>
        <X />
      </Tool>
      <span className="eyebrow">{planet.className}</span>
      <h2>{r.name}</h2>
      {r.description && <p>{r.description}</p>}
      <div className="pills">
        {r.topics.map((t) => (
          <span key={t}>{t}</span>
        ))}
      </div>
      <dl className="facts">
        {Object.entries({
          Language: r.language || "Unknown",
          Stars: r.stars,
          Forks: r.forks,
          "Open issues¹": r.openIssues,
          Size: r.size.toLocaleString("en-US") + " KB",
          Created: date(r.created),
          "Last push": date(r.pushed),
          Status: r.archived ? "Archived" : "Active",
          ...(r.license ? { License: r.license } : {}),
        }).map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs">
        ¹ GitHub includes open pull requests in this count.
      </p>
      <a
        href={`https://github.com/${login}/${r.name}`}
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({
          variant: "outline",
          className: "mt-5 w-full",
        })}
      >
        <GitHub size={18} />
        View on GitHub <ExternalLink size={14} />
      </a>
    </aside>
  );
}
export function List({
  filters,
  set,
  results,
  data,
  choose,
  close,
}: {
  filters: Filters;
  set: (f: Filters) => void;
  results: Repo[];
  data: Dataset;
  choose: (id: number) => void;
  close?: () => void;
}) {
  const { languages } = useMemo(() => summarize(data.repos), [data.repos]);
  return (
    <aside className="panel repository-list" aria-label="Repository browser">
      {close && (
        <Tool title="Close search" onClick={close}>
          <X />
        </Tool>
      )}
      <h2>Find a planet</h2>
      <input
        aria-label="Search repositories"
        placeholder="Search repositories"
        value={filters.query}
        onChange={(e) => set({ ...filters, query: e.target.value })}
      />
      <div className="filters">
        <select
          aria-label="Language"
          value={filters.language}
          onChange={(e) => set({ ...filters, language: e.target.value })}
        >
          <option value="">All languages</option>
          {languages.map(([l]) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select
          aria-label="Sort by"
          value={filters.sort}
          onChange={(e) =>
            set({ ...filters, sort: e.target.value as Filters["sort"] })
          }
        >
          <option value="stars">Most stars</option>
          <option value="updated">Last updated</option>
          <option value="size">Largest size</option>
        </select>
        <select
          aria-label="Archive status"
          value={filters.archived}
          onChange={(e) => set({ ...filters, archived: e.target.value })}
        >
          <option value="">All statuses</option>
          <option value="true">Archived</option>
          <option value="false">Active</option>
        </select>
        <select
          aria-label="Fork status"
          value={filters.fork}
          onChange={(e) => set({ ...filters, fork: e.target.value })}
        >
          <option value="">All sources</option>
          <option value="false">Original</option>
          <option value="true">Forks</option>
        </select>
      </div>
      <div className="flex items-center justify-between my-3">
        <span aria-live="polite">{results.length} repositories</span>
        <Button variant="ghost" size="sm" onClick={() => set(defaultFilters)}>
          Reset
        </Button>
      </div>
      {!results.length && <p>No repositories match this view.</p>}
      <ul>
        {results.map((r) => (
          <li key={r.id}>
            <button onClick={() => choose(r.id)}>
              <i style={{ background: palette(r.language)[0] }} />
              {r.name}
              <span>
                <Star size={12} />
                {r.stars}
                <GitFork size={12} />
                {r.forks}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
