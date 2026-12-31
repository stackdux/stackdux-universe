import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  useRef,
  useLayoutEffect,
  useMemo,
  type ComponentRef,
  type RefObject,
} from "react";
import { Vector3, PerspectiveCamera, MathUtils } from "three";
import type { Mode } from "./settings";
import type { OrbitSampler, Planet } from "./engine";

function repel(eye: Vector3, point: Vector3, r: number, away: Vector3) {
  away.subVectors(eye, point);
  const squared = away.lengthSq();
  if (squared < r * r)
    eye
      .copy(point)
      .addScaledVector(squared ? away.normalize() : away.set(0, 0, 1), r);
}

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
  sample,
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
  sample: OrbitSampler;
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const size = useThree((s) => s.size);
  const duration = useRef(0),
    previous = useRef(new Vector3()),
    manual = useRef(false);
  const initial = useRef(true);
  const invalidate = useThree((s) => s.invalidate);
  const scratch = useMemo(
    () => ({
      center: new Vector3(),
      shift: new Vector3(),
      direction: new Vector3(),
      dest: new Vector3(),
      focusDirection: new Vector3(0.15, 0.35, 1).normalize(),
      point: new Vector3(),
      away: new Vector3(),
    }),
    [],
  );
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
    invalidate();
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
  }, [
    reset,
    mode,
    selected,
    camera,
    size,
    offset,
    distance,
    reduced,
    history,
    invalidate,
  ]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c) return;
    const t = clock.current;
    const focus = mode === "Planet focus" && selected;
    const { center, shift, direction, dest, focusDirection, point, away } =
      scratch;
    if (focus) center.fromArray(sample(focus, t));
    else center.set(0, 0, 0);
    const delta = Math.min(0.07, dt);
    const cinema = (mode === "Cinematic" || history) && !manual.current;
    const follow = focus && duration.current >= 1;
    if (follow) {
      shift.subVectors(center, previous.current);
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
      direction.set(
        Math.sin(theta) * Math.cos(elevation),
        Math.sin(elevation),
        Math.cos(theta) * Math.cos(elevation),
      );
      if (focus)
        dest
          .copy(center)
          .addScaledVector(
            focusDirection,
            focus.radius * (size.width < 900 ? 8.3 : 4.85),
          );
      else
        dest
          .copy(direction)
          .multiplyScalar(distance * (history ? 1.13 : cinema ? 0.93 : 1.06));
      const k = reduced
        ? 1
        : 1 - Math.exp(-delta * (duration.current < 1 ? 6.8 : 3));
      c.target.lerp(center, k);
      camera.position.lerp(dest, k);
      duration.current += reduced ? 1 : delta;
      if (paused && duration.current < 1) invalidate();
    }
    previous.current.copy(center);
    // Keep the camera outside each solid even during transitions and manual panning.
    repel(camera.position, point.set(0, 0, 0), 2.12, away);
    for (const p of planets)
      repel(
        camera.position,
        point.fromArray(sample(p, t)),
        p.radius + 0.28,
        away,
      );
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
