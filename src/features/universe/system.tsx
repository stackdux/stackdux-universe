"use client";
import { useEffect, useRef, useState, useMemo, type RefObject } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { ProjectLabels } from "./labels";
import * as T from "three";
import { Fields, Star, Sphere, Glow } from "./bodies";
import { position, random, type Planet, type System } from "./engine";
import { CameraRig } from "./camera";
import { capture } from "./capture";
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
  mini?: boolean;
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
      <points>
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
function Debris({ p }: { p: Planet }) {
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
      args={[undefined, undefined, p.asteroids]}
      rotation-z={p.axis}
    >
      <icosahedronGeometry />
      <meshBasicMaterial color="#a3a4bc" />
    </instancedMesh>
  );
}
function useSharedBodies(level: number) {
  const shared = useMemo(() => {
    const segments = [24, 40, 64][level];
    return {
      sphere: new T.SphereGeometry(1, segments, segments / 2),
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
}: {
  p: Planet;
  shared: ReturnType<typeof useSharedBodies>;
  time: RefObject<number>;
  level: number;
  paused: boolean;
  select?: SceneProps["select"];
  focus: boolean;
}) {
  const body = useRef<T.Group>(null),
    moons = useRef<T.Group>(null);
  const light = useRef<[number, number, number]>([0, 1, 0]);
  useFrame(() => {
    const [x, y, z] = position(p, time.current);
    body.current?.position.set(x, y, z);
    if (moons.current) moons.current.rotation.y = time.current * 0.48;
    light.current[0] = -x;
    light.current[1] = p.orbit * 0.42 - y;
    light.current[2] = -z + p.orbit * 0.23;
  }, -0.2);
  return (
    <group
      ref={body}
      scale={p.radius}
      onClick={(e) => {
        if (e.delta < 6) {
          e.stopPropagation();
          select?.(p.id);
        }
      }}
    >
      <Sphere
        colors={p.palette}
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
          scale={4}
          tint={p.palette[0]}
          strength={(focus ? 1.15 : 0.48) + p.energy * 0.32}
          paused={paused}
        />
      )}
      {p.asteroids > 0 && level > 0 && <Debris p={p} />}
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
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[coords, 3]} />
      </bufferGeometry>
      <lineBasicMaterial transparent opacity={0.37} color="#899bdc" />
    </lineSegments>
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
  mini = false,
  labels,
}: SceneProps & { labels: RefObject<HTMLDivElement | null> }) {
  const { gl, scene, camera, setDpr } = useThree();
  const clock = useRef(0),
    frames = useRef({ time: 0, n: 0 });
  const [auto, adapt] = useState(() =>
    window.innerWidth < 700 || navigator.hardwareConcurrency <= 4 ? 0 : 1,
  );
  const level = mini
    ? 0
    : settings.quality === "Auto"
      ? auto
      : ["Low", "Medium", "High"].indexOf(settings.quality);
  const shared = useSharedBodies(level);
  const paused = settings.paused || settings.reduced;
  useEffect(() => {
    setDpr(Math.min(window.devicePixelRatio, [0.85, 1.3, 2][level]));
  }, [level, setDpr]);
  useEffect(() => {
    onReady?.((w, mark, name) =>
      capture(gl, scene, camera as T.PerspectiveCamera, w, mark, name),
    );
    return () => onReady?.(null);
  }, [gl, scene, camera, onReady]);
  useFrame((_, dt) => {
    if (!paused) clock.current += Math.min(dt, 0.06);
    if (settings.quality !== "Auto" || mini || dt > 0.25) return;
    const f = frames.current;
    f.time += dt;
    f.n++;
    if (f.time > 4) {
      const fps = f.n / f.time;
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
      {settings.background ? (
        <Background level={level} />
      ) : (
        <color attach="background" args={["#050716"]} />
      )}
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
          mini,
        }}
      />
      <group
        scale={1.69}
        onClick={(e) => {
          e.stopPropagation();
          select?.(null);
        }}
      >
        <Star paused={paused} phase={system.starSeed % 140} />
      </group>
      {system.org && (
        <group position={[-1.85, 0.87, 0.14]} scale={0.63}>
          <Star paused={paused} phase={23} />
        </group>
      )}
      {settings.paths && <Paths planets={planets} />}
      {settings.labels && !selected && !mini && (
        <ProjectLabels root={labels} time={clock} planets={planets} />
      )}
      {planets.map((p) => (
        <Body
          key={p.id}
          shared={shared}
          p={p}
          time={clock}
          level={level}
          paused={paused}
          select={select}
          focus={selected === p}
        />
      ))}
    </>
  );
}
export default function SystemCanvas(props: SceneProps) {
  const active = useActive();
  const labels = useRef<HTMLDivElement>(null);
  return (
    <>
      <Canvas
        camera={{ fov: 43, near: 0.04, far: 350, position: [0, 24, 38] }}
        gl={{ antialias: true }}
        dpr={1}
        frameloop={active ? "always" : "never"}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener("webglcontextlost", props.fail, {
            once: true,
          });
        }}
      >
        <Scene {...props} labels={labels} />
      </Canvas>
      {props.settings.labels && !props.selected && !props.mini && (
        <div ref={labels} className="label-layer" aria-hidden="true">
          {props.planets.map((p) => (
            <span hidden className="planet-label" key={p.id}>
              {p.name}
            </span>
          ))}
        </div>
      )}
    </>
  );
}
