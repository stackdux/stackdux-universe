import { useEffect, useState, useMemo } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  SkipForward,
  RotateCcw,
  X,
} from "lucide-react";
import { monthOf, yearOf } from "@/features/universe/history";
import type { Dataset } from "@/features/github/model";
import { sectorSize } from "@/features/universe/engine";
import { Tool } from "../ui/button";
import "./evolution.css";

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export function Evolution({
  data,
  start,
  end,
  cursor,
  playing,
  play,
  seek,
  exit,
  fallback,
}: {
  data: Dataset;
  start: number;
  end: number;
  cursor: number;
  playing: boolean;
  play: (v: boolean) => void;
  seek: (v: number) => void;
  exit: () => void;
  fallback: boolean;
}) {
  const [speed, setSpeed] = useState(1);
  const clamp = (v: number) => Math.max(start, Math.min(end, v));
  const change = (v: number) => {
    play(false);
    seek(clamp(v));
  };
  const year = yearOf(cursor);
  const history = useMemo(
    () => [...data.repos].sort((a, b) => a.created.localeCompare(b.created)),
    [data],
  );
  const milestones = useMemo(
    () => [...new Set(history.map((r) => monthOf(r.created)))],
    [history],
  );
  const visible = history.filter((r) => monthOf(r.created) <= cursor);
  const latest = visible.at(-1);
  const added = latest
    ? visible.filter((r) => monthOf(r.created) === monthOf(latest.created))
    : [];
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(
      () => {
        const next = cursor + 1;
        seek(Math.min(end, next));
        if (next >= end) play(false);
      },
      Math.min(1100, 36000 / (end - start || 1)) / speed,
    );
    return () => clearTimeout(timer);
  }, [playing, seek, cursor, end, start, speed, play]);
  return (
    <>
      {fallback && (
        <ol className="evo-list panel">
          {visible.length ? (
            [...visible].reverse().map((r) => (
              <li key={r.id}>
                <a href={`https://github.com/${data.profile.login}/${r.name}`}>
                  {r.created.slice(0, 10)} · {r.name}
                </a>
              </li>
            ))
          ) : (
            <li>No repositories created yet in this selection.</li>
          )}
        </ol>
      )}
      <section aria-label="Evolution timeline" className="evolution panel">
        <div className="time-row">
          <strong>
            {months[cursor % 12]} {year}
          </strong>
          <span>
            {visible.length} / {history.length} worlds
          </span>
          <span className="milestone" key={latest?.id}>
            {latest
              ? `${latest.created.slice(0, 7)} · ${visible.length === added.length ? "First in this collection: " : ""}${latest.name}${added.length > 1 ? " + " + (added.length - 1) : ""}`
              : data.profile.created && monthOf(data.profile.created) === cursor
                ? "Account created"
                : "Waiting for the first world"}
          </span>
          <Tool title="Exit evolution" onClick={exit}>
            <X />
          </Tool>
        </div>
        <datalist id="repository-months">
          {milestones.map((v) => (
            <option
              key={v}
              value={v}
              label={months[v % 12] + " " + yearOf(v)}
            />
          ))}
        </datalist>
        <input
          type="range"
          list="repository-months"
          min={start}
          max={end}
          value={cursor}
          aria-label="Timeline"
          aria-valuetext={months[cursor % 12] + " " + year}
          onChange={(e) => change(e.target.valueAsNumber)}
          disabled={end === start}
        />
        <div className="time-row playback">
          <Tool
            title="Restart evolution"
            disabled={start === end}
            onClick={() => {
              seek(start);
              play(true);
            }}
          >
            <RotateCcw />
          </Tool>
          <Tool
            title="Previous year"
            disabled={cursor === start}
            onClick={() => change(cursor - 12)}
          >
            <ChevronLeft />
          </Tool>
          <Tool
            title={playing ? "Pause evolution" : "Play evolution"}
            disabled={start === end}
            onClick={() => {
              if (cursor === end) seek(start);
              play(!playing);
            }}
          >
            {playing ? <Pause /> : <Play />}
          </Tool>
          <Tool
            title="Next year"
            disabled={cursor === end}
            onClick={() => change(cursor + 12)}
          >
            <ChevronRight />
          </Tool>
          <Tool
            title="Jump to present"
            disabled={cursor === end}
            onClick={() => change(end)}
          >
            <SkipForward />
          </Tool>
          <select
            aria-label="Playback speed"
            value={speed}
            onChange={(e) => setSpeed(+e.target.value)}
          >
            {[0.5, 1, 2, 5].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
          <select
            aria-label="Month"
            value={cursor % 12}
            onChange={(e) => change(year * 12 + Number(e.target.value))}
          >
            {months.map((m, i) => (
              <option
                key={m}
                value={i}
                disabled={clamp(year * 12 + i) !== year * 12 + i}
              >
                {m}
              </option>
            ))}
          </select>
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => change(+e.target.value * 12 + (cursor % 12))}
          >
            {Array.from({ length: yearOf(end) - yearOf(start) + 1 }, (_, i) => (
              <option key={i}>{yearOf(start) + i}</option>
            ))}
          </select>
        </div>
        <p>
          Evolution reconstructs your universe using the creation dates of
          currently accessible public repositories. Appearance uses current
          metadata. Deleted repositories and past visibility are unknown.
          {history.length > sectorSize && !fallback
            ? " Outer points represent additional repositories."
            : ""}
        </p>
      </section>
    </>
  );
}
