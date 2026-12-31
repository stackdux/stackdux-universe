import { useFrame } from "@react-three/fiber";
import { useMemo, useRef, useLayoutEffect, type RefObject } from "react";
import * as T from "three";
import { random, type Planet } from "./engine";
import { monthOf } from "./history";

// The surface and the cloud share one orbit. Rewinding re-arms the reveal.
export function Formation({
  planet,
  progress,
  level,
}: {
  planet: Planet;
  progress: RefObject<number>;
  level: number;
}) {
  const cloud = useRef<T.Points>(null),
    core = useRef<T.Mesh>(null);
  const points = useMemo(() => {
    const rng = random(planet.seed);
    const vertices = [];
    for (let i = 0; i < [32, 96, 160][level]; i++) {
      const a = rng() * Math.PI * 2,
        r = 0.25 + rng();
      vertices.push(r * Math.cos(a), (rng() - 0.5) * 0.7, r * Math.sin(a));
    }
    return new Float32Array(vertices);
  }, [planet, level]);
  useFrame(() => {
    if (!cloud.current || !core.current) return;
    const t = progress.current;
    core.current.visible = cloud.current.visible = t < 1;
    if (t >= 1) return;
    core.current.scale.setScalar(
      (0.06 + Math.sin(Math.PI * t) * 0.64) * planet.radius,
    );
    cloud.current.rotation.y = t * 3;
    cloud.current.scale.setScalar((0.65 + 2.1 * (1 - t)) * planet.radius);
    (cloud.current.material as T.PointsMaterial).opacity = Math.min(
      0.96,
      (1 - t) * 1.6,
    );
  });
  return (
    <>
      <points ref={cloud} raycast={() => null}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[points, 3]} />
        </bufferGeometry>
        <pointsMaterial
          transparent
          depthWrite={false}
          blending={T.AdditiveBlending}
          color="#ffcc8c"
          size={0.12}
        />
      </points>
      <mesh ref={core} raycast={() => null}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#fff3cd" />
      </mesh>
    </>
  );
}

// Keep all other sectors selectable in one draw call.
export function Cluster({
  planets,
  cursor,
  select,
  highlight,
  studioOnly,
}: {
  planets: Planet[];
  cursor?: number;
  select?: (id: number) => void;
  highlight?: Set<string>;
  studioOnly: boolean;
}) {
  const mesh = useRef<T.InstancedMesh>(null);
  const items = useMemo(
    () =>
      planets.map((p) => {
        const rng = random(p.seed);
        const a = rng() * Math.PI * 2,
          r = 16.2 + rng() * 4;
        return {
          p,
          month: monthOf(p.created),
          position: new T.Vector3(
            Math.cos(a) * r,
            rng() * 2 - 1,
            Math.sin(a) * r,
          ),
        };
      }),
    [planets],
  );
  useLayoutEffect(() => {
    const object = new T.Object3D(),
      batch = mesh.current!;
    items.forEach(({ p, month, position }, i) => {
      const lit = highlight && p.language && highlight.has(p.language);
      object.position.copy(position);
      object.scale.setScalar(
        cursor !== undefined && month > cursor ? 0 : lit ? 0.35 : 0.17,
      );
      object.updateMatrix();
      batch.setMatrixAt(i, object.matrix);
      batch.setColorAt(i, new T.Color(lit ? "#ebfbff" : p.palette[0]));
    });
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
    batch.computeBoundingSphere();
  }, [items, cursor, highlight]);
  return (
    <instancedMesh
      ref={mesh}
      name="cluster"
      userData={{ studioOnly }}
      args={[undefined, undefined, items.length]}
      onClick={(e) => {
        if (select && e.delta < 6 && e.instanceId !== undefined) {
          e.stopPropagation();
          select(items[e.instanceId].p.id);
        }
      }}
    >
      <icosahedronGeometry args={[1, 0]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}
