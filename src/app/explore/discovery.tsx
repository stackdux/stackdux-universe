"use client";
import { useEffect, useState } from "react";
import { Compass, Map, Search, X } from "lucide-react";
import { Button, Tool } from "@/components/ui/button";
import { readList, saveList } from "@/features/github/library";
import { parseLogin } from "@/features/github/model";
import { Preview, type Library } from "./preview";
import { featured, languages, organizations } from "./collection";
import dynamic from "next/dynamic";
const MultiverseMap = dynamic(
  () => import("./map").then((m) => m.MultiverseMap),
  { loading: () => <p role="status">Loading star map…</p> },
);

const categories = [
  "Featured universes",
  "Open source galaxies",
  "Language collections",
  "Recently discovered",
  "Favorites",
];
function SearchResult({ query, library }: { query: string; library: Library }) {
  const [active, set] = useState("");
  const name = parseLogin(query);
  useEffect(() => {
    if (!name) return;
    const timer = setTimeout(() => set(name), 450);
    return () => clearTimeout(timer);
  }, [name]);
  if (!name)
    return <p role="alert">Enter a valid GitHub username or organization.</p>;
  if (active !== name) return <p role="status">Looking for @{name}…</p>;
  return (
    <div className="discoveries">
      <Preview name={name} key={name} library={library} />
    </div>
  );
}
export function Discovery({
  initial,
  star,
}: {
  initial: boolean;
  star: string;
}) {
  const [map, view] = useState(initial),
    [selected, select] = useState(featured.includes(star) ? star : featured[0]);
  const [category, choose] = useState(0),
    [limit, more] = useState(6),
    [language, group] = useState(0);
  const [query, search] = useState("");
  const [favorites, save] = useState<string[]>([]),
    [recent, historyList] = useState<string[]>([]);
  const [problem, notice] = useState("");
  useEffect(() => {
    const sync = () => {
      save(readList("favorites"));
      historyList(readList("recent"));
    };
    const id = requestAnimationFrame(sync);
    window.addEventListener("storage", sync);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("storage", sync);
    };
  }, []);
  useEffect(() => {
    const path = map ? "/explore?view=map&star=" + selected : "/explore";
    if (location.pathname + location.search !== path)
      window.history.replaceState(null, "", path);
  }, [map, selected]);
  const library = {
    favorites,
    favorite: (name: string) => {
      const list = favorites.includes(name)
        ? favorites.filter((n) => n !== name)
        : [name, ...favorites];
      if (!saveList("favorites", list))
        notice(
          "Local storage is unavailable. Changes will last for this visit only.",
        );
      save(list);
    },
  };
  const repo = languages[language][1];
  const names = [
    featured,
    organizations,
    [repo.split("/")[0]],
    recent,
    favorites,
  ][category];
  const value = query.trim();
  return (
    <>
      <div className="discover-bar">
        <div className="view-switch">
          {[false, true].map((v) => (
            <Button
              key={String(v)}
              variant="ghost"
              size="sm"
              aria-pressed={map === v}
              onClick={() => {
                view(v);
                search("");
              }}
            >
              {v ? <Map size={17} /> : <Compass size={17} />}
              {v ? "Multiverse map" : "Discovery"}
            </Button>
          ))}
        </div>
        <label className="explore-search">
          <Search size={17} />
          <input
            list="suggestions"
            aria-label="Search GitHub profiles"
            placeholder="GitHub username or organization"
            autoComplete="off"
            value={query}
            maxLength={100}
            onChange={(e) => {
              search(e.target.value);
              view(false);
            }}
          />
          {query && (
            <Tool title="Clear search" onClick={() => search("")}>
              <X />
            </Tool>
          )}
        </label>
        <datalist id="suggestions">
          {featured.map((n) => (
            <option value={n} key={n} />
          ))}
        </datalist>
      </div>
      {problem && <p role="alert">{problem}</p>}
      {map ? (
        <MultiverseMap {...{ selected, select, library }} />
      ) : (
        <>
          <div className="collections">
            {categories.map((c, i) => (
              <button
                key={c}
                aria-pressed={!value && category === i}
                onClick={() => {
                  choose(i);
                  more(6);
                  search("");
                }}
              >
                {c}
              </button>
            ))}
          </div>
          {value ? (
            <SearchResult query={value} library={library} />
          ) : (
            <>
              {category === 2 && (
                <div className="collection-intro">
                  <select
                    aria-label="Language collection"
                    value={language}
                    onChange={(e) => group(+e.target.value)}
                  >
                    {languages.map(([lang], i) => (
                      <option key={lang} value={i}>
                        {lang}
                      </option>
                    ))}
                  </select>
                  <span>
                    Selected for{" "}
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href={"https://github.com/" + repo}
                    >
                      {repo}
                    </a>
                  </span>
                </div>
              )}
              {category === 3 && (
                <div className="collection-intro">
                  Last 24 universes on this device.{" "}
                  {!!recent.length && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (!saveList("recent", []))
                          notice(
                            "This browser blocked changes to local storage.",
                          );
                        historyList([]);
                      }}
                    >
                      Clear history
                    </Button>
                  )}
                </div>
              )}
              {!names.length && (
                <p>
                  {category === 4
                    ? "Use the heart on a universe to save it on this device."
                    : "No recent universes yet."}
                </p>
              )}
              <div className="discoveries">
                {names.slice(0, limit).map((n) => (
                  <Preview name={n} key={n} library={library} />
                ))}
              </div>
              {names.length > limit && (
                <Button
                  className="mt-6"
                  variant="outline"
                  onClick={() => more(limit + 6)}
                >
                  Show more universes
                </Button>
              )}
            </>
          )}
        </>
      )}
      <p className="sample-note">
        Handpicked profiles, in no ranked order. Preview planets and languages
        sample up to 24 recently pushed public repositories per profile.
      </p>
    </>
  );
}
