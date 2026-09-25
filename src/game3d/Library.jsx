import { useMemo } from 'react';
import * as THREE from 'three';
import { drawFloorTile } from './canvasArt';

// ── Checkered pastel floor ──
export function LibraryFloor() {
  const floorTex = useMemo(() => {
    const tex = new THREE.CanvasTexture(drawFloorTile());
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 10);
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[90, 60]} />
      <meshStandardMaterial map={floorTex} roughness={0.95} />
    </mesh>
  );
}

// ── Soft flat back wall ──
export function LibraryWall() {
  return (
    <mesh position={[0, 12, -32]} receiveShadow>
      <planeGeometry args={[90, 24]} />
      <meshStandardMaterial color="#F3F0FA" roughness={0.9} />
    </mesh>
  );
}

// ── Simple white columns ──
export function LibraryColumns() {
  const positions = [];
  [-28, -12, 4, 20].forEach((z) => {
    [-40, 40].forEach((x) => positions.push([x, z]));
  });

  const colMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#FBFAFE', roughness: 0.7 }),
    []
  );

  return (
    <group>
      {positions.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 10, 0]} castShadow receiveShadow material={colMat}>
            <cylinderGeometry args={[1.0, 1.0, 20, 20]} />
          </mesh>
          <mesh position={[0, 20.2, 0]} castShadow material={colMat}>
            <cylinderGeometry args={[1.3, 1.3, 0.4, 20]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ── Pendant globe lamps ──
export function LibraryLamps({ reducedMotion = false }) {
  const lamps = useMemo(() => [
    [-38, -18], [38, -4], [-38, 12], [38, 26],
  ], []);

  const groupsRefs = useMemo(
    () => lamps.map(() => ({ current: null })),
    [lamps]
  );

  return (
    <group>
      {lamps.map(([x, z], i) => (
        <group
          key={i}
          position={[x, 0, z]}
          ref={(el) => { groupsRefs[i].current = el; }}
        >
          {/* Wire */}
          <mesh position={[0, 12.5, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 5, 6]} />
            <meshBasicMaterial color="#C9C4D9" />
          </mesh>
          {/* Globe */}
          <mesh position={[0, 9.7, 0]}>
            <sphereGeometry args={[0.65, 16, 16]} />
            <meshStandardMaterial
              color="#FFF9EE"
              emissive="#FFE8B0"
              emissiveIntensity={0.6}
              roughness={0.4}
            />
          </mesh>
          {/* Point light */}
          <pointLight
            position={[0, 9.6, 0]}
            intensity={0.85}
            distance={20}
            decay={2}
            color="#FFF3E0"
          />
        </group>
      ))}
    </group>
  );
}
