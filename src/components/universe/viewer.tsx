"use client";
import Link from "next/link";
import { site, universeMetadata } from "@/lib/site";
import { remember } from "@/features/github/library";
import { Map as MapIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  History,
  Camera,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronDown,
  Maximize,
  Minimize,
  Orbit,
  Pause,
  Play,
  Search,
  Settings2,
  Share2,
  UserRoundSearch,
  UserRound,
  House,
  RotateCcw,
  Video,
  PanelsTopLeft,
} from "lucide-react";
import {
  type Dataset,
  filterRepos,
  defaultFilters,
} from "@/features/github/model";
import {
  useSettings,
  type Capture,
  type Mode,
} from "@/features/universe/settings";
import { generate, sectorFor, sectorSize } from "@/features/universe/engine";
import { Guard } from "@/features/universe/guard";
import { Brand } from "../layout";
import { Button, Tool } from "../ui/button";
import { Details, List, Stats } from "./panels";
import { ViewerDialog, type Modal } from "./dialogs";

import { Evolution } from "./evolution";
import type { ProfileQuery } from "./profile";
import {
  historyRange,
  historyPath,
  historyCursor,
} from "@/features/universe/history";
const Studio = dynamic(() => import("./studio"), { ssr: false });
const SystemCanvas = dynamic(() => import("@/features/universe/system"), {
  ssr: false,
});
export function Viewer({
  data,
  path,
  query,
}: {
  data: Dataset;
  path: string;
  query: ProfileQuery;
}) {
  const { profile, repos } = data;
  useEffect(() => {
    remember(profile.login);
  }, [profile.login]);
  const [evolution, timeline] = useState(query.mode === "evolution"),
    [playing, play] = useState(false);
  const range = useMemo(() => historyRange(data), [data]);
  const [cursor, seek] = useState(() =>
    historyCursor(range, query.year, query.month),
  );
  useEffect(() => {
    // Native history keeps the WebGL scene mounted, so update the active mode's head too.
    const meta = universeMetadata(profile.login, path, evolution);
    document.title = meta.title;
    const canonical = site + meta.alternates.canonical;
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute("href", canonical);
    for (const [selector, value] of [
      ['meta[property="og:url"]', canonical],
      ['meta[property="og:title"],meta[name="twitter:title"]', meta.title],
      [
        'meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]',
        meta.description,
      ],
    ])
      document
        .querySelectorAll(selector)
        .forEach((node) => node.setAttribute("content", value));
  }, [path, evolution, profile.login]);
  const url = evolution ? historyPath(path, cursor) : path;
  useEffect(() => {
    if (playing) return;
    const address =
      url + (query.from === "map" ? (evolution ? "&" : "?") + "from=map" : "");
    if (location.pathname + location.search !== address)
      window.history.replaceState(null, "", address);
  }, [url, playing, query.from, evolution]);
  const [settings, update] = useSettings();
  const [panel, show] = useState<"profile" | "list" | null>("profile");
  const [selected, setSelected] = useState<number | null>(null),
    [sector, setSector] = useState(0);
  const [mode, setMode] = useState<Mode>("System"),
    [reset, bump] = useState(0);
  const [editing, edit] = useState(false);
  const [modal, open] = useState<Modal | null>(null),
    [filters, setFilters] = useState(defaultFilters);
  const [fallback, lost] = useState(false),
    [full, setFull] = useState(false),
    [error, setError] = useState("");
  const [width, resize] = useState(0);
  const [capture, setCapture] = useState<Capture | null>(null);
  const ready = useCallback((fn: Capture | null) => setCapture(() => fn), []);
  const root = useRef<HTMLElement>(null);
  const fail = useCallback(() => {
    edit(false);
    lost(true);
    setSelected(null);
    setMode("System");
    show("list");
    open(null);
  }, []);
  const system = useMemo(() => generate(data), [data]);
  const results = useMemo(() => filterRepos(repos, filters), [repos, filters]);
  const planets = useMemo(
    () => sectorFor(results, system, sector),
    [sector, results, system],
  );
  const initialSector = useMemo(
    () => system.planets.slice(0, sectorSize),
    [system],
  );
  const focus = system.planets.find((p) => p.id === selected),
    repo = repos.find((r) => r.id === selected);
  const pages = Math.ceil(repos.length / sectorSize);
  const mobile = width > 0 && width < 900;
  const paused = settings.paused || settings.reduced;
  function switchMode() {
    play(false);
    timeline(!evolution);
    bump((v) => v + 1);
  }
  function home() {
    setSelected(null);
    setMode("System");
    bump((n) => n + 1);
    show(fallback ? "list" : mobile ? null : "profile");
  }
  function choose(id: number | null) {
    if (id === null) {
      home();
      show("profile");
      return;
    }
    const p = system.planets.find((p) => p.id === id);
    if (!p) return;
    setSector(p.sector);
    setSelected(id);
    show(null);
    setMode("Planet focus");
  }
  function toggle(next: "profile" | "list") {
    if (selected) home();
    show(panel === next ? (fallback ? "list" : null) : next);
  }
  useEffect(() => {
    const measure = () => resize(window.innerWidth);
    const sync = () => setFull(!!document.fullscreenElement);
    const raf = requestAnimationFrame(() => {
      measure();
      if (window.innerWidth < 900) show((v) => (v === "profile" ? null : v));
    });
    window.addEventListener("resize", measure);
    document.addEventListener("fullscreenchange", sync);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      document.removeEventListener("fullscreenchange", sync);
    };
  }, []);
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.current?.requestFullscreen();
    } catch {
      setError("Fullscreen is unavailable in this browser.");
      setTimeout(() => setError(""), 3500);
    }
  }
  const expand = (
    <Tool title={full ? "Exit fullscreen" : "Fullscreen"} onClick={fullscreen}>
      {full ? <Minimize /> : <Maximize />}
    </Tool>
  );
  return (
    <main
      className="viewer"
      ref={root}
      onKeyDown={(e) => {
        if (e.key === "Escape" && !modal && !editing) {
          if (evolution) switchMode();
          else if (panel === "list" && !fallback) show(null);
          else home();
        }
      }}
    >
      <h1 className="sr-only">{profile.login}’s GitHub Universe</h1>
      <header className="viewer-header">
        <Brand />
        <a
          href={"https://github.com/" + profile.login}
          target="_blank"
          rel="noreferrer"
        >
          @{profile.login}
        </a>
        {query.from === "map" && (
          <Link
            href={"/explore?view=map&star=" + profile.login}
            aria-label="Return to multiverse map"
            title="Return to multiverse map"
          >
            <MapIcon size={19} />
          </Link>
        )}
        <Button
          size="sm"
          variant="outline"
          aria-label="Evolution"
          aria-pressed={evolution}
          onClick={switchMode}
        >
          <History size={16} />
          <span>Evolution</span>
        </Button>
        <Tool title="Find a developer" onClick={() => open("Find a developer")}>
          <UserRoundSearch />
        </Tool>
        <Button
          size="sm"
          variant="outline"
          aria-label="Share universe"
          onClick={() => open("Share universe")}
        >
          <Share2 size={16} />
          <span>Share</span>
        </Button>
        {expand}
      </header>
      {!fallback && (
        <div
          className="viewport"
          role="img"
          aria-label={`3D system of ${profile.login}. Search planets to explore with a keyboard.`}
        >
          <Guard fail={fail}>
            <SystemCanvas
              system={system}
              planets={evolution ? initialSector : planets}
              cursor={evolution ? cursor : undefined}
              settings={
                evolution
                  ? { ...settings, paused: !playing, labels: true }
                  : settings
              }
              selected={evolution ? undefined : focus}
              select={evolution ? undefined : choose}
              mode={evolution ? "System" : mode}
              reset={reset}
              offset={evolution || mobile ? 0 : focus ? 175 : panel ? -152 : 0}
              fail={fail}
              editing={editing}
              onReady={ready}
            />
          </Guard>
        </div>
      )}
      <div className="system-status">
        {!fallback && !capture && <p role="status">Forming your system…</p>}
        {fallback && <p role="status">3D unavailable · Repository list</p>}
        {data.partial && (
          <p role="status">
            Partial data · {repos.length} of {profile.publicRepos} public repos
          </p>
        )}
        {!repos.length && !data.partial && <p>No public repositories yet.</p>}
        {!evolution && !fallback && repos.length > 0 && !planets.length && (
          <p>No matches in this sector. Open search to see all results.</p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
      {evolution ? (
        <Evolution
          {...range}
          {...{ data, cursor, playing, play, seek, fallback }}
          exit={switchMode}
        />
      ) : (
        <>
          {panel === "profile" && (
            <aside className="panel summary" aria-label="Universe overview">
              <Tool
                title="Collapse overview"
                onClick={() => show(fallback ? "list" : null)}
              >
                <ChevronsLeft />
              </Tool>
              <Stats data={data} />
              <Button
                variant="outline"
                className="w-full mt-5"
                onClick={() => show("list")}
              >
                <PanelsTopLeft size={16} />
                Browse repositories
              </Button>
            </aside>
          )}
          {panel === "list" && (
            <List
              data={data}
              filters={filters}
              set={setFilters}
              results={results}
              choose={choose}
              close={fallback ? undefined : () => show(null)}
            />
          )}
          {focus && repo && (
            <Details
              repo={repo}
              planet={focus}
              login={profile.login}
              close={home}
            />
          )}
          {!fallback && pages > 1 && !focus && (
            <div className="sectors">
              <Tool
                title="Previous sector"
                disabled={!sector}
                onClick={() => setSector(sector - 1)}
              >
                <ChevronLeft />
              </Tool>
              Sector {sector + 1} / {pages}
              <Tool
                title="Next sector"
                disabled={sector === pages - 1}
                onClick={() => setSector(sector + 1)}
              >
                <ChevronRight />
              </Tool>
            </div>
          )}
          {focus && !fallback && (
            <Button className="back" size="sm" variant="outline" onClick={home}>
              <RotateCcw size={14} />
              Overview
            </Button>
          )}
          <nav className="toolbar" aria-label="Universe controls">
            <Tool
              title="System overview"
              onClick={() => {
                setFilters(defaultFilters);
                home();
              }}
            >
              <House />
            </Tool>
            <Tool
              title="Profile"
              aria-pressed={panel === "profile"}
              onClick={() => toggle("profile")}
            >
              <UserRound />
            </Tool>
            {!fallback && (
              <>
                <div className="mode">
                  <Video size={18} />
                  <span>{mode}</span>
                  <ChevronDown size={13} />
                  <select
                    aria-label="Camera mode"
                    value={mode}
                    onChange={(e) => {
                      home();
                      setMode(e.target.value as Mode);
                      show(null);
                      if (e.target.value === "Cinematic")
                        update({ paused: false, reduced: false });
                    }}
                  >
                    <option>System</option>
                    <option>Free exploration</option>
                    <option>Cinematic</option>
                    {focus && <option>Planet focus</option>}
                  </select>
                </div>
                <Tool
                  title={paused ? "Play" : "Pause"}
                  onClick={() =>
                    update(
                      paused
                        ? { paused: false, reduced: false }
                        : { paused: true },
                    )
                  }
                >
                  {paused ? <Play /> : <Pause />}
                </Tool>
              </>
            )}
            <Tool
              title="Search planets"
              aria-pressed={panel === "list"}
              onClick={() => toggle("list")}
            >
              <Search />
            </Tool>
            {!fallback && (
              <>
                <Tool
                  title="Orbital paths"
                  aria-pressed={settings.paths}
                  onClick={() => update({ paths: !settings.paths })}
                >
                  <Orbit />
                </Tool>
                <Tool
                  title="Export image"
                  disabled={!capture}
                  onClick={() => edit(true)}
                >
                  <Camera />
                  <span className="studio-shortcut">Wallpaper</span>
                </Tool>
                <Tool
                  title="Graphics settings"
                  onClick={() => open("Graphics settings")}
                >
                  <Settings2 />
                </Tool>
                {expand}
              </>
            )}
          </nav>
        </>
      )}
      {editing && capture && (
        <Studio
          capture={capture}
          settings={settings}
          data={[data]}
          planets={planets}
          focus={focus}
          close={() => edit(false)}
        />
      )}
      {modal && (
        <ViewerDialog
          {...{ modal, settings, update, path: url, login: profile.login }}
          close={() => open(null)}
        />
      )}
    </main>
  );
}
