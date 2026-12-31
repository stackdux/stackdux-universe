"use client";
import { Thumbnail } from "@/components/universe/thumbnail";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState, useCallback, useMemo, useRef, useEffect } from "react";
import {
  ArrowUpRight,
  Orbit,
  RotateCcw,
  Play,
  Pause,
  Palette,
  Clapperboard,
  Focus,
  Images,
} from "lucide-react";
import { Button, Tool } from "@/components/ui/button";
import { CopyButton } from "@/components/universe/dialogs";
import { Details, Stats } from "@/components/universe/panels";
import { useSettings, type Capture } from "@/features/universe/settings";
import { generate } from "@/features/universe/engine";
import { Guard } from "@/features/universe/guard";
import type { Dataset } from "@/features/github/model";
import { site } from "@/lib/site";
import "./collision.css";

const Canvas = dynamic(() => import("@/features/universe/system"), {
  ssr: false,
});
const Studio = dynamic(() => import("@/components/universe/studio"), {
  ssr: false,
});
const modes = {
  side: "Side by side",
  collision: "Collision",
  binary: "Binary star",
  shared: "Shared languages",
};

export function Collision({
  left,
  right,
  initial,
}: {
  left: Dataset;
  right: Dataset;
  initial: string;
}) {
  const [settings] = useSettings();
  const [mode, setMode] = useState(
    Object.hasOwn(modes, initial) ? initial : "side",
  );
  const [highlight, light] = useState(mode === "shared");
  const [snap, refocus] = useState(0);
  const [focus, aim] = useState(0),
    [reset, again] = useState(0);
  const [paused, pause] = useState(false),
    [paths, orbit] = useState(true);
  const [capture, ready] = useState<Capture | null>(null),
    [editing, edit] = useState(false);
  const [fallback, set] = useState(false);
  const fail = useCallback(() => {
    edit(false);
    set(true);
  }, []);
  const [selection, select] = useState<{ i: number; id: number } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [a, b] = [left.profile.login, right.profile.login];
  const path =
    `/compare?a=${a}&b=${b}` + (mode === "side" ? "" : "&mode=" + mode);
  useEffect(() => {
    if (location.pathname + location.search !== path)
      window.history.replaceState(null, "", path);
  }, [path]);
  const systems = useMemo(
    () => [generate(left), generate(right)],
    [left, right],
  );
  const shared = useMemo(() => {
    const langs = new Set(left.repos.map((r) => r.language));
    return new Set(
      right.repos.flatMap((r) =>
        r.language && langs.has(r.language) ? [r.language] : [],
      ),
    );
  }, [left, right]);
  const data = [left, right];
  const selected =
    selection && data[selection.i].repos.find((r) => r.id === selection.id);
  const planets = useMemo(
    () => systems.flatMap((s) => s.planets.slice(0, 16)),
    [systems],
  );
  function inspect(i: number, id: number | null) {
    if (id === null) {
      aim(i ? 1 : -1);
      return;
    }
    select({ i, id });
    dialog.current?.showModal();
  }
  function start(key: string, hold = false) {
    setMode(key);
    pause(hold);
    light(key === "shared");
    aim(0);
    again((n) => n + 1);
  }
  const sceneSettings = { ...settings, labels: false, paths, paused };
  return (
    <>
      {!fallback ? (
        <section className="collision" aria-label="Galaxy Collision">
          <div className="encounter-view">
            <Guard fail={fail}>
              <Canvas
                system={systems[0]}
                planets={planets}
                pair={{
                  right: systems[1],
                  mode,
                  focus,
                  snap,
                  inspect,
                  shared: highlight ? shared : undefined,
                }}
                offset={0}
                mode="System"
                settings={sceneSettings}
                reset={reset}
                onReady={ready}
                editing={editing}
                fail={fail}
              />
            </Guard>
            {!capture && <p role="status">Forming both systems…</p>}
          </div>
          <div className="encounter-tabs">
            {Object.entries(modes).map(([key, name]) => (
              <Button
                key={key}
                size="sm"
                variant="ghost"
                aria-pressed={mode === key}
                onClick={() => start(key)}
              >
                {name}
              </Button>
            ))}
          </div>
          <div className="encounter-controls">
            <div>
              {[a, "Both", b].map((name, i) => (
                <Button
                  key={i}
                  size="sm"
                  variant="ghost"
                  aria-label={
                    i === 1 ? "Focus both universes" : "Focus " + name
                  }
                  aria-pressed={focus === i - 1}
                  onClick={() => {
                    aim(i - 1);
                    refocus((n) => n + 1);
                  }}
                >
                  {i === 1 ? <Focus size={15} /> : <i />}
                  <span>{name}</span>
                </Button>
              ))}
            </div>
            <div>
              <Tool
                title="Play collision cinematic"
                onClick={() => start("collision")}
              >
                <Clapperboard />
              </Tool>
              <Tool title="Reset collision" onClick={() => start("side", true)}>
                <RotateCcw />
              </Tool>
              <Tool
                title={paused ? "Resume animation" : "Pause animation"}
                onClick={() => pause(!paused)}
                disabled={settings.reduced}
              >
                {paused ? <Play /> : <Pause />}
              </Tool>
              <Tool
                title="Orbital paths"
                onClick={() => orbit(!paths)}
                aria-pressed={paths}
              >
                <Orbit />
              </Tool>
              <Tool
                title="Highlight shared languages"
                aria-pressed={highlight}
                disabled={!shared.size}
                onClick={() => light(!highlight)}
              >
                <Palette />
              </Tool>
              <Button
                size="sm"
                variant="outline"
                aria-label="Wallpaper Studio"
                disabled={!capture}
                onClick={() => edit(true)}
              >
                <Images size={16} />
                <span>Wallpaper</span>
              </Button>
            </div>
          </div>
        </section>
      ) : (
        <p role="status">
          3D unavailable · 2D previews show up to 16 planets. Inspect any loaded
          repository below.
        </p>
      )}
      <div className="pair-note">
        <div>
          <strong>Common primary languages</strong> ·{" "}
          {[...shared].sort().join(", ") || "None in the loaded repositories"}
          <p>
            {!fallback && highlight && shared.size > 0
              ? "Cyan marks shared languages. "
              : ""}
            Distances and light trails are artistic. They do not imply
            repository relationships.
            {!fallback &&
              systems.some((s) => s.planets.length > 16) &&
              " Each system shows up to 16 detailed planets and groups additional repositories into an outer belt."}
            {settings.reduced && " Reduced motion is on."}
          </p>
        </div>
        <CopyButton text={site + path}>Copy comparison link</CopyButton>
      </div>
      <div className="comparison">
        {data.map((d, i) => (
          <article className="panel" key={i}>
            {fallback && (
              <Thumbnail
                data={{
                  starSeed: systems[i].starSeed,
                  planets: systems[i].planets
                    .slice(0, 16)
                    .map((p) => ({ ...p, color: p.palette[0] })),
                }}
              />
            )}
            <Stats data={d} compare />
            {d.repos.length ? (
              <select
                aria-label={"Inspect repository of " + d.profile.login}
                value=""
                onChange={(e) => inspect(i, +e.target.value)}
              >
                <option value="" disabled>
                  Inspect a repository
                </option>
                {d.repos.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                    {r.language ? " · " + r.language : ""}
                  </option>
                ))}
              </select>
            ) : (
              <p>No repositories to display.</p>
            )}
            <Link
              prefetch={false}
              href={(d.profile.org ? "/org/" : "/u/") + d.profile.login}
            >
              Open universe <ArrowUpRight size={16} />
            </Link>
          </article>
        ))}
      </div>
      <dialog
        aria-label="Inspect repository"
        ref={dialog}
        className="inspect"
        onClose={() => select(null)}
      >
        {selected && selection && (
          <Details
            login={data[selection.i].profile.login}
            repo={selected}
            planet={systems[selection.i].planets.find(
              (p) => p.id === selected.id,
            )!}
            close={() => dialog.current?.close()}
          />
        )}
      </dialog>
      {editing && capture && (
        <Studio
          data={data}
          planets={planets}
          settings={sceneSettings}
          capture={capture}
          close={() => edit(false)}
        />
      )}
    </>
  );
}
