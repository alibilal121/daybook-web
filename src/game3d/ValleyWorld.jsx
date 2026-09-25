import { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Billboard, Text, Sky, Clouds, Cloud, Float, Sparkles } from '@react-three/drei';
import * as THREE from 'three';

// ═══════════════════════════════════════════════════════════════════
//  TERRAIN HEIGHT — shared so player + buildings sit on the ground
// ═══════════════════════════════════════════════════════════════════
export function heightAt(x, z) {
  const d = Math.sqrt(x * x + z * z);
  const hills =
    Math.sin(x * 0.07) * 1.8 +
    Math.cos(z * 0.08) * 1.6 +
    Math.sin((x + z) * 0.05) * 1.2;
  // Slight valley in the middle
  const bowl = -Math.max(0, 6 - d * 0.4);
  return hills + bowl;
}

// ═══════════════════════════════════════════════════════════════════
//  GROUND — displaced plane with green gradient
// ═══════════════════════════════════════════════════════════════════
function Ground() {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(180, 180, 80, 80);
    const pos = g.attributes.position;
    const colors = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i); // before rotation, this is Z
      const h = heightAt(x, y);
      pos.setZ(i, h);
      // Color by height: low = light green, high = darker green with brown hints
      const t = Math.max(0, Math.min(1, (h + 4) / 10));
      const r = 0.36 + t * 0.05;
      const g2 = 0.65 - t * 0.20;
      const b = 0.28 - t * 0.08;
      colors.push(r, g2, b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  return (
    <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <meshStandardMaterial vertexColors flatShading roughness={0.95} />
    </mesh>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  WATER — small lake in the low corner
// ═══════════════════════════════════════════════════════════════════
function Lake() {
  const waterRef = useRef();
  useFrame((state) => {
    if (waterRef.current) {
      // Subtle wave
      waterRef.current.material.opacity = 0.75 + Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
    }
  });
  const y = heightAt(-42, 38) + 0.5;
  return (
    <mesh ref={waterRef} position={[-42, y, 38]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[14, 32]} />
      <meshStandardMaterial
        color="#4db8e8"
        transparent
        opacity={0.8}
        metalness={0.6}
        roughness={0.15}
      />
    </mesh>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  TREE — three archetypes
// ═══════════════════════════════════════════════════════════════════
function Tree({ position, type = 'oak', scale = 1 }) {
  if (type === 'pine') {
    return (
      <group position={position} scale={scale}>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.2, 0.8, 6]} />
          <meshStandardMaterial color="#5a3a1e" flatShading />
        </mesh>
        <mesh position={[0, 1.4, 0]} castShadow>
          <coneGeometry args={[0.9, 1.6, 6]} />
          <meshStandardMaterial color="#1f4a1a" flatShading />
        </mesh>
        <mesh position={[0, 2.3, 0]} castShadow>
          <coneGeometry args={[0.7, 1.3, 6]} />
          <meshStandardMaterial color="#2a5a20" flatShading />
        </mesh>
        <mesh position={[0, 3.1, 0]} castShadow>
          <coneGeometry args={[0.5, 1.0, 6]} />
          <meshStandardMaterial color="#357028" flatShading />
        </mesh>
      </group>
    );
  }
  if (type === 'palm') {
    const fronds = [...Array(6)].map((_, i) => (i / 6) * Math.PI * 2);
    return (
      <group position={position} scale={scale}>
        <mesh position={[0, 1.2, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.18, 2.4, 6]} />
          <meshStandardMaterial color="#7a5a3a" flatShading />
        </mesh>
        {fronds.map((a, i) => (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.5, 2.4, Math.sin(a) * 0.5]}
            rotation={[0, -a, Math.PI / 3]}
            castShadow
          >
            <coneGeometry args={[0.28, 1.4, 4]} />
            <meshStandardMaterial color="#3a7a28" flatShading />
          </mesh>
        ))}
      </group>
    );
  }
  // oak (default)
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.24, 1.0, 6]} />
        <meshStandardMaterial color="#5a3a1e" flatShading />
      </mesh>
      <mesh position={[0, 1.6, 0]} castShadow>
        <dodecahedronGeometry args={[1.0, 0]} />
        <meshStandardMaterial color="#3a7a28" flatShading />
      </mesh>
      <mesh position={[0.5, 2.1, 0.3]} castShadow>
        <dodecahedronGeometry args={[0.6, 0]} />
        <meshStandardMaterial color="#4a8a30" flatShading />
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  ROCK
// ═══════════════════════════════════════════════════════════════════
function Rock({ position, scale = 1 }) {
  return (
    <mesh position={position} scale={scale} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.5, 0]} />
      <meshStandardMaterial color="#7a7268" flatShading />
    </mesh>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  FLOWER — small color dot on a stem
