"use client";
import dynamic from "next/dynamic";
import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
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

const SystemCanvas = dynamic(() => import("@/features/universe/system"), {
  ssr: false,
});
export function Viewer({ data, path }: { data: Dataset; path: string }) {
  const { profile, repos } = data;
  const [settings, update] = useSettings();
  const [panel, show] = useState<"profile" | "list" | null>("profile");
  const [selected, setSelected] = useState<number | null>(null),
    [sector, setSector] = useState(0);
  const [mode, setMode] = useState<Mode>("System"),
    [reset, bump] = useState(0);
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
  const focus = system.planets.find((p) => p.id === selected),
    repo = repos.find((r) => r.id === selected);
  const pages = Math.ceil(repos.length / sectorSize);
  const mobile = width > 0 && width < 900;
  const paused = settings.paused || settings.reduced;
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
        if (e.key === "Escape" && !modal) {
          if (panel === "list" && !fallback) show(null);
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
              planets={planets}
              settings={settings}
              selected={focus}
              select={choose}
              mode={mode}
              reset={reset}
              offset={mobile ? 0 : focus ? 175 : panel ? -152 : 0}
              fail={fail}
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
        {!fallback && repos.length > 0 && !planets.length && (
          <p>No matches in this sector. Open search to see all results.</p>
        )}
        {error && <p role="alert">{error}</p>}
      </div>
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
                  paused ? { paused: false, reduced: false } : { paused: true },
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
              onClick={() => open("Export image")}
            >
              <Camera />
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
      {modal && (
        <ViewerDialog
          {...{ modal, settings, update, capture, path, login: profile.login }}
          close={() => open(null)}
        />
      )}
    </main>
  );
}
