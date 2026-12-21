"use client";

import { Canvas, type ThreeEvent } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { DiningTable } from "@/services/api";

const FREE = new THREE.Color("#34d399");
const FREE_HOVER = new THREE.Color("#6ee7b7");
const OCCUPIED = new THREE.Color("#f43f5e");
const OCCUPIED_HOVER = new THREE.Color("#fb7185");

const CHAIR_W = 0.42;
const SHADOW_LIMIT = 20;

type Layout = {
  table: DiningTable;
  x: number;
  z: number;
  topR: number;
};

type ChairPose = { x: number; z: number; rotY: number };

function useLayout(tables: DiningTable[]) {
  return useMemo(() => {
    const cols = Math.max(1, Math.ceil(Math.sqrt(tables.length * 1.4)));
    const rows = Math.ceil(tables.length / cols);
    // Table radius grows with seat count so chairs never overlap.
    const radiusFor = (seats: number) =>
      Math.max(0.55 + Math.min(seats, 10) * 0.05, (seats * (CHAIR_W + 0.12)) / (2 * Math.PI) - 0.2);
    const maxR = Math.max(0.8, ...tables.map((t) => radiusFor(t.seats)));
    const spacing = (maxR + 0.4) * 2 + 0.9;
    const width = (cols - 1) * spacing;
    const depth = (rows - 1) * spacing;
    const extent = Math.max(width, depth) + spacing * 2;

    const layouts: Layout[] = tables.map((table, i) => ({
      table,
      x: (i % cols) * spacing - width / 2,
      z: Math.floor(i / cols) * spacing - depth / 2,
      topR: radiusFor(table.seats),
    }));
    const chairs: ChairPose[] = [];
    for (const l of layouts) {
      const ring = l.topR + 0.38;
      for (let i = 0; i < l.table.seats; i++) {
        const a = (i / l.table.seats) * Math.PI * 2;
        chairs.push({
          x: l.x + Math.cos(a) * ring,
          z: l.z + Math.sin(a) * ring,
          rotY: -a - Math.PI / 2,
        });
      }
    }
    return { layouts, chairs, extent };
  }, [tables]);
}

