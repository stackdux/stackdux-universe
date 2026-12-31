import { useRef, useState, useEffect } from "react";
import { Minus, Plus, Scan } from "lucide-react";
import { Tool } from "@/components/ui/button";
import { random } from "@/features/universe/engine";
import { featured, positions } from "./collection";
import { Preview, type Library } from "./preview";
const rng = random(74174);
// A seeded spiral with diffuse outer arms. Profile placement is independent.
const stars = Array.from({ length: 960 }, (_, i) => {
  const r = 35 + rng() * 540,
    spread = rng() - 0.5;
  const theta =
    ((i % 3) * Math.PI * 2) / 3 +
    Math.log(r) * 2.22 +
    spread * (i % 4 === 0 ? 4 : 0.56);
  return {
    cx: 600 + Math.cos(theta) * r,
    cy: 300 + Math.sin(theta) * r * 0.36 + (rng() - 0.5) * 40,
    r: 0.25 + rng() * 1.1,
    opacity: rng() * 0.87,
    fill: i % 3 === 1 ? "#b1d3ff" : "#ffdeb7",
  };
});
const clamp = (v: number, limit: number) =>
  Math.max(-limit, Math.min(limit, v));
const backdrop = (
  <svg viewBox="0 0 1200 600" aria-hidden="true" fill="#f1e3ff">
    <defs>
      <radialGradient id="distant-galaxy">
        <stop stopColor="#fff6cd" />
        <stop offset=".14" stopColor="#ffe6bf" stopOpacity=".67" />
        <stop offset=".48" stopColor="#9b89f7" stopOpacity=".22" />
        <stop offset="1" stopColor="#9270f5" stopOpacity="0" />
      </radialGradient>
    </defs>
    <g fill="url(#distant-galaxy)">
      <ellipse
        rx={123}
        ry={18}
        transform="translate(304 179) rotate(-24)"
        opacity=".66"
      />
      <ellipse
        rx={80}
        ry={10}
        transform="translate(822 418) rotate(15)"
        opacity=".8"
      />
      <ellipse
        rx={380}
        ry={50}
        transform="translate(600 300) rotate(-7)"
        opacity=".45"
      />
    </g>
    {stars.map((s, i) => (
      <circle key={i} {...s} />
    ))}
  </svg>
);
export function MultiverseMap({
  selected,
  select,
  library,
}: {
  selected: string;
  select: (v: string) => void;
  library: Library;
}) {
  const [scale, zoom] = useState(1),
    [at, pan] = useState(() => {
      const [x, y] = positions[featured.indexOf(selected)];
      return [600 - x, 300 - y];
    });
  const chart = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = chart.current!;
    function preventScroll(e: WheelEvent) {
      if (!e.ctrlKey) e.preventDefault();
    }
    el.addEventListener("wheel", preventScroll, { passive: false });
    return () => el.removeEventListener("wheel", preventScroll);
  }, []);
  const drag = useRef<number[] | null>(null);
  function adjust(delta: number) {
    const next = Math.min(3, Math.max(0.68, scale + delta));
    zoom(next);
    pan(at.map((v) => (v * next) / scale));
  }
  function center(i: number) {
    const [x, y] = positions[i];
    pan([(600 - x) * scale, (300 - y) * scale]);
    select(featured[i]);
  }
  return (
    <>
      <div className="atlas">
        <div
          className="star-chart"
          ref={chart}
          role="group"
          aria-label="Multiverse map"
          onWheel={(e) => !e.ctrlKey && adjust(e.deltaY < 0 ? 0.12 : -0.12)}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button,select")) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = [e.clientX - at[0], e.clientY - at[1]];
          }}
          onPointerMove={(e) => {
            if (drag.current)
              pan([
                clamp(e.clientX - drag.current[0], 600 * scale),
                clamp(e.clientY - drag.current[1], 300 * scale),
              ]);
          }}
          onLostPointerCapture={() => (drag.current = null)}
        >
          <div
            className="star-cluster"
            style={{
              transform: `translate(${at[0]}px,${at[1]}px) scale(${scale})`,
            }}
          >
            {backdrop}
            {featured.map((name, i) => (
              <button
                key={name}
                aria-label={"Preview " + name}
                aria-pressed={name === selected}
                onClick={() => center(i)}
                onFocus={(e) => {
                  if (e.target.matches(":focus-visible")) center(i);
                }}
                style={{
                  left: positions[i][0],
                  top: positions[i][1],
                  transform: `translate(-50%,-50%) scale(${1 / scale})`,
                }}
              >
                <i
                  style={{
                    color: ["#ffba71", "#91baff", "#dd91ff", "#fff4bd"][i % 4],
                  }}
                />
                {name}
              </button>
            ))}
          </div>
          <div className="map-controls">
            <Tool
              title="Zoom in"
              disabled={scale >= 3}
              onClick={() => adjust(0.28)}
            >
              <Plus />
            </Tool>
            <Tool
              title="Zoom out"
              disabled={scale <= 0.68}
              onClick={() => adjust(-0.28)}
            >
              <Minus />
            </Tool>
            <Tool
              title="Reset map"
              onClick={() => {
                zoom(1);
                pan([0, 0]);
              }}
            >
              <Scan />
            </Tool>
            <select
              aria-label="Select universe"
              value={selected}
              onChange={(e) => center(featured.indexOf(e.target.value))}
            >
              {featured.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
        </div>
        <Preview library={library} map name={selected} key={selected} />
      </div>
      <p className="sample-note">
        Drag to pan. Select a star to center it. Map positions are decorative.
      </p>
    </>
  );
}
