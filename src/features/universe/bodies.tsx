import { useFrame, useLoader } from "@react-three/fiber";
import { useMemo, useRef, type RefObject } from "react";
import * as T from "three";
import { vertex, surface, bands, fire, halo } from "./shaders";
type Point = [number, number, number];
const color = (hex: string) => new T.Color(hex).convertLinearToSRGB();
const source: Point = [-0.83, 0.55, 0.2];
export function Sphere({
  colors,
  geometry,
  ringGeometry,
  kind,
  phase = 0,
  spin = 0.035,
  axis = 0,
  activity = 0,
  hero = 0,
  quality = 1,
  paused = false,
  sun = source,
  rings = false,
}: {
  colors: [string, string];
  geometry?: T.SphereGeometry;
  ringGeometry?: T.RingGeometry;
  kind: number;
  phase?: number;
  spin?: number;
  axis?: number;
  activity?: number;
  hero?: number;
  quality?: number;
  paused?: boolean;
  sun?: Point | RefObject<Point>;
  rings?: boolean;
}) {
  const fields = useLoader(T.TextureLoader, "/fields.webp");
  const mesh = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null);
  const uniforms = useMemo(
    () => ({
      fields: { value: fields },
      phase: { value: phase },
      kind: { value: kind },
      activity: { value: activity },
      hero: { value: hero },
      base: { value: color(colors[0]) },
      lightColor: { value: color(colors[1]) },
      sun: { value: new T.Vector3() },
      detail: { value: quality },
    }),
    [colors, kind, activity, phase, fields, hero, quality],
  );
  const seg = hero === 2 ? 128 : [24, 40, 64][quality];
  useFrame((_, dt) => {
    if (!mesh.current) return;
    if (!paused) mesh.current.rotation.y += Math.min(dt, 0.05) * spin;
    mesh.current.material.uniforms.sun.value.set(
      ...(Array.isArray(sun) ? sun : sun.current),
    );
  });
  return (
    <group rotation-z={axis}>
      <mesh ref={mesh} geometry={geometry}>
        {!geometry && <sphereGeometry args={[1, seg, seg / 2]} />}
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={surface}
        />
      </mesh>
      {rings && (
        <mesh
          geometry={ringGeometry}
          rotation-x={-Math.PI * 0.5 + (hero ? 0.196 : 0.24)}
        >
          {!ringGeometry && (
            <ringGeometry args={[1.16, hero ? 2.12 : 1.84, hero ? 256 : 96]} />
          )}
          <shaderMaterial
            side={T.DoubleSide}
            transparent
            depthWrite={false}
            uniforms={{
              hero: { value: hero },
              tint: { value: color(colors[0]) },
            }}
            vertexShader={vertex}
            fragmentShader={bands}
          />
        </mesh>
      )}
    </group>
  );
}
export function Glow({
  plane,
  tint = "#ff8834",
  scale = 11,
  strength = 1,
  paused = false,
}: {
  tint?: string;
  plane?: T.PlaneGeometry;
  scale?: number;
  strength?: number;
  paused?: boolean;
}) {
  const glow = useRef<T.Mesh<T.PlaneGeometry, T.ShaderMaterial>>(null);
  const uniforms = useMemo(
    () => ({
      tint: { value: color(tint) },
      time: { value: 0 },
      strength: { value: strength },
    }),
    [strength, tint],
  );
  useFrame(({ camera }, dt) => {
    if (!glow.current) return;
    glow.current.quaternion.copy(camera.quaternion);
    if (!paused)
      glow.current.material.uniforms.time.value += Math.min(0.07, dt);
  });
  return (
    <mesh
      geometry={plane}
      name="corona"
      ref={glow}
      scale={scale}
      raycast={() => null}
    >
      {!plane && <planeGeometry />}
      <shaderMaterial
        uniforms={uniforms}
        depthWrite={false}
        transparent
        blending={T.AdditiveBlending}
        vertexShader={vertex}
        fragmentShader={halo}
      />
    </mesh>
  );
}
export function Star({
  paused,
  phase = 0,
  hero = false,
  cool = false,
}: {
  paused: boolean;
  phase?: number;
  hero?: boolean;
  cool?: boolean;
}) {
  const fields = useLoader(T.TextureLoader, "/fields.webp");
  const sphere = useRef<T.Mesh<T.SphereGeometry, T.ShaderMaterial>>(null);
  const uniforms = useMemo(
    () => ({
      fields: { value: fields },
      time: { value: phase },
      cool: { value: cool },
    }),
    [fields, phase, cool],
  );
  useFrame((_, dt) => {
    if (!paused && sphere.current)
      sphere.current.material.uniforms.time.value += Math.min(0.05, dt);
  });
  return (
    <>
      <mesh ref={sphere}>
        <sphereGeometry args={[1, 48, 32]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertex}
          fragmentShader={fire}
        />
      </mesh>
      <Glow
        paused={paused}
        tint={cool ? "#4a9bff" : undefined}
        scale={hero ? 18 : 12}
        strength={1.45}
      />
      <Glow
        paused={paused}
        tint={cool ? "#97edff" : "#ffd693"}
        strength={1.55}
        scale={5}
      />
    </>
  );
}
export function Fields() {
  const fields = useLoader(T.TextureLoader, "/fields.webp");
  return (
    <primitive
      object={fields}
      wrapS={T.RepeatWrapping}
      wrapT={T.RepeatWrapping}
      onUpdate={(t: T.Texture) => {
        t.needsUpdate = true;
      }}
      attach="userData-fields"
    />
  );
}
