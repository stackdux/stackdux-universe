import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { Vector3 } from "three";
import { position, type Planet } from "./engine";

type Box = { x: number; y: number; w: number; h: number };
const intersects = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < a.w + b.w + 3 && Math.abs(a.y - b.y) < a.h + b.h + 2;

// One projection pass for all DOM labels. Prefer a clear view of bodies over dense text.
export function ProjectLabels({
  root,
  planets,
  time,
}: {
  root: RefObject<HTMLDivElement | null>;
  planets: Planet[];
  time: RefObject<number>;
}) {
  const last = useRef(-1);
  useFrame(({ size, camera, clock }) => {
    if (
      !root.current ||
      (clock.elapsedTime >= last.current &&
        clock.elapsedTime - last.current < 1 / 30)
    )
      return;
    last.current = clock.elapsedTime;
    const { width, height } = size;
    function screen(v: Vector3, r: number) {
      const depth = -v.applyMatrix4(camera.matrixWorldInverse).z;
      v.applyMatrix4(camera.projectionMatrix);
      const pixels =
        (height * camera.projectionMatrix.elements[5] * r) / (depth * 2);
      return {
        x: ((v.x + 1) * width) / 2,
        y: ((1 - v.y) * height) / 2,
        w: pixels,
        h: pixels,
      };
    }
    const bodies = planets.map((p) =>
      screen(new Vector3(...position(p, time.current)), p.radius),
    );
    const occupied = [...bodies, screen(new Vector3(), 1.7)];
    const labels = root.current.children;
    bodies.forEach(({ x, y, h }, i) => {
      const label = labels.item(i) as HTMLSpanElement | null;
      if (!label) return;
      const w = Math.min(68, planets[i].name.length * 3.4 + 6);
      const target = { x, y: y + h + 14, w, h: 9 };
      const skip =
        h < 2 ||
        x < w ||
        x > width - w ||
        target.y < 60 ||
        target.y > height - (width < 900 ? 74 : 99) ||
        occupied.some((b) => intersects(b, target));
      label.hidden = skip;
      if (skip) return;
      occupied.push(target);
      label.style.transform = `translate3d(${Math.round(x)}px,${Math.round(target.y)}px,0) translate(-50%,-50%)`;
    });
  });
  return null;
}
