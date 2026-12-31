import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  useRef,
  useLayoutEffect,
  type ComponentRef,
  type RefObject,
} from "react";
import { Vector3, PerspectiveCamera, MathUtils } from "three";
import type { Mode } from "./settings";
import { position, type Planet } from "./engine";

export function CameraRig({
  mode,
  reset,
  selected,
  planets,
  clock,
  paused,
  reduced,
  offset,
  history,
  wide,
}: {
  mode: Mode;
  reset: number;
  selected?: Planet;
  planets: Planet[];
  clock: RefObject<number>;
  paused: boolean;
  reduced: boolean;
  offset: number;
  history: boolean;
  wide: boolean;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const duration = useRef(0),
    previous = useRef(new Vector3()),
    manual = useRef(false);
  const initial = useRef(true);
  const span = Math.max(
    wide ? 21 : 3,
    ...planets.map((p) => p.orbit + p.radius),
  );
  const distance = Math.max(
    span + 3,
    (((span + 0.9) / Math.tan((Math.PI * camera.fov) / 360)) * 1.09) /
      Math.min(1.08, (size.width - Math.abs(offset * 2)) / size.height),
  );
  useLayoutEffect(() => {
    manual.current = false;
    duration.current = 0;
    camera.setViewOffset(
      size.width,
      size.height,
      offset,
      history
        ? Math.min(size.height * 0.14, 105)
        : selected && size.width < 900
          ? size.height * 0.23
          : selected
            ? 0
            : size.height * 0.035,
      size.width,
      size.height,
    );
    if (initial.current) {
      camera.position.set(
        0,
        distance * 0.69,
        distance * (reduced ? 0.78 : 1.11),
      );
      initial.current = false;
    }
  }, [reset, mode, selected, camera, size, offset, distance, reduced, history]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const t = clock.current;
    const focus = mode === "Planet focus" && selected;
    const center = focus ? new Vector3(...position(focus, t)) : new Vector3();
    const delta = Math.min(0.07, dt);
    const cinema = (mode === "Cinematic" || history) && !manual.current;
    const follow = focus && duration.current >= 1;
    if (follow) {
      const shift = center.clone().sub(previous.current);
      c.target.add(shift);
      camera.position.add(shift);
    }
    if (!manual.current && (duration.current < 1 || (cinema && !paused))) {
      const theta = history
        ? t * 0.048
        : cinema
          ? t * 0.09
          : mode === "Free exploration"
            ? 0.55
            : 0;
      const elevation = history
        ? 0.59
        : cinema
          ? 0.51 + Math.sin(t * 0.18) * 0.24
          : mode === "Free exploration"
            ? 0.45
            : 0.77;
      const direction = new Vector3(
        Math.sin(theta) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(theta) * Math.cos(elevation),
      );
      const dest = focus
        ? center
            .clone()
            .addScaledVector(
              new Vector3(0.15, 0.35, 1).normalize(),
              focus.radius * (size.width < 900 ? 8.3 : 4.85),
            )
        : direction.multiplyScalar(
            distance * (history ? 1.13 : cinema ? 0.93 : 1.06),
          );
      const k = reduced
        ? 1
        : 1 - Math.exp(-delta * (duration.current < 1 ? 6.8 : 3));
      c.target.lerp(center, k);
      camera.position.lerp(dest, k);
      duration.current += reduced ? 1 : delta;
    }
    previous.current.copy(center);
    // Keep the camera outside each solid even during transitions and manual panning.
    const repel = (point: Vector3, r: number) => {
      const dir = camera.position.clone().sub(point);
      if (dir.lengthSq() < r * r)
        camera.position
          .copy(point)
          .addScaledVector(
            dir.lengthSq() ? dir.normalize() : new Vector3(0, 0, 1),
            r,
          );
    };
    repel(new Vector3(), 2.12);
    for (const p of planets)
      repel(new Vector3(...position(p, t)), p.radius + 0.28);
    camera.position.clampLength(0, 195);
    c.update();
  }, -0.3);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enableDamping={!reduced}
      dampingFactor={0.09}
      enabled={mode !== "Cinematic"}
      enablePan={mode !== "Planet focus"}
      minDistance={selected ? selected.radius * 1.42 : 2.3}
      maxDistance={MathUtils.clamp(distance * 2, 45, 190)}
      onStart={() => {
        manual.current = true;
        duration.current = 1;
      }}
    />
  );
}
