import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { Vector3 } from "three";
import type { OrbitSampler, Planet } from "./engine";

type Box = { x: number; y: number; w: number; h: number };
const intersects = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < a.w + b.w + 3 && Math.abs(a.y - b.y) < a.h + b.h + 2;

// One projection pass for all DOM labels. Prefer a clear view of bodies over dense text.
export function ProjectLabels({
  root,
  planets,
  time,
  sample,
}: {
  root: RefObject<HTMLDivElement | null>;
  planets: Planet[];
  time: RefObject<number>;
  sample: OrbitSampler;
}) {
  const last = useRef(-1);
  const point = useRef(new Vector3());
  const boxes = useRef<Box[]>([]);
  useFrame(({ size, camera, clock, frameloop }) => {
    if (
      !root.current ||
      (frameloop === "always" &&
        clock.elapsedTime >= last.current &&
        clock.elapsedTime - last.current < 1 / 30)
    )
      return;
    last.current = clock.elapsedTime;
    const { width, height } = size;
    const occupied = boxes.current;
    const v = point.current;
    const n = planets.length;
    while (occupied.length < 2 * n + 1)
      occupied.push({ x: 0, y: 0, w: 0, h: 0 });
    for (let i = 0; i <= n; i++) {
      const planet = planets[i];
      if (planet) v.fromArray(sample(planet, time.current));
      else v.set(0, 0, 0);
      const depth = -v.applyMatrix4(camera.matrixWorldInverse).z;
      v.applyMatrix4(camera.projectionMatrix);
      const box = occupied[i];
      box.x = ((v.x + 1) * width) / 2;
      box.y = ((1 - v.y) * height) / 2;
      box.w = box.h =
        (height *
          camera.projectionMatrix.elements[5] *
          (planet?.radius ?? 1.7)) /
        (depth * 2);
    }
    let used = n + 1;
    const labels = root.current.children;
    for (let i = 0; i < n; i++) {
      const { x, y, h } = occupied[i];
      const label = labels.item(i) as HTMLSpanElement | null;
      if (!label) continue;
      const target = occupied[used];
      const w = Math.min(68, planets[i].name.length * 3.4 + 6);
      target.x = x;
      target.y = y + h + 14;
      target.w = w;
      target.h = 9;
      let skip =
        h < 2 ||
        x < w ||
        x > width - w ||
        target.y < 60 ||
        target.y > height - (width < 900 ? 74 : 99);
      for (let j = 0; j < used && !skip; j++)
        skip = intersects(occupied[j], target);
      if (label.hidden !== skip) label.hidden = skip;
      if (skip) continue;
      used++;
      const transform = `translate3d(${Math.round(x)}px,${Math.round(target.y)}px,0) translate(-50%,-50%)`;
      if (label.style.transform !== transform)
        label.style.transform = transform;
    }
  });
  return null;
}