// ═══════════════════════════════════════════════════════════════════
function Flower({ position, color }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.3, 4]} />
        <meshBasicMaterial color="#2d5016" />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <sphereGeometry args={[0.12, 6, 6]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.15} />
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  BUSH
// ═══════════════════════════════════════════════════════════════════
function Bush({ position, scale = 1 }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <dodecahedronGeometry args={[0.35, 0]} />
        <meshStandardMaterial color="#3a6a28" flatShading />
      </mesh>
      <mesh position={[0.25, 0.3, -0.15]} castShadow>
        <dodecahedronGeometry args={[0.25, 0]} />
        <meshStandardMaterial color="#4a7a30" flatShading />
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  SUBJECT BUILDING — 3 archetypes, colored per subject
// ═══════════════════════════════════════════════════════════════════
function SubjectBuilding({ location, index, total, isNear, onClick }) {
  const groupRef = useRef();
  const glowRef = useRef();

  const accent = location.accent_color || location.subject_color || '#F2988A';

  // Arrange in a ring at radius 40
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  const x = Math.cos(angle) * 40;
  const z = Math.sin(angle) * 40;
  const y = heightAt(x, z);

  // Choose archetype by subject code
  const code = location.subject_code || '';
  let archetype = 'hut';
  if (code === 'math') archetype = 'tower';
  else if (code === 'arabic' || code === 'islamic') archetype = 'temple';
  else if (code === 'science' || code === 'physics') archetype = 'observatory';
  else if (code === 'biology') archetype = 'greenhouse';
  else if (code === 'chemistry') archetype = 'lab';
  else if (code === 'english') archetype = 'schoolhouse';
  else if (code === 'social') archetype = 'library';

  useFrame((state) => {
    if (glowRef.current) {
      const target = isNear ? 0.6 : 0.15;
      glowRef.current.material.opacity +=
        (target - glowRef.current.material.opacity) * 0.1;
      glowRef.current.material.color.set(accent);
    }
    if (groupRef.current && isNear) {
      const t = state.clock.elapsedTime;
      groupRef.current.position.y = y + Math.sin(t * 3) * 0.05;
    } else if (groupRef.current) {
      groupRef.current.position.y = y;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[x, y, z]}
      rotation={[0, -angle + Math.PI / 2, 0]}
    >
      {/* Ground glow ring */}
      <mesh ref={glowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, 0]}>
        <ringGeometry args={[3.2, 4.4, 32]} />
        <meshBasicMaterial color={accent} transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>

      {/* Building archetype */}
      {archetype === 'tower' && <Tower accent={accent} />}
      {archetype === 'temple' && <Temple accent={accent} />}
      {archetype === 'observatory' && <Observatory accent={accent} />}
      {archetype === 'greenhouse' && <Greenhouse accent={accent} />}
      {archetype === 'lab' && <Lab accent={accent} />}
      {archetype === 'schoolhouse' && <Schoolhouse accent={accent} />}
      {archetype === 'library' && <LibraryHouse accent={accent} />}
      {archetype === 'hut' && <Hut accent={accent} />}

      {/* Name label */}
      <Billboard position={[0, 7, 0]}>
        <mesh position={[0, 0, -0.02]}>
          <planeGeometry args={[Math.max(4.5, (location.title_en?.length || 0) * 0.38 + 1.6), 1.4]} />
          <meshBasicMaterial color="#3a2810" transparent opacity={0.85} />
        </mesh>
        <Text
          position={[0, 0.3, 0]}
          fontSize={0.5}
          color="#fff5d8"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#000"
        >
          {location.title_en}
        </Text>
        <Text
          position={[0, -0.4, 0]}
          fontSize={0.32}
          color={accent}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.015}
          outlineColor="#000"
        >
          {location.title_ar}
        </Text>
      </Billboard>

      {/* Click target */}
      <mesh
        position={[0, 3, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = 'default'; }}
      >
        <sphereGeometry args={[4.5, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  );
}

// ── Building archetypes ──────────────────────────────────────────
function Tower({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2, 2.3, 0.4, 16]} />
        <meshStandardMaterial color="#8a7a6a" flatShading />
      </mesh>
      <mesh position={[0, 2.5, 0]} castShadow>
        <cylinderGeometry args={[1.4, 1.6, 4.2, 12]} />
        <meshStandardMaterial color="#e8dcc8" flatShading />
      </mesh>
      <mesh position={[0, 5.2, 0]} castShadow>
        <sphereGeometry args={[1.6, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[0, 6.9, 0]}>
        <coneGeometry args={[0.3, 0.8, 8]} />
        <meshStandardMaterial color="#d4a94f" flatShading />
      </mesh>
    </group>
  );
}

function Temple({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[5, 0.4, 5]} />
        <meshStandardMaterial color="#d4b896" flatShading />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[4, 2.2, 4]} />
        <meshStandardMaterial color="#e8dcc8" flatShading />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow>
        <sphereGeometry args={[2.2, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[0, 4.8, 0]}>
        <coneGeometry args={[0.3, 0.9, 8]} />
        <meshStandardMaterial color="#d4a94f" flatShading />
      </mesh>
      {/* Two side pillars */}
      {[-1.6, 1.6].map((px) => (
        <mesh key={px} position={[px, 1.4, 2.2]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 2.8, 8]} />
          <meshStandardMaterial color="#d4b896" flatShading />
        </mesh>
      ))}
    </group>
  );
}

