"use client";

import { ContactShadows, Float, Sparkles } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { Color, MathUtils } from "three";
import type { Group, Mesh, PointLight } from "three";
import { useRef, useState } from "react";

const coolRim = new Color("#d5e0bb");
const warmRim = new Color("#e1835c");

type BookSceneProps = {
  scrollProgress: MotionValue<number>;
  lowPower: boolean;
};

export default function BookScene({ scrollProgress, lowPower }: BookSceneProps) {
  return (
    <Canvas
      aria-label="Interactive 3D stack of books"
      camera={{ position: [0, 0, 7.3], fov: 34 }}
      dpr={lowPower ? 1 : [1, 1.5]}
      gl={{ alpha: true, antialias: !lowPower, powerPreference: "low-power" }}
      onCreated={({ gl }) => gl.setClearColor("#153c30", 0)}
    >
      <ambientLight intensity={1.2} />
      <directionalLight castShadow intensity={3.5} position={[3, 5, 5]} />
      <pointLight color="#d5e0bb" intensity={30} position={[-3, 2, 2]} />
      <pointLight color="#e1835c" intensity={18} position={[4, -1, -2]} />
      <BookComposition lowPower={lowPower} scrollProgress={scrollProgress} />
      {!lowPower && (
        <Sparkles
          count={38}
          color="#dce8c3"
          opacity={0.75}
          scale={[5.8, 4.5, 2.5]}
          size={2.2}
          speed={0.24}
        />
      )}
      <ContactShadows
        blur={2.8}
        color="#071e16"
        far={5}
        opacity={0.55}
        position={[0, -2.05, 0]}
        scale={8}
      />
    </Canvas>
  );
}

function BookComposition({
  lowPower,
  scrollProgress,
}: {
  lowPower: boolean;
  scrollProgress: MotionValue<number>;
}) {
  const group = useRef<Group>(null);
  const rimLight = useRef<PointLight>(null);
  const [clicked, setClicked] = useState(false);
  const clickAge = useRef(2);

  useFrame((state, delta) => {
    if (!group.current) return;

    const scroll = scrollProgress.get();
    group.current.rotation.y = MathUtils.damp(
      group.current.rotation.y,
      state.pointer.x * 0.16 + scroll * 1.05,
      3.4,
      delta
    );
    group.current.rotation.x = MathUtils.damp(
      group.current.rotation.x,
      -state.pointer.y * 0.1 + Math.sin(scroll * Math.PI) * 0.1,
      3.4,
      delta
    );
    group.current.position.x = MathUtils.damp(group.current.position.x, -state.pointer.x * 0.16, 3, delta);

    if (clicked && clickAge.current < 1.4) {
      clickAge.current += delta;
    } else if (clicked) {
      setClicked(false);
    }

    const bounce = clicked ? Math.sin(clickAge.current * Math.PI * 2.2) * 0.09 : 0;
    group.current.position.y = MathUtils.damp(
      group.current.position.y,
      state.pointer.y * 0.12 + bounce,
      3,
      delta
    );
    const targetZoom = clicked && clickAge.current < 0.42 ? 6.1 : 7.3;
    state.camera.position.z = MathUtils.damp(state.camera.position.z, targetZoom, 4, delta);
    state.camera.lookAt(0, 0, 0);
    rimLight.current?.color.copy(coolRim).lerp(warmRim, Math.min(scroll * 1.8, 1));
  });

  function bounceScene() {
    clickAge.current = 0;
    setClicked(true);
  }

  return (
    <group
      ref={group}
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onClick={bounceScene}
    >
      <pointLight
        ref={rimLight}
        color="#d5e0bb"
        intensity={22}
        position={[-3, 2, 2]}
      />
      <Float floatIntensity={0.34} rotationIntensity={0.12} speed={1.2}>
        <group position={[0, -0.15, 0]} rotation={[0.12, -0.28, -0.12]}>
          <Book
            color="#d7dfbd"
            height={0.36}
            position={[0, -0.62, 0]}
            roughness={0.4}
            width={2.65}
          />
          <Book
            color="#c87551"
            height={0.38}
            position={[-0.06, -0.22, 0.02]}
            roughness={0.38}
            width={2.42}
          />
          <Book
            color="#e3c88a"
            height={0.33}
            position={[0.02, 0.15, -0.02]}
            roughness={0.48}
            width={2.2}
          />
          <Book
            color="#5f806c"
            height={0.39}
            position={[-0.04, 0.51, 0.03]}
            roughness={0.28}
            width={2.45}
          />
          <mesh castShadow position={[0, 0.72, 0]}>
            <boxGeometry args={[1.92, 0.12, 1.28]} />
            <meshPhysicalMaterial
              clearcoat={0.85}
              color="#f4ead1"
              metalness={0.13}
              roughness={0.2}
            />
          </mesh>
          <mesh position={[0, 0.52, 0.68]}>
            <boxGeometry args={[0.025, 0.36, 0.012]} />
            <meshStandardMaterial color="#d6c9a8" />
          </mesh>
        </group>
        <mesh castShadow position={[1.33, 0.18, 0.12]} rotation={[0.12, 0.25, 0.24]}>
          <torusGeometry args={[0.72, lowPower ? 0.055 : 0.075, 12, lowPower ? 48 : 80]} />
          <meshPhysicalMaterial
            clearcoat={1}
            color="#d5dfbd"
            metalness={0.88}
            roughness={0.17}
          />
        </mesh>
        {!lowPower && (
          <>
            <mesh castShadow position={[-1.42, 0.85, 0.18]} rotation={[0.25, -0.1, 0.14]}>
              <icosahedronGeometry args={[0.23, 1]} />
              <meshPhysicalMaterial
                clearcoat={1}
                color="#e0a17e"
                metalness={0.7}
                roughness={0.19}
              />
            </mesh>
            <mesh position={[-1.65, -0.72, 0.4]}>
              <sphereGeometry args={[0.065, 16, 16]} />
              <meshStandardMaterial color="#e2d3a9" emissive="#665b3c" />
            </mesh>
          </>
        )}
      </Float>
    </group>
  );
}

function Book({
  color,
  height,
  position,
  roughness,
  width,
}: {
  color: string;
  height: number;
  position: [number, number, number];
  roughness: number;
  width: number;
}) {
  const cover = useRef<Mesh>(null);

  return (
    <group position={position}>
      <mesh castShadow receiveShadow ref={cover}>
        <boxGeometry args={[width, height, 1.42]} />
        <meshPhysicalMaterial
          clearcoat={0.72}
          clearcoatRoughness={0.26}
          color={color}
          metalness={0.22}
          roughness={roughness}
        />
      </mesh>
      <mesh castShadow position={[0, 0, 0.73]}>
        <boxGeometry args={[width - 0.18, height - 0.1, 0.025]} />
        <meshStandardMaterial color="#f4edda" roughness={0.92} />
      </mesh>
      <mesh position={[-width / 2 + 0.08, 0, 0.748]}>
        <boxGeometry args={[0.025, height - 0.09, 0.008]} />
        <meshStandardMaterial color="#b4a98f" />
      </mesh>
    </group>
  );
}
