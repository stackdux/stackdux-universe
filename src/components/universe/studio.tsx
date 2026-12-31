"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, RotateCcw, X } from "lucide-react";
import { summarize, type Dataset } from "@/features/github/model";
import {
  formats,
  saveWallpaper,
  type Capture,
  type Artwork,
} from "@/features/universe/wallpaper";
import type { Planet } from "@/features/universe/engine";
import type { Settings } from "@/features/universe/settings";
import { Button, Tool } from "../ui/button";
import "./studio.css";

const framing = { yaw: 0, pitch: 0, zoom: 1, x: 0, y: 0 };
export default function Studio({
  capture,
  settings,
  data,
  planets,
  focus,
  close,
}: {
  capture: Capture;
  settings: Settings;
  data: Dataset[];
  planets: Planet[];
  focus?: Planet;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    preview = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(""),
    [guides, setGuides] = useState(true);
  const names = data.map((d) => d.profile.login);
  const pair = names.length === 2;
  const stats = useMemo(
    () =>
      data
        .map((d) => {
          const totals = summarize(d.repos);
          return `${d.repos.length}${d.partial ? " loaded" : ""} repos  ·  ${totals.stars} stars  ·  ${totals.forks} forks`;
        })
        .join("     /     "),
    [data],
  );
  const [art, set] = useState<Artwork>(() => ({
    ...framing,
    composition: pair ? "Galaxy Collision" : "Current view",
    size: formats.find(capture.supports) ?? formats[0],
    planet: focus?.id ?? planets[0]?.id ?? 0,
    paths: settings.paths,
    background: settings.background,
    labels: false,
    watermark: true,
    username: names.map((n) => "@" + n).join(" × "),
    stats: "",
    textSize: 1,
    anchor: "Bottom left",
    format: "PNG",
    quality: 0.92,
  }));
  const drag = useRef<{
    x: number;
    y: number;
    yaw: number;
    pitch: number;
  } | null>(null);
  const patch = (delta: Partial<Artwork>) => {
    set((old) => ({ ...old, ...delta }));
    setNotice("");
  };
  const ratio = art.size.width / art.size.height;
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => () => capture.releasePreview(), [capture]);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!preview.current) return;
      try {
        capture.render(art, preview.current, true);
      } catch {
        setNotice(
          "Preview unavailable. Try a smaller size or reopen the studio.",
        );
      }
    });
    return () => cancelAnimationFrame(id);
  }, [art, capture]);
  async function exportFile() {
    setBusy(true);
    try {
      await saveWallpaper(capture, art, names);
      setNotice("Image ready. Check your downloads.");
    } catch {
      setNotice(
        "This device could not render the image. Select a smaller size.",
      );
    } finally {
      setBusy(false);
    }
  }
  function toggle(label: string, on: boolean, change: (v: boolean) => void) {
    return (
      <label className="toggle">
        {label}
        <input
          type="checkbox"
          checked={on}
          onChange={(e) => change(e.target.checked)}
        />
      </label>
    );
  }
  function slider(
    label: string,
    key: "yaw" | "pitch" | "zoom" | "x" | "y" | "textSize" | "quality",
    min: number,
    max: number,
  ) {
    return (
      <label className="slider">
        {label}
        <input
          type="range"
          value={art[key]}
          min={min}
          max={max}
          step=".01"
          onChange={(e) => patch({ [key]: e.target.valueAsNumber })}
        />
      </label>
    );
  }
  const disabled = !capture.supports(art.size);
  return (
    <dialog
      className="studio"
      ref={dialog}
      onCancel={close}
      aria-label="Wallpaper Studio"
    >
      <header>
        <h2>Wallpaper Studio</h2>
        <Tool title="Close studio" onClick={close}>
          <X />
        </Tool>
      </header>
      <div className="studio-workspace">
        <div className="studio-preview">
          <div
            className="art-frame"
            style={{
              width: `min(100cqw, ${ratio * 100}cqh)`,
              aspectRatio: ratio,
            }}
          >
            <canvas
              aria-label="Wallpaper preview"
              ref={preview}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                drag.current = {
                  x: e.clientX,
                  y: e.clientY,
                  yaw: art.yaw,
                  pitch: art.pitch,
                };
              }}
              onPointerMove={(e) => {
                const start = drag.current;
                if (start)
                  patch({
                    yaw: Math.max(
                      -3.14,
                      Math.min(3.14, start.yaw + (start.x - e.clientX) * 0.011),
                    ),
                    pitch: Math.max(
                      -1,
                      Math.min(1, start.pitch + (e.clientY - start.y) * 0.008),
                    ),
                  });
              }}
              onLostPointerCapture={() => (drag.current = null)}
            />
            {ratio < 1 && guides && (
              <div className="safe-area" aria-hidden="true" />
            )}
          </div>
        </div>
        <div className="studio-controls">
          <label>
            Composition
            <select
              value={art.composition}
              onChange={(e) => {
                const composition = e.target.value;
                patch({
                  ...framing,
                  composition,
                  ...(composition === "Cosmic Profile"
                    ? { stats, username: names.map((n) => "@" + n).join(" × ") }
                    : {}),
                });
              }}
            >
              {[
                ...(pair ? ["Galaxy Collision"] : []),
                "Current view",
                "Full Universe",
                "Cinematic",
                ...(!pair && planets.length ? ["Planet Portrait"] : []),
                ...(!pair ? ["Central Star"] : []),
                "Minimal",
                "Cosmic Profile",
              ].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {art.composition === "Planet Portrait" && (
            <label>
              Planet
              <select
                value={art.planet}
                onChange={(e) => patch({ planet: +e.target.value })}
              >
                {planets.map((p) => (
                  <option value={p.id} key={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {!pair && planets.length < data[0].repos.length && (
            <p>
              Current view · {planets.length} of {data[0].repos.length} loaded
              planets. Wide compositions include the rest as outer points.
              Statistics cover all loaded repositories.
            </p>
          )}
          <div className="studio-row">
            <label>
              Aspect ratio
              <select
                value={art.size.ratio}
                onChange={(e) =>
                  patch({
                    size: formats.find(
                      (f) => f.ratio === e.target.value && capture.supports(f),
                    )!,
                  })
                }
              >
                {[...new Set(formats.map((f) => f.ratio))].map((r) => (
                  <option
                    key={r}
                    disabled={
                      !formats.some((f) => f.ratio === r && capture.supports(f))
                    }
                  >
                    {r}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Resolution
              <select
                value={art.size.width}
                onChange={(e) =>
                  patch({
                    size: formats.find(
                      (f) =>
                        f.ratio === art.size.ratio &&
                        f.width === +e.target.value,
                    )!,
                  })
                }
              >
                {formats
                  .filter((f) => f.ratio === art.size.ratio)
                  .map((f) => (
                    <option
                      key={f.tag}
                      value={f.width}
                      disabled={!capture.supports(f)}
                    >
                      {f.width} × {f.height}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          {ratio < 1 && toggle("Safe area guides", guides, setGuides)}
          <details open>
            <summary>Framing</summary>
            {slider("Rotation", "yaw", -3.14, 3.14)}
            {slider("Elevation", "pitch", -1, 1)}
            {slider("Zoom", "zoom", 0.4, 3)}
            {slider("Horizontal", "x", -0.55, 0.55)}
            {slider("Vertical", "y", -0.55, 0.55)}
            <Button variant="ghost" size="sm" onClick={() => patch(framing)}>
              <RotateCcw size={14} />
              Reset framing
            </Button>
          </details>
          <details open>
            <summary>Scene</summary>
            {art.composition !== "Minimal" && (
              <>
                {toggle("Orbit lines", art.paths, (paths) => patch({ paths }))}
                {toggle("Stars and nebula", art.background, (background) =>
                  patch({ background }),
                )}
              </>
            )}
            {toggle("Planet labels", art.labels, (labels) => patch({ labels }))}
          </details>
          <details open>
            <summary>Typography</summary>
            {toggle("Include username", !!art.username, (v) =>
              patch({
                username: v ? names.map((n) => "@" + n).join(" × ") : "",
              }),
            )}
            {toggle("Repository statistics", !!art.stats, (v) =>
              patch({ stats: v ? stats : "" }),
            )}
            {toggle("StackDux Universe watermark", art.watermark, (watermark) =>
              patch({ watermark }),
            )}
            {(art.username || art.stats) && (
              <>
                <label>
                  Text position
                  <select
                    value={art.anchor}
                    onChange={(e) => patch({ anchor: e.target.value })}
                  >
                    {[
                      "Top left",
                      "Top center",
                      "Bottom left",
                      "Bottom center",
                    ].map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                </label>
                {slider("Text size", "textSize", 0.5, 2)}
              </>
            )}
          </details>
        </div>
      </div>
      <div className="studio-actions">
        <span role="status">
          {disabled ? "Resolution unavailable" : notice}
        </span>
        <select
          aria-label="Image format"
          value={art.format}
          onChange={(e) =>
            patch({ format: e.target.value as Artwork["format"] })
          }
        >
          <option>PNG</option>
          <option>JPEG</option>
        </select>
        {art.format === "JPEG" && slider("Quality", "quality", 0.5, 1)}
        <Button onClick={exportFile} disabled={busy || disabled}>
          <Download size={16} />
          {busy ? "Rendering…" : "Download " + art.format}
        </Button>
      </div>
    </dialog>
  );
}