function Observatory({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[2.2, 2.4, 0.4, 16]} />
        <meshStandardMaterial color="#8a7a6a" flatShading />
      </mesh>
      <mesh position={[0, 2, 0]} castShadow>
        <cylinderGeometry args={[2, 2.2, 3.4, 16]} />
        <meshStandardMaterial color="#f0e8d8" flatShading />
      </mesh>
      <mesh position={[0, 4.1, 0]} castShadow>
        <sphereGeometry args={[2.1, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      {/* Telescope slit */}
      <mesh position={[0, 4.4, 0.9]} rotation={[0.3, 0, 0]}>
        <boxGeometry args={[0.4, 0.3, 1.6]} />
        <meshStandardMaterial color="#3a2a1a" />
      </mesh>
    </group>
  );
}

function Greenhouse({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.6, 0.4, 3.6]} />
        <meshStandardMaterial color="#8a7a6a" flatShading />
      </mesh>
      <mesh position={[0, 1.5, 0]} castShadow>
        <boxGeometry args={[4, 2.4, 3]} />
        <meshStandardMaterial
          color={accent}
          transparent
          opacity={0.55}
          metalness={0.3}
          roughness={0.15}
        />
      </mesh>
      {/* Frame lines */}
      {[-1.9, -0.65, 0.65, 1.9].map((px) => (
        <mesh key={`v${px}`} position={[px, 1.5, 0]}>
          <boxGeometry args={[0.06, 2.4, 3.05]} />
          <meshStandardMaterial color="#3a5a4a" />
        </mesh>
      ))}
      <mesh position={[0, 2.8, 0]} castShadow>
        <boxGeometry args={[4.2, 0.2, 3.2]} />
        <meshStandardMaterial color="#5a4a3a" flatShading />
      </mesh>
    </group>
  );
}

