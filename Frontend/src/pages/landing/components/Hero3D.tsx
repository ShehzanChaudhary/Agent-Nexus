import { Suspense, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Html, Line } from "@react-three/drei";
import * as THREE from "three";

interface Node {
  label: string;
  color: string;
  position: [number, number, number];
}

const NODES: Node[] = [
  { label: "MCP", color: "#38bdf8", position: [-0.78, 1.65, 0.3] },
  { label: "Tools", color: "#facc15", position: [1.25, 1.3, -0.45] },
  { label: "Chat", color: "#38bdf8", position: [-1.9, -0.08, 0.65] },
  { label: "Skills", color: "#fb7185", position: [1.95, -0.22, 0.15] },
  { label: "Agents", color: "#34d399", position: [0.08, -1.7, -0.22] },
  { label: "", color: "#fb7185", position: [-1.45, -1.25, -0.6] },
  { label: "", color: "#34d399", position: [0.95, -1.4, 0.65] },
  { label: "", color: "#facc15", position: [0.45, 1.4, 0.95] },
];

function CoreCluster() {
  const group = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.15;
  });
  return (
    <group ref={group}>
        <mesh>
    <sphereGeometry args={[0.62, 48, 48]} />
    <meshStandardMaterial color="#5b6cff" roughness={0.25} metalness={0.1} />
  </mesh>
- <mesh position={[0.38, 0.4, 0.1]}>
-   <sphereGeometry args={[0.26, 32, 32]} />
-   <meshStandardMaterial color="#ff9f43" roughness={0.35} metalness={0.05} />
- </mesh>
</group>
  );
}

function OrbitNode({ node, index }: { node: Node; index: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const base = useMemo(() => new THREE.Vector3(...node.position), [node.position]);
  const radius = base.length();
  const speed = 0.08 + (index % 3) * 0.015;
  const phase = useMemo(() => Math.atan2(base.z, base.x), [base]);

  useFrame((state) => {
    if (!mesh.current) return;
    const t = state.clock.elapsedTime * speed + phase;
    mesh.current.position.set(Math.cos(t) * radius, base.y + Math.sin(t * 0.6) * 0.15, Math.sin(t) * radius);
  });

  return (
    <mesh ref={mesh} position={node.position}>
      <sphereGeometry args={[node.label ? 0.17 : 0.11, 24, 24]} />
      <meshStandardMaterial color={node.color} roughness={0.3} metalness={0.1} />
      {node.label && (
        <Html distanceFactor={9} center className="pointer-events-none select-none" style={{ transform: "translateY(26px)" }}>
          <span className="rounded-full border border-zinc-200 bg-white/90 px-2.5 py-1 text-xs font-medium text-zinc-700 shadow-sm backdrop-blur-sm">
            {node.label}
          </span>
        </Html>
      )}
    </mesh>
  );
}

function ConnectingLines() {
  return (
    <>
      {NODES.map((n, i) => (
        <Line
          key={i}
          points={[
            [0, 0, 0],
            n.position,
          ]}
          color={n.color}
          transparent
          opacity={0.28}
          lineWidth={1}
        />
      ))}
    </>
  );
}

function Scene() {
  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 5, 3]} intensity={1.1} />
      <CoreCluster />
      <ConnectingLines />
      {NODES.map((n, i) => (
        <OrbitNode key={i} node={n} index={i} />
      ))}
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate
        autoRotateSpeed={0.6}
        rotateSpeed={0.5}
        minPolarAngle={Math.PI / 3}
        maxPolarAngle={(Math.PI * 2) / 3}
      />
    </>
  );
}

export function Hero3D() {
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[520px] cursor-grab overflow-visible active:cursor-grabbing">
      {/* dot grid backdrop */}
      <div
        aria-hidden
        className="absolute inset-0 -z-20 rounded-full"
        style={{
          backgroundImage: "radial-gradient(rgba(99,102,241,0.14) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "radial-gradient(circle, black 55%, transparent 75%)",
        }}
      />
      {/* soft glow behind the core sphere, kept outside WebGL so it never tints other spheres */}
      <div
        aria-hidden
        className="absolute left-1/2 top-1/2 -z-10 h-[46%] w-[46%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-200/50 blur-3xl"
      />
      <Canvas
        camera={{ position: [0, 0.6, 7.4], fov: 40 }}
        dpr={[1, 1.5]} style={{ overflow: "visible" }}
      >
        <Suspense fallback={null}>
          <Scene />
        </Suspense>
      </Canvas>
    </div>
  );
}
