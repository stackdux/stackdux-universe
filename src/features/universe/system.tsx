"use client";
import { useEffect, useRef, useState, useMemo, type RefObject } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { EncounterRig, type Encounter } from "./encounter";
import { Formation, Cluster } from "./formation";
import { monthOf } from "./history";
import { ProjectLabels } from "./labels";
import * as T from "three";
import { Fields, Star, Sphere, Glow } from "./bodies";
import {
  createOrbitSampler,
  random,
  type OrbitSampler,
  type Planet,
  type System,
} from "./engine";
import { CameraRig } from "./camera";
import { createCapture } from "./capture";
import { useActive } from "./guard";
import type { Settings, Mode, Capture } from "./settings";

export type SceneProps = {
  system: System;
  planets: Planet[];
  settings: Settings;
  selected?: Planet;
  mode: Mode;
  reset: number;
  offset: number;
  pair?: Encounter;
  editing?: boolean;
  cursor?: number;
  select?: (id: number | null) => void;
  fail: () => void;
  onReady?: (fn: Capture | null) => void;
};

function Background({ level }: { level: number }) {
  const sky = useLoader(T.TextureLoader, "/sky.webp");
  const aspect = useThree((s) => s.size.width / s.size.height);
  const stars = useMemo(() => {
    const rng = random(812);
    const vertices: number[] = [];
    for (let i = 0; i < [650, 1650, 3500][level]; i++) {
      const v = new T.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5)
        .normalize()
        .multiplyScalar(58 + rng() * 88);
      vertices.push(...v.toArray());
    }
    return new Float32Array(vertices);
  }, [level]);
  const texture = useMemo(() => {
    const t = sky.clone();
    t.colorSpace = T.SRGBColorSpace;
    t.repeat.set(Math.min(1, aspect / 1.6), Math.min(1, 1.6 / aspect));
    t.offset.set((1 - t.repeat.x) * 0.74, (1 - t.repeat.y) * 0.5);
    t.needsUpdate = true;
    return t;
  }, [sky, aspect]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <>
      <primitive object={texture} attach="background" />
      <points name="sky">
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[stars, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={0.15}
          color="#c7d7ff"
          opacity={0.78}
          transparent
          depthWrite={false}
        />
      </points>
    </>
  );
}
function Debris({
  p,
  shared,
}: {
  p: Planet;
  shared: ReturnType<typeof useSharedBodies>;
}) {
  const belt = useRef<T.InstancedMesh>(null);
  useEffect(() => {
    if (!belt.current) return;
    const rng = random(p.seed),
      o = new T.Object3D();
    for (let i = 0; i < p.asteroids; i++) {
      const a = rng() * Math.PI * 2,
        r = 1.55 + rng() * 0.52;
      o.position.set(Math.cos(a) * r, rng() * 0.2, Math.sin(a) * r);
      o.scale.setScalar(0.012 + rng() * 0.037);
      o.updateMatrix();
      belt.current.setMatrixAt(i, o.matrix);
    }
    belt.current.instanceMatrix.needsUpdate = true;
  }, [p]);
  return (
    <instancedMesh
      ref={belt}
      args={[shared.rock, shared.rockMaterial, p.asteroids]}
      rotation-z={p.axis}
    />
  );
}
function useSharedBodies(level: number) {
  const shared = useMemo(() => {
    const segments = [24, 40, 64][level];
    return {
      sphere: new T.SphereGeometry(1, segments, segments / 2),
      plane: new T.PlaneGeometry(),
      ring: new T.RingGeometry(1.16, 1.84, 96),
      rock: new T.IcosahedronGeometry(),
      rockMaterial: new T.MeshBasicMaterial({ color: "#a3a4bc" }),
      moon: new T.SphereGeometry(0.13, 12, 10),
      moonMaterial: new T.MeshBasicMaterial({ color: "#bec4d3" }),
    };
  }, [level]);
  useEffect(
    () => () => Object.values(shared).forEach((resource) => resource.dispose()),
    [shared],
  );
  return shared;
}
function Body({
  shared,
  p,
  time,
  level,
  paused,
  select,
  focus,
  cursor,
  reduced,
  highlight,
  paired,
  sample,
}: {
  p: Planet;
  shared: ReturnType<typeof useSharedBodies>;
  time: RefObject<number>;
  level: number;
  paused: boolean;
  select?: SceneProps["select"];
  paired: boolean;
  sample: OrbitSampler;
  focus: boolean;
  cursor?: number;
  reduced: boolean;
  highlight?: Set<string>;
}) {
  const body = useRef<T.Group>(null),
    moons = useRef<T.Group>(null);
  const surface = useRef<T.Group>(null);
  const shown = cursor === undefined || monthOf(p.created) <= cursor;
  const progress = useRef(shown ? 1 : 0);
  const light = useRef<[number, number, number]>([0, 1, 0]);
  useFrame((state, dt) => {
    if (!shown) {
      progress.current = 0;
      return;
    }
    if (!surface.current) return;
    progress.current =
      reduced || cursor === undefined
        ? 1
        : Math.min(1, progress.current + Math.min(0.08, dt) * 1.3);
    if (progress.current < 1 && state.frameloop === "demand")
      state.invalidate();
    const scale = T.MathUtils.smoothstep(progress.current, 0.18, 1);
    surface.current.scale.setScalar(p.radius * Math.max(0.001, scale));
    const [x, y, z] = sample(p, time.current);
    body.current?.position.set(x, y, z);
    if (moons.current) moons.current.rotation.y = time.current * 0.48;
    light.current[0] = -x;
    light.current[1] = p.orbit * 0.42 - y;
    light.current[2] = -z + p.orbit * 0.23;
    // As the binary closes, let the other star bend the terminator slightly.
    const center = paired && body.current?.parent?.position;
    if (center) {
      const gain =
        ((0.24 * p.orbit) / Math.max(1, center.length())) *
        Math.min(1, 9 / center.length());
      light.current[0] -= center.x * gain;
      light.current[1] -= center.y * gain;
      light.current[2] -= center.z * gain;
    }
  }, -0.2);
  return (
    <group
      visible={shown}
      ref={body}
      onClick={(e) => {
        if (shown && select && e.delta < 6) {
          e.stopPropagation();
          select?.(p.id);
        }
      }}
    >
      {cursor !== undefined && !reduced && (
        <Formation planet={p} progress={progress} level={level} />
      )}
      <group
        ref={surface}
        name={"planet-" + p.id}
        userData={{ planet: p.name }}
      >
        {highlight && p.language && highlight.has(p.language) && (
          <>
            <Glow
              plane={shared.plane}
              tint="#71faff"
              scale={6}
              strength={1.5}
              paused={paused}
            />
            <mesh rotation-x={-1.05}>
              <torusGeometry args={[1.65, 0.05, 6, 64]} />
              <meshBasicMaterial color="#88faff" />
            </mesh>
          </>
        )}
        <Sphere
          colors={p.palette}
          ringGeometry={shared.ring}
          geometry={focus ? undefined : shared.sphere}
          kind={p.type}
          spin={p.spin}
          phase={(p.seed % 1000) / 1000}
          axis={p.axis}
          rings={p.rings}
          quality={focus ? 2 : level}
          sun={light}
          activity={p.energy}
          paused={paused}
        />
        {(focus || level > 0) && (
          <Glow
            plane={shared.plane}
            scale={4}
            tint={p.palette[0]}
            strength={(focus ? 1.15 : 0.48) + p.energy * 0.32}
            paused={paused}
          />
        )}
        {p.asteroids > 0 && level > 0 && <Debris p={p} shared={shared} />}
        <group ref={moons}>
          {Array.from({ length: p.moons }, (_, i) => (
            <mesh
              key={i}
              geometry={shared.moon}
              material={shared.moonMaterial}
              position={[
                1.66 * Math.cos(i * 2.1),
                0.5 - 0.35 * i,
                1.66 * Math.sin(i * 2.1),
              ]}
            />
          ))}
        </group>
        {p.fork && (
          <mesh rotation={[1.45, 0.68, 0.6]}>
            <torusGeometry args={[1.21, 0.018, 4, 56]} />
            <meshBasicMaterial color={p.palette[1]} />
          </mesh>
        )}
      </group>
    </group>
  );
}
function Paths({ planets }: { planets: Planet[] }) {
  const coords = useMemo(() => {
    const lines: number[] = [];
    for (const p of planets) {
      const lane = Math.floor((p.orbit - 4) / 4);
      if (planets.find((q) => Math.floor((q.orbit - 4) / 4) === lane) !== p)
        continue;
      for (let i = 0; i < 180; i++)
        for (const step of [i, i + 1]) {
          const a = (step * Math.PI) / 90;
          lines.push(
            p.orbit * Math.cos(a),
            p.orbit * Math.sin(a) * Math.sin(p.tilt),
            p.orbit * Math.sin(a) * Math.cos(p.tilt),
          );
        }
    }
    return new Float32Array(lines);
  }, [planets]);
  return (
    <lineSegments name="orbits">
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[coords, 3]} />
      </bufferGeometry>
      <lineBasicMaterial transparent opacity={0.37} color="#899bdc" />
    </lineSegments>
  );
}
function World({
  system,
  planets,
  selected,
  select,
  paths,
  full,
  cursor,
  shared,
  level,
  clock,
  paused,
  reduced,
  highlight,
  cool,
  sample,
}: Pick<SceneProps, "system" | "planets" | "selected" | "select" | "cursor"> & {
  paths: boolean;
  full: boolean;
  shared: ReturnType<typeof useSharedBodies>;
  level: number;
  clock: RefObject<number>;
  paused: boolean;
  reduced: boolean;
  highlight?: Set<string>;
  cool?: boolean;
  sample: OrbitSampler;
}) {
  const rest = useMemo(() => {
    if (!full) return [];
    const detailed = new Set(planets.map((p) => p.id));
    return system.planets.filter((p) => !detailed.has(p.id));
  }, [full, system, planets]);
  return (
    <>
      <group
        name="sun"
        scale={1.69}
        onClick={(e) => {
          e.stopPropagation();
          select?.(null);
        }}
      >
        <Star paused={paused} phase={system.starSeed % 140} cool={cool} />
      </group>
      {system.org && cool === undefined && (
        <group name="sun" position={[-1.85, 0.87, 0.14]} scale={0.63}>
          <Star paused={paused} phase={23} />
        </group>
      )}
      {paths && <Paths planets={planets} />}
      {planets.map((p) => (
        <Body
          key={p.id}
          {...{ shared, p, level, paused, select, cursor, reduced, highlight }}
          sample={sample}
          time={clock}
          focus={selected === p}
          paired={cool !== undefined}
        />
      ))}
      {rest.length > 0 && (
        <Cluster
          planets={rest}
          studioOnly={cool === undefined && cursor === undefined}
          cursor={cursor}
          select={select ?? undefined}
          highlight={highlight}
        />
      )}
    </>
  );
}
function Scene({
  system,
  settings,
  planets,
  selected,
  select,
  mode,
  offset,
  reset,
  onReady,
  editing,
  cursor,
  pair,
  labels,
}: SceneProps & { labels: RefObject<HTMLDivElement | null> }) {
  const { gl, scene, camera, setDpr, get } = useThree();
  const sample = useMemo(() => createOrbitSampler(), []);
  const clock = useRef(0),
    frames = useRef({ time: 0, n: 0 });
  const [auto, adapt] = useState(() =>
    window.innerWidth < 700 || navigator.hardwareConcurrency <= 4 ? 0 : 1,
  );
  const [constrained, limit] = useState(false);
  const level =
    settings.quality === "Auto"
      ? auto
      : ["Low", "Medium", "High"].indexOf(settings.quality);
  const shared = useSharedBodies(level);
  const second = pair?.right;
  const systems = useMemo(
    () => (second ? [system, second] : []),
    [system, second],
  );
  const detailed = useMemo(
    () => systems.map((s) => s.planets.slice(0, 16)),
    [systems],
  );
  const span = useMemo(
    () =>
      Math.max(
        7,
        ...systems.map((s, i) =>
          s.planets.length > detailed[i].length
            ? 21
            : Math.max(0, ...detailed[i].map((p) => p.orbit + p.radius)),
        ),
      ),
    [systems, detailed],
  );
  const history = cursor !== undefined;
  const visible = history
    ? planets.filter((p) => monthOf(p.created) <= cursor)
    : planets;
  const paused = settings.paused || settings.reduced || !!editing;
  useEffect(() => {
    const dpr =
      constrained && settings.quality === "Auto" && level === 0
        ? 0.68
        : [0.85, 1.3, 2][level];
    setDpr(Math.min(window.devicePixelRatio, dpr));
  }, [level, setDpr, constrained, settings.quality]);
  useEffect(() => {
    onReady?.(
      createCapture(gl, scene, camera as T.PerspectiveCamera, () => {
        const controls = get().controls;
        return controls &&
          "target" in controls &&
          controls.target instanceof T.Vector3
          ? controls.target
          : undefined;
      }),
    );
    return () => onReady?.(null);
  }, [gl, scene, camera, onReady, get]);
  useFrame((_, dt) => {
    if (!paused) clock.current += Math.min(dt, 0.06);
    if (paused || settings.quality !== "Auto" || dt > 0.5) return;
    const f = frames.current;
    f.time += dt;
    f.n++;
    if (f.time > 4) {
      const fps = f.n / f.time;
      if (auto === 0 && fps < 20) limit(true);
      if (fps > 39 && constrained) limit(false);
      if (fps < 28 && auto > 0) adapt(auto - 1);
      if (fps > 57 && auto < 2 && gl.capabilities.maxTextureSize >= 8192)
        adapt(auto + 1);
      f.n = 0;
      f.time = 0;
    }
  }, -2);
  return (
    <>
      <Fields />
      {settings.background || editing ? (
        <Background level={level} />
      ) : (
        <color attach="background" args={["#050716"]} />
      )}
      {pair ? (
        <EncounterRig
          {...{ pair, span, reset, paused }}
          reduced={settings.reduced}
        >
          {([0, 1] as const).map((i) => (
            <World
              sample={sample}
              key={i}
              system={systems[i]}
              planets={detailed[i]}
              select={(id) => pair.inspect(i, id)}
              full
              shared={shared}
              clock={clock}
              paused={paused}
              reduced={settings.reduced}
              level={Math.min(1, level)}
              highlight={pair.shared}
              cool={i === 1}
              paths={settings.paths || !!editing}
            />
          ))}
        </EncounterRig>
      ) : (
        <>
          <CameraRig
            {...{
              mode,
              reset,
              selected,
              planets,
              clock,
              paused,
              reduced: settings.reduced,
              offset,
              sample,
              history,
              wide: history && system.planets.length > planets.length,
            }}
          />
          <World
            sample={sample}
            {...{
              system,
              planets,
              selected,
              select,
              cursor,
              shared,
              level,
              paused,
              clock,
            }}
            reduced={settings.reduced}
            full={history || !!editing}
            paths={settings.paths || !!editing}
          />
          {settings.labels && !selected && (
            <ProjectLabels
              sample={sample}
              root={labels}
              time={clock}
              planets={visible}
            />
          )}
        </>
      )}
    </>
  );
}
export default function SystemCanvas(props: SceneProps) {
  const surface = useRef<HTMLCanvasElement>(null);
  const active = useActive(surface);
  const still =
    props.editing || props.settings.paused || props.settings.reduced;
  const labels = useRef<HTMLDivElement>(null);
  return (
    <>
      <Canvas
        ref={surface}
        camera={{ fov: 43, near: 0.04, far: 350, position: [0, 24, 38] }}
        gl={{ antialias: true }}
        dpr={1}
        frameloop={active ? (still ? "demand" : "always") : "never"}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", props.fail, {
            once: true,
          });
        }}
      >
        <Scene {...props} labels={labels} />
      </Canvas>
      {props.settings.labels && !props.selected && !props.pair && (
        <div ref={labels} className="label-layer" aria-hidden="true">
          {props.planets
            .filter(
              (p) =>
                props.cursor === undefined ||
                monthOf(p.created) <= props.cursor,
            )
            .map((p) => (
              <span hidden className="planet-label" key={p.id}>
                {p.name}
              </span>
            ))}
        </div>
      )}
    </>
  );
}