function Lab({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[4.5, 0.4, 4]} />
        <meshStandardMaterial color="#8a7a6a" flatShading />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[4, 3, 3.5]} />
        <meshStandardMaterial color="#e8dcc8" flatShading />
      </mesh>
      <mesh position={[0, 3.6, 0]} castShadow>
        <boxGeometry args={[4.4, 0.4, 3.9]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      {/* Chimney */}
      <mesh position={[1.3, 4.6, -0.8]} castShadow>
        <cylinderGeometry args={[0.25, 0.35, 2, 8]} />
        <meshStandardMaterial color="#5a4a3a" flatShading />
      </mesh>
      {/* Bubbles */}
      <Float speed={2} floatIntensity={0.6}>
        <mesh position={[1.3, 6, -0.8]}>
          <sphereGeometry args={[0.2, 8, 8]} />
          <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.5} transparent opacity={0.7} />
        </mesh>
      </Float>
    </group>
  );
}

function Schoolhouse({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[5, 0.4, 4]} />
        <meshStandardMaterial color="#8a7a6a" flatShading />
      </mesh>
      <mesh position={[0, 2, 0]} castShadow>
        <boxGeometry args={[4.5, 3.4, 3.6]} />
        <meshStandardMaterial color="#f0e8d0" flatShading />
      </mesh>
      {/* Roof */}
      <mesh position={[0, 4.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[3.4, 1.8, 4]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      {/* Bell tower */}
      <mesh position={[0, 5.6, 0]} castShadow>
        <boxGeometry args={[0.9, 1.2, 0.9]} />
        <meshStandardMaterial color="#e8dcc8" flatShading />
      </mesh>
      {/* Door */}
      <mesh position={[0, 1.3, 1.85]}>
        <boxGeometry args={[0.9, 1.8, 0.05]} />
        <meshStandardMaterial color="#5a3a1e" />
      </mesh>
    </group>
  );
}

function LibraryHouse({ accent }) {
  return (
    <group>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[5, 0.4, 4]} />
        <meshStandardMaterial color="#8a7a6a" flatShading />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[4.5, 3, 3.6]} />
        <meshStandardMaterial color="#d8c8a8" flatShading />
      </mesh>
      <mesh position={[0, 3.8, 0]} castShadow>
        <boxGeometry args={[4.8, 0.5, 3.9]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      {/* Rows of windows */}
      {[-1, 0, 1].map((px) => (
        <mesh key={px} position={[px * 1.4, 2, 1.85]}>
          <boxGeometry args={[0.7, 1, 0.05]} />
          <meshStandardMaterial color="#ffd166" emissive="#ffd166" emissiveIntensity={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Hut({ accent }) {
  return (
    <group>
      <mesh position={[0, 1.3, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.8, 2, 2.6, 10]} />
        <meshStandardMaterial color="#e8d8b8" flatShading />
      </mesh>
      <mesh position={[0, 3.2, 0]} castShadow>
        <coneGeometry args={[2.6, 1.8, 10]} />
        <meshStandardMaterial color={accent} flatShading />
      </mesh>
      <mesh position={[0, 0.9, 1.95]}>
        <boxGeometry args={[0.9, 1.8, 0.1]} />
        <meshStandardMaterial color="#5a3a1e" />
      </mesh>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  PLAYER — soft 3D character
// ═══════════════════════════════════════════════════════════════════
function Player({ positionRef, avatar, movingRef }) {
  const groupRef = useRef();
  const leftLegRef = useRef();
  const rightLegRef = useRef();
  const leftArmRef = useRef();
  const rightArmRef = useRef();
  const bobRef = useRef();
  const facingRef = useRef(0);
  const stepRef = useRef(0);

  const isGirl = avatar?.base_code === 'girl';
  const shirtColor = isGirl ? '#ff7eb6' : '#5eead4';
  const hairColor = isGirl ? '#5a3a2e' : '#3a2a1e';

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = positionRef.current;

    if (groupRef.current) {
      const y = heightAt(p.x, p.z);
      groupRef.current.position.set(p.x, y, p.z);
    }

    // Animate walking
    const moving = movingRef.current;
    if (moving) {
      stepRef.current += dt * 10;
      const s = Math.sin(stepRef.current) * 0.5;
      if (leftLegRef.current) leftLegRef.current.rotation.x = s;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -s;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -s * 0.7;
      if (rightArmRef.current) rightArmRef.current.rotation.x = s * 0.7;
      if (bobRef.current) bobRef.current.position.y = Math.abs(Math.sin(stepRef.current)) * 0.08;
    } else {
      stepRef.current *= 0.85;
      const s = Math.sin(stepRef.current) * 0.5;
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 0.85;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 0.85;
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 0.85;
      if (rightArmRef.current) rightArmRef.current.rotation.x *= 0.85;
      if (bobRef.current) bobRef.current.position.y = Math.sin(Date.now() / 800) * 0.03;
    }
  });

  return (
    <group ref={groupRef}>
      <group ref={bobRef}>
        {/* Shadow */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <circleGeometry args={[0.6, 20]} />
          <meshBasicMaterial color="#000" transparent opacity={0.28} />
        </mesh>

        {/* Legs */}
        <group ref={leftLegRef} position={[-0.16, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
            <meshStandardMaterial color="#3a3555" flatShading />
          </mesh>
          <mesh position={[0, -0.55, 0.06]} castShadow>
            <boxGeometry args={[0.22, 0.12, 0.32]} />
            <meshStandardMaterial color="#2a1a0a" flatShading />
          </mesh>
        </group>
        <group ref={rightLegRef} position={[0.16, 0.5, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.1, 0.4, 4, 8]} />
            <meshStandardMaterial color="#3a3555" flatShading />
          </mesh>
          <mesh position={[0, -0.55, 0.06]} castShadow>
            <boxGeometry args={[0.22, 0.12, 0.32]} />
            <meshStandardMaterial color="#2a1a0a" flatShading />
          </mesh>
        </group>

        {/* Torso */}
        <mesh position={[0, 1, 0]} castShadow>
          <capsuleGeometry args={[0.32, 0.5, 6, 12]} />
          <meshStandardMaterial color={shirtColor} flatShading />
        </mesh>

        {/* Arms */}
        <group ref={leftArmRef} position={[-0.42, 1, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.4, 4, 8]} />
            <meshStandardMaterial color="#f7d9be" flatShading />
          </mesh>
        </group>
        <group ref={rightArmRef} position={[0.42, 1, 0]}>
          <mesh position={[0, -0.25, 0]} castShadow>
            <capsuleGeometry args={[0.08, 0.4, 4, 8]} />
            <meshStandardMaterial color="#f7d9be" flatShading />
          </mesh>
        </group>

        {/* Head */}
        <mesh position={[0, 1.7, 0]} castShadow>
          <sphereGeometry args={[0.32, 16, 16]} />
          <meshStandardMaterial color="#f7d9be" flatShading />
        </mesh>

        {/* Hair */}
        <mesh position={[0, 1.82, 0]}>
          <sphereGeometry args={[0.34, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
          <meshStandardMaterial color={hairColor} flatShading />
        </mesh>
        {isGirl && (
          <>
            <mesh position={[-0.3, 1.55, 0]} castShadow>
              <capsuleGeometry args={[0.06, 0.3, 4, 6]} />
              <meshStandardMaterial color={hairColor} flatShading />
            </mesh>
            <mesh position={[0.3, 1.55, 0]} castShadow>
              <capsuleGeometry args={[0.06, 0.3, 4, 6]} />
              <meshStandardMaterial color={hairColor} flatShading />
            </mesh>
          </>
        )}

        {/* Eyes */}
        <mesh position={[-0.1, 1.72, 0.28]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial color="#1a1428" />
        </mesh>
        <mesh position={[0.1, 1.72, 0.28]}>
          <sphereGeometry args={[0.035, 8, 8]} />
          <meshBasicMaterial color="#1a1428" />
        </mesh>

        {/* Smile */}
        <mesh position={[0, 1.6, 0.29]} rotation={[0, 0, Math.PI / 2]}>
          <planeGeometry args={[0.08, 0.02]} />
          <meshBasicMaterial color="#1a1428" />
        </mesh>
      </group>
    </group>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  CAMERA — high isometric follow
// ═══════════════════════════════════════════════════════════════════
function IsoCamera({ targetRef }) {
  const { camera } = useThree();
  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const lookAt = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const p = targetRef.current;
    const y = heightAt(p.x, p.z);
    // Fixed offset from player at a 50° angle
    targetPos.set(p.x + 12, y + 16, p.z + 18);
    const lerp = 1 - Math.pow(0.001, Math.min(delta, 0.05));
    camera.position.lerp(targetPos, lerp);
    lookAt.set(p.x, y + 1, p.z);
    camera.lookAt(lookAt);
  });
  return null;
}

// ═══════════════════════════════════════════════════════════════════
//  WORLD WRAPPER
// ═══════════════════════════════════════════════════════════════════
function World({ locations, avatar, onEnterLocation, onNearChange }) {
  const positionRef = useRef(new THREE.Vector3(0, 0, 0));
  const movingRef = useRef(false);
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const [nearId, setNearId] = useState(null);
  const prevNearRef = useRef(null);

  // Keyboard
  useEffect(() => {
    const set = (e, v) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') keysRef.current.up = v;
      if (k === 's' || k === 'arrowdown') keysRef.current.down = v;
      if (k === 'a' || k === 'arrowleft') keysRef.current.left = v;
      if (k === 'd' || k === 'arrowright') keysRef.current.right = v;
    };
    const onDown = (e) => set(e, true);
    const onUp = (e) => set(e, false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Update loop
  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const keys = keysRef.current;
    let dx = 0, dz = 0;
    if (keys.up) dz -= 1;
    if (keys.down) dz += 1;
    if (keys.left) dx -= 1;
    if (keys.right) dx += 1;
    const len = Math.hypot(dx, dz);
    movingRef.current = len > 0;

    if (len > 0) {
      dx /= len; dz /= len;
      const speed = 8;
      positionRef.current.x = THREE.MathUtils.clamp(positionRef.current.x + dx * speed * dt, -80, 80);
      positionRef.current.z = THREE.MathUtils.clamp(positionRef.current.z + dz * speed * dt, -80, 80);
    }

    // Proximity check
    const p = positionRef.current;
    let closest = null;
    let closestDist = 7;
    locations.forEach((loc, i) => {
      const angle = (i / locations.length) * Math.PI * 2 - Math.PI / 2;
      const bx = Math.cos(angle) * 40;
      const bz = Math.sin(angle) * 40;
      const d = Math.sqrt((bx - p.x) ** 2 + (bz - p.z) ** 2);
      if (d < closestDist) { closestDist = d; closest = loc; }
    });

    const newId = closest ? closest.id : null;
    if (newId !== nearId) setNearId(newId);
    if (newId !== prevNearRef.current) {
      prevNearRef.current = newId;
      onNearChange?.(closest);
    }
  });

  // Space to enter
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' && nearId) {
        e.preventDefault();
        onEnterLocation(nearId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [nearId, onEnterLocation]);

  // Scatter nature deterministically
  const nature = useMemo(() => {
    const trees = [];
    const rocks = [];
    const flowers = [];
    const bushes = [];
    const flowerColors = ['#ffd166', '#ff7eb6', '#8fcfc0', '#c3a8e8', '#ff9e6d'];
    let seed = 1;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let i = 0; i < 70; i++) {
      const x = (rnd() - 0.5) * 150;
      const z = (rnd() - 0.5) * 150;
      const dist = Math.sqrt(x * x + z * z);
      if (dist < 12 || dist > 75) continue; // keep center clear, don't spawn past horizon
      const y = heightAt(x, z);
      const type = rnd() < 0.4 ? 'pine' : rnd() < 0.9 ? 'oak' : 'palm';
      trees.push({ id: `t${i}`, pos: [x, y, z], type, scale: 0.8 + rnd() * 0.6 });
    }

    for (let i = 0; i < 40; i++) {
      const x = (rnd() - 0.5) * 150;
      const z = (rnd() - 0.5) * 150;
      if (Math.sqrt(x * x + z * z) < 10) continue;
      rocks.push({ id: `r${i}`, pos: [x, heightAt(x, z) + 0.2, z], scale: 0.5 + rnd() * 0.8 });
    }

    for (let i = 0; i < 80; i++) {
      const x = (rnd() - 0.5) * 130;
      const z = (rnd() - 0.5) * 130;
      flowers.push({
        id: `f${i}`,
        pos: [x, heightAt(x, z), z],
        color: flowerColors[Math.floor(rnd() * flowerColors.length)],
      });
    }

    for (let i = 0; i < 30; i++) {
      const x = (rnd() - 0.5) * 140;
      const z = (rnd() - 0.5) * 140;
      bushes.push({ id: `b${i}`, pos: [x, heightAt(x, z), z], scale: 0.7 + rnd() * 0.6 });
    }

    return { trees, rocks, flowers, bushes };
  }, []);

  return (
    <>
      <IsoCamera targetRef={positionRef} />

      {/* Sky & fog */}
      <Sky
        distance={450000}
        sunPosition={[100, 20, 100]}
        inclination={0.52}
        azimuth={0.25}
        turbidity={12}
        rayleigh={2}
        mieCoefficient={0.005}
        mieDirectionalG={0.85}
      />
      <fog attach="fog" args={['#ffd9b0', 60, 160]} />

      {/* Lights */}
      <ambientLight intensity={0.55} color="#fff0dd" />
      <hemisphereLight args={['#ffd9b0', '#5a7a3a', 0.5]} />
      <directionalLight
        position={[40, 60, 30]}
        intensity={1.3}
        color="#ffd0a0"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-bias={-0.0002}
      />

      {/* Ground + water */}
      <Ground />
      <Lake />

      {/* Nature */}
      {nature.trees.map((t) => <Tree key={t.id} position={t.pos} type={t.type} scale={t.scale} />)}
      {nature.rocks.map((r) => <Rock key={r.id} position={r.pos} scale={r.scale} />)}
      {nature.flowers.map((f) => <Flower key={f.id} position={f.pos} color={f.color} />)}
      {nature.bushes.map((b) => <Bush key={b.id} position={b.pos} scale={b.scale} />)}

      {/* Clouds drifting above */}
      {[[-30, 22, -20], [25, 25, -30], [0, 28, 30], [-45, 24, 25], [40, 26, 0]].map((p, i) => (
        <Cloud key={i} position={p} opacity={0.6} speed={0.2} scale={4} />
      ))}

      {/* Buildings */}
      {locations.map((loc, i) => (
        <SubjectBuilding
          key={loc.id}
          location={loc}
          index={i}
          total={locations.length}
          isNear={nearId === loc.id}
          onClick={() => onEnterLocation(loc.id)}
        />
      ))}

      {/* Player */}
      <Player positionRef={positionRef} avatar={avatar} movingRef={movingRef} />

      {/* Floating particles for atmosphere */}
      <Sparkles
        count={100}
        scale={[100, 20, 100]}
        size={2}
        speed={0.3}
        color="#ffe9a8"
        opacity={0.5}
      />
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  ROOT
// ═══════════════════════════════════════════════════════════════════
export default function ValleyWorld({ locations, avatar, onEnterLocation, onNearChange }) {
  return (
    <Canvas
      shadows
      camera={{ position: [12, 20, 24], fov: 45, near: 0.1, far: 500 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      dpr={[1, 2]}
      style={{ width: '100%', height: '100%' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
    >
      <World
        locations={locations}
        avatar={avatar}
        onEnterLocation={onEnterLocation}
        onNearChange={onNearChange}
      />
    </Canvas>
  );
}
