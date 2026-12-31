import { OrbitControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import {
  useMemo,
  useLayoutEffect,
  useRef,
  type ComponentRef,
  type ReactNode,
} from "react";
import * as T from "three";
import { random, type System } from "./engine";

export type Encounter = {
  right: System;
  mode: string;
  focus: number;
  snap: number;
  shared?: Set<string>;
  inspect: (side: number, id: number | null) => void;
};

function Stream({ shared }: { shared: boolean }) {
  const dust = useMemo(() => {
    const pts = [],
      colors = [],
      rng = random(245);
    for (let i = 0; i < 840; i++) {
      const t = rng() * 2 - 1;
      const spread = (0.025 + 0.12 * rng()) * (1 - Math.abs(t));
      pts.push(
        t,
        Math.sin(t * Math.PI) * 0.28 + (rng() - 0.5) * spread,
        (rng() - 0.5) * spread * 3,
      );
      colors.push(
        ...new T.Color(
          shared ? "#8afaff" : t < 0 ? "#ffa456" : "#79baff",
        ).toArray(),
      );
    }
    return [new Float32Array(pts), new Float32Array(colors)];
  }, [shared]);
  return (
    <points name="stream" raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[dust[0], 3]} />
        <bufferAttribute attach="attributes-color" args={[dust[1], 3]} />
      </bufferGeometry>
      <pointsMaterial
        vertexColors
        size={shared ? 0.105 : 0.083}
        transparent
        depthWrite={false}
        opacity={shared ? 0.85 : 0.5}
        blending={T.AdditiveBlending}
      />
    </points>
  );
}

// Both systems stay in the same space. Only their parent transforms move.
export function EncounterRig({
  pair,
  span,
  reset,
  paused,
  reduced,
  children,
}: {
  pair: Encounter;
  span: number;
  reset: number;
  paused: boolean;
  reduced: boolean;
  children: ReactNode[];
}) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const left = useRef<T.Group>(null),
    right = useRef<T.Group>(null),
    stream = useRef<T.Group>(null);
  const elapsed = useRef(0),
    manual = useRef(false),
    first = useRef(true);
  const { camera, size, invalidate } = useThree();
  const temp = useMemo(
    () => ({
      aim: new T.Vector3(),
      end: new T.Vector3(),
      axis: new T.Vector3(),
      base: new T.Vector3(1, 0, 0),
    }),
    [],
  );
  useLayoutEffect(() => {
    elapsed.current = 0;
  }, [reset, pair.mode]);
  useLayoutEffect(() => {
    manual.current = false;
    invalidate();
  }, [reset, pair.focus, pair.mode, pair.snap, size, invalidate]);
  useFrame((_, dt) => {
    const c = controls.current;
    if (!c || !left.current || !right.current || !stream.current) return;
    const { aim, end, axis, base } = temp;
    const narrow = size.width < size.height * 1.14;
    const cinema = pair.mode === "collision";
    const side = pair.mode === "side";
    if (!paused) elapsed.current += Math.min(dt, 0.12);
    const time = elapsed.current;
    const approach = side
      ? 0
      : cinema && !reduced
        ? T.MathUtils.smootherstep(time, 0, 8)
        : 1;
    const angle =
      (narrow ? -Math.PI / 2 : 0) +
      approach * (0.34 + 0.13 * Math.sin(time * 0.3));
    const reach =
      (span + 1.5) *
      (1 - 0.47 * approach + (cinema ? 0.35 * (1 - approach) : 0));
    axis
      .set(Math.cos(angle), Math.sin(angle) * 0.77, -Math.sin(angle) * 0.638)
      .multiplyScalar(reach);
    left.current.position.copy(axis).negate();
    right.current.position.copy(axis);
    stream.current.scale.setScalar(reach);
    stream.current.quaternion.setFromUnitVectors(
      base,
      end.copy(axis).normalize(),
    );
    if (manual.current) return;
    aim.copy(axis).multiplyScalar(pair.focus);
    const w = span + (pair.focus ? 0 : Math.abs(axis.x));
    const h =
      span * 0.88 + (pair.focus ? 0 : Math.abs(Math.sin(angle)) * reach);
    const distance = 3 * Math.max((w * size.height) / size.width, h);
    const tilt = 0.72 - (cinema ? 0.36 * (1 - approach) : 0);
    end
      .set(0, Math.sin(tilt), Math.cos(tilt))
      .multiplyScalar(distance)
      .add(aim);
    const k =
      first.current || reduced ? 1 : 1 - Math.exp(-Math.min(dt, 0.1) * 6);
    first.current = false;
    c.target.lerp(aim, k);
    camera.position.lerp(end, k);
    c.update();
    if (
      paused &&
      !reduced &&
      (c.target.distanceToSquared(aim) > 1e-8 ||
        camera.position.distanceToSquared(end) > 1e-8)
    )
      invalidate();
  }, -0.4);
  return (
    <>
      <OrbitControls
        ref={controls}
        makeDefault
        enableDamping={!reduced}
        minDistance={3}
        maxDistance={245}
        onStart={() => {
          manual.current = true;
        }}
      />
      <group ref={left}>{children[0]}</group>
      <group ref={right}>{children[1]}</group>
      <group ref={stream} visible={pair.mode !== "side" || !!pair.shared?.size}>
        <Stream shared={!!pair.shared?.size} />
      </group>
    </>
  );
}