function Scene({
  tables,
  onToggle,
}: {
  tables: DiningTable[];
  onToggle: (t: DiningTable) => void;
}) {
  const { layouts, chairs, extent } = useLayout(tables);
  const [hover, setHover] = useState<number | null>(null);
  const topsRef = useRef<THREE.InstancedMesh>(null);
  const stemsRef = useRef<THREE.InstancedMesh>(null);
  const seatsRef = useRef<THREE.InstancedMesh>(null);
  const backsRef = useRef<THREE.InstancedMesh>(null);
  const legsRef = useRef<THREE.InstancedMesh>(null);
  const shadows = tables.length <= SHADOW_LIMIT;

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const tops = topsRef.current;
    const stems = stemsRef.current;
    if (!tops || !stems) return;
    layouts.forEach((l, i) => {
      m.compose(
        new THREE.Vector3(l.x, 0.78, l.z),
        new THREE.Quaternion(),
        new THREE.Vector3(l.topR, 1, l.topR)
      );
      tops.setMatrixAt(i, m);
      m.compose(
        new THREE.Vector3(l.x, 0.38, l.z),
        new THREE.Quaternion(),
        new THREE.Vector3(1, 1, 1)
      );
      stems.setMatrixAt(i, m);
    });
    tops.instanceMatrix.needsUpdate = true;
    stems.instanceMatrix.needsUpdate = true;
  }, [layouts]);

  useLayoutEffect(() => {
    const tops = topsRef.current;
    if (!tops) return;
    layouts.forEach((l, i) => {
      const occ = l.table.status === "occupied";
      const h = hover === i;
      tops.setColorAt(i, occ ? (h ? OCCUPIED_HOVER : OCCUPIED) : h ? FREE_HOVER : FREE);
    });
    if (tops.instanceColor) tops.instanceColor.needsUpdate = true;
  }, [layouts, hover]);

  useLayoutEffect(() => {
    const seats = seatsRef.current;
    const backs = backsRef.current;
    const legs = legsRef.current;
    if (!seats || !backs || !legs) return;
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const one = new THREE.Vector3(1, 1, 1);
    const e = new THREE.Euler();
    chairs.forEach((c, i) => {
      q.setFromEuler(e.set(0, c.rotY, 0));
      const place = (mesh: THREE.InstancedMesh, ox: number, oy: number, oz: number) => {
        // Offsets are in the chair's local space.
        const off = new THREE.Vector3(ox, oy, oz).applyQuaternion(q);
        m.compose(new THREE.Vector3(c.x + off.x, off.y, c.z + off.z), q, one);
        mesh.setMatrixAt(i, m);
      };
      place(seats, 0, 0.32, 0);
      place(backs, 0, 0.62, 0.19);
      place(legs, 0, 0.15, 0);
    });
    [seats, backs, legs].forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true));
  }, [chairs]);

  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) =>
    e.instanceId ?? null;

  return (
    <>
      <color attach="background" args={["#09090b"]} />
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[6, 12, 6]}
        intensity={1.3}
        castShadow={shadows}
        shadow-mapSize={[1024, 1024]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow={shadows}>
        <planeGeometry args={[extent * 1.6, extent * 1.6]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      <gridHelper
        args={[extent * 1.6, Math.round(extent * 1.6), "#27272a", "#1f1f23"]}
        position={[0, 0.002, 0]}
      />

      <instancedMesh
        key={`tops-${layouts.length}`}
        ref={topsRef}
        args={[undefined, undefined, layouts.length]}
        castShadow={shadows}
        onClick={(e) => {
          e.stopPropagation();
          const i = pick(e);
          if (i !== null) onToggle(layouts[i].table);
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
          const i = pick(e);
          if (i !== hover) setHover(i);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(null);
          document.body.style.cursor = "";
        }}
      >
        <cylinderGeometry args={[1, 1, 0.06, 48]} />
        <meshStandardMaterial />
      </instancedMesh>
      <instancedMesh
        key={`stems-${layouts.length}`}
        ref={stemsRef}
        args={[undefined, undefined, layouts.length]}
        castShadow={shadows}
      >
        <cylinderGeometry args={[0.08, 0.11, 0.76, 16]} />
        <meshStandardMaterial color="#8b6b4a" />
      </instancedMesh>

      <instancedMesh
        key={`seats-${chairs.length}`}
        ref={seatsRef}
        args={[undefined, undefined, chairs.length]}
        castShadow={shadows}
      >
        <boxGeometry args={[CHAIR_W, 0.06, CHAIR_W]} />
        <meshStandardMaterial color="#52525b" />
      </instancedMesh>
      <instancedMesh
        key={`backs-${chairs.length}`}
        ref={backsRef}
        args={[undefined, undefined, chairs.length]}
        castShadow={shadows}
      >
        <boxGeometry args={[CHAIR_W, 0.5, 0.05]} />
        <meshStandardMaterial color="#52525b" />
      </instancedMesh>
      <instancedMesh
        key={`legs-${chairs.length}`}
        ref={legsRef}
        args={[undefined, undefined, chairs.length]}
      >
        <boxGeometry args={[0.3, 0.3, 0.3]} />
        <meshStandardMaterial color="#3f3f46" />
      </instancedMesh>

      {layouts.map((l) => (
        <Html
          key={l.table.id}
          position={[l.x, 1.15, l.z]}
          center
          distanceFactor={Math.max(9, extent * 0.5)}
          style={{ pointerEvents: "none" }}
        >
          <div className="select-none rounded-md bg-zinc-950/85 px-2 py-0.5 text-xs font-semibold text-white ring-1 ring-zinc-700">
            T{l.table.number} · {l.table.seats}
          </div>
        </Html>
      ))}

      <OrbitControls
        makeDefault
        enablePan={false}
        minDistance={extent * 0.6}
        maxDistance={extent * 2}
        maxPolarAngle={Math.PI / 2.2}
      />
    </>
  );
}

export default function FloorPlan3D({
  tables,
  onToggle,
}: {
  tables: DiningTable[];
  onToggle: (t: DiningTable) => void;
}) {
  const extentGuess = Math.max(8, Math.sqrt(tables.length) * 4.5);
  return (
    <Canvas
      shadows
      frameloop="demand"
      camera={{ position: [0, extentGuess * 0.95, extentGuess * 0.95], fov: 38 }}
      dpr={[1, 1.75]}
    >
      <Scene tables={tables} onToggle={onToggle} />
    </Canvas>
  );
}
