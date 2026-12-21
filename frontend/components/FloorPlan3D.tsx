"use client";

import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import { useMemo, useState } from "react";
import type { DiningTable } from "@/services/api";

const FREE = "#34d399";
const OCCUPIED = "#f43f5e";
const WOOD = "#8b6b4a";
const CHAIR = "#52525b";

function Chair({ angle, radius }: { angle: number; radius: number }) {
  // Chair sits on the ring around the table, backrest facing outward.
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;
  return (
    <group position={[x, 0, z]} rotation={[0, -angle - Math.PI / 2, 0]}>
      <mesh position={[0, 0.32, 0]} castShadow>
        <boxGeometry args={[0.42, 0.06, 0.42]} />
        <meshStandardMaterial color={CHAIR} />
      </mesh>
      <mesh position={[0, 0.62, 0.19]} castShadow>
        <boxGeometry args={[0.42, 0.5, 0.05]} />
        <meshStandardMaterial color={CHAIR} />
      </mesh>
      {[
        [-0.17, -0.17],
        [0.17, -0.17],
        [-0.17, 0.17],
        [0.17, 0.17],
      ].map(([lx, lz], i) => (
        <mesh key={i} position={[lx, 0.15, lz]}>
          <boxGeometry args={[0.05, 0.3, 0.05]} />
          <meshStandardMaterial color="#3f3f46" />
        </mesh>
      ))}
    </group>
  );
}

function Table({
  table,
  position,
  onToggle,
}: {
  table: DiningTable;
  position: [number, number, number];
  onToggle: () => void;
}) {
  const [hover, setHover] = useState(false);
  const occupied = table.status === "occupied";
  const topRadius = 0.55 + Math.min(table.seats, 10) * 0.05;
  const chairRadius = topRadius + 0.38;
  const chairs = useMemo(
    () =>
      Array.from({ length: table.seats }, (_, i) => (i / table.seats) * Math.PI * 2),
    [table.seats]
  );
  return (
    <group
      position={position}
      scale={hover ? 1.04 : 1}
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      <mesh position={[0, 0.38, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.1, 0.76, 16]} />
        <meshStandardMaterial color={WOOD} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[topRadius, topRadius, 0.06, 40]} />
        <meshStandardMaterial color={occupied ? OCCUPIED : FREE} />
      </mesh>
      {chairs.map((a, i) => (
        <Chair key={i} angle={a} radius={chairRadius} />
      ))}
      <Html position={[0, 1.15, 0]} center distanceFactor={9} style={{ pointerEvents: "none" }}>
        <div className="select-none rounded-md bg-zinc-950/85 px-2 py-0.5 text-xs font-semibold text-white ring-1 ring-zinc-700">
          T{table.number} · {table.seats}
        </div>
      </Html>
    </group>
  );
}

export default function FloorPlan3D({
  tables,
  onToggle,
}: {
  tables: DiningTable[];
  onToggle: (t: DiningTable) => void;
}) {
  const cols = Math.max(1, Math.ceil(Math.sqrt(tables.length * 1.4)));
  const rows = Math.ceil(tables.length / cols);
  const maxSeats = Math.max(4, ...tables.map((t) => t.seats));
  const spacing = 1.55 + Math.min(maxSeats, 10) * 0.11 + 0.9;
  const width = (cols - 1) * spacing;
  const depth = (rows - 1) * spacing;
  const extent = Math.max(width, depth) + spacing * 2;

  return (
    <Canvas
      shadows
      camera={{ position: [0, extent * 0.9, extent * 0.9], fov: 38 }}
      dpr={[1, 2]}
    >
      <color attach="background" args={["#09090b"]} />
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[6, 12, 6]}
        intensity={1.3}
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[extent * 1.6, extent * 1.6]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      <gridHelper args={[extent * 1.6, Math.round(extent * 1.6), "#27272a", "#1f1f23"]} position={[0, 0.002, 0]} />
      {tables.map((t, i) => {
        const c = i % cols;
        const r = Math.floor(i / cols);
        return (
          <Table
            key={t.id}
            table={t}
            position={[c * spacing - width / 2, 0, r * spacing - depth / 2]}
            onToggle={() => onToggle(t)}
          />
        );
      })}
      <OrbitControls
        enablePan={false}
        minDistance={extent * 0.6}
        maxDistance={extent * 2}
        maxPolarAngle={Math.PI / 2.2}
        target={[0, 0, 0]}
      />
    </Canvas>
  );
}
