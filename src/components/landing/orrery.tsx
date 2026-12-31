"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef, useEffect } from "react";
import * as T from "three";
import { Fields, Glow, Sphere, Star } from "@/features/universe/bodies";
import { random } from "@/features/universe/engine";
import { useActive } from "@/features/universe/guard";

type Props = { paused: boolean; variant: number; fail: () => void };
function Arc({
  radius,
  tilt,
  y,
  opacity = 0.35,
}: {
  radius: number;
  tilt: number;
  y: number;
  opacity?: number;
}) {
  const obj = useMemo(() => {
    const points = new T.EllipseCurve(
      0,
      0,
      radius,
      radius * y,
      0,
      2 * Math.PI,
      false,
      tilt,
    ).getPoints(360);
    return new T.Line(
      new T.BufferGeometry().setFromPoints(points),
      new T.LineBasicMaterial({ color: "#adbbf7", transparent: true, opacity }),
    );
  }, [radius, tilt, y, opacity]);
  useEffect(
    () => () => {
      obj.geometry.dispose();
      obj.material.dispose();
    },
    [obj],
  );
  return <primitive object={obj} position-z={-2} />;
}
const swatches: [string, string][] = [
  ["#2663dd", "#91d2ff"],
  ["#dd673b", "#ffeac7"],
  ["#7851ca", "#ffd5f8"],
];
function Composition({ paused, variant }: Omit<Props, "fail">) {
  const { width, height } = useThree((s) => s.size);
  const mobile = width < 760;
  const radius = mobile
    ? Math.min(width * 0.237, height * 0.139)
    : Math.min(width * 0.142, height * 0.235);
  const group = useRef<T.Group>(null),
    satellites = useRef<T.Group>(null);
  const time = useRef(0);
  const dust = useMemo(() => {
    const rng = random(240);
    return Float32Array.from({ length: 2200 * 3 }, (_, i) => {
      if (i % 3 === 2) return -3 + rng() * 5;
      return (rng() - 0.5) * 9;
    });
  }, []);
  useFrame(({ pointer }, delta) => {
    if (!group.current || !satellites.current || paused) return;
    time.current += Math.min(delta, 0.05);
    const t = time.current;
    satellites.current.position.y = 0.03 * Math.sin(t * 0.35);
    satellites.current.position.x = 0.025 * Math.sin(t * 0.23);
    group.current.rotation.y = T.MathUtils.damp(
      group.current.rotation.y,
      pointer.x * 0.055,
      2,
      delta,
    );
    group.current.rotation.x = T.MathUtils.damp(
      group.current.rotation.x,
      -pointer.y * 0.04,
      2,
      delta,
    );
  });
  return (
    <group
      position={[
        mobile ? 0 : width * 0.245,
        mobile ? height * 0.218 : height * 0.006,
        0,
      ]}
      scale={radius}
      ref={group}
    >
      <Fields />
      <Arc radius={2.65} tilt={0.39} y={0.51} opacity={0.29} />
      <Arc radius={3.47} tilt={0.38} y={0.55} opacity={0.23} />
      <Arc radius={2.31} tilt={0.39} y={0.29} opacity={0.24} />
      <points>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dust, 3]} />
        </bufferGeometry>
        <pointsMaterial
          size={1.05}
          sizeAttenuation={false}
          color="#bfdfff"
          opacity={0.58}
          transparent
          depthWrite={false}
        />
      </points>
      <group position={[-1.17, 0.57, -0.6]} scale={0.179}>
        <Star paused={paused} hero />
      </group>
      <group rotation-z={0.015}>
        <Sphere
          hero={2}
          colors={swatches[variant]}
          kind={1}
          rings
          axis={0.37}
          activity={0.02}
          phase={variant * 0.27}
          paused={paused}
          spin={0.019}
        />
        <Glow
          scale={3.7}
          strength={0.84}
          tint={swatches[variant][0]}
          paused={paused}
        />
      </group>
      <group ref={satellites}>
        <group position={[0.81, 1.35, -0.6]} scale={0.223}>
          <Sphere
            hero={1}
            kind={3}
            axis={-0.31}
            colors={swatches[(variant + 1) % 3]}
            sun={[-1, -0.25, 0.15]}
            paused={paused}
          />
        </group>
        <group position={[0.97, mobile ? -0.98 : -1.25, 0.86]} scale={0.309}>
          <Sphere
            hero={1}
            kind={3}
            axis={0.36}
            colors={swatches[(variant + 2) % 3]}
            paused={paused}
          />
          <Glow
            scale={4}
            strength={0.6}
            tint={swatches[(variant + 2) % 3][0]}
            paused={paused}
          />
        </group>
        <group position={[-1.33, -1.22, 1.2]} scale={0.143}>
          <Sphere
            hero={1}
            kind={0}
            colors={["#778298", "#efe4d8"]}
            sun={[0.18, 1, 0.15]}
            paused={paused}
          />
        </group>
        <group position={[-0.49, 1.28, -1]} scale={0.059}>
          <Sphere
            hero={1}
            kind={6}
            colors={["#91b6ea", "#fff"]}
            sun={[-1, -0.46, 0.4]}
            paused={paused}
          />
        </group>
        <group position={[1.49, -0.23, 2]} scale={0.075}>
          <Sphere
            hero={1}
            kind={0}
            colors={["#dc9e7d", "#ffe6c5"]}
            paused={paused}
          />
        </group>
      </group>
    </group>
  );
}
export default function Orrery({ paused, variant, fail }: Props) {
  const active = useActive();
  return (
    <Canvas
      orthographic
      camera={{ position: [0, 0, 1800], near: 0.1, far: 4500, zoom: 1 }}
      dpr={[1, 1.65]}
      frameloop={!active ? "never" : paused ? "demand" : "always"}
      gl={{ alpha: true, antialias: true }}
      onCreated={({ gl }) =>
        gl.domElement.addEventListener("webglcontextlost", fail, { once: true })
      }
    >
      <Composition paused={paused} variant={variant} />
    </Canvas>
  );
}
