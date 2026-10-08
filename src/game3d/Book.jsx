import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { drawBookCover } from './canvasArt';

const BOOK_Z = -20;
const SPACING = 12;

export default function Book({ location, index, totalBooks, isNear, onClick }) {
  const floatRef = useRef();
  const glowRef = useRef();
  const coverMeshRef = useRef();

  const x = -((totalBooks - 1) * SPACING) / 2 + index * SPACING;

  // Covert color (may be hex string from DB)
  const accentHex = location.accent_color || location.subject_color || '#9DB4E8';
  const accentThree = useMemo(() => {
    try { return new THREE.Color(accentHex); } catch { return new THREE.Color('#9DB4E8'); }
  }, [accentHex]);

  // Book cover texture
  const coverTexture = useMemo(() => {
    const canvas = drawBookCover({
      color: accentHex,
      title_ar: location.title_ar || '',
      title_en: location.title_en || '',
    });
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [accentHex, location.title_ar, location.title_en]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (floatRef.current) {
      floatRef.current.position.y = 4.4 + Math.sin(t * 0.9 + index) * 0.14;
    }
    if (glowRef.current) {
      const target = isNear ? 0.85 : 0.3;
      glowRef.current.material.opacity +=
        (target - glowRef.current.material.opacity) * 0.12;
    }
  });

  return (
    <group position={[x, 0, BOOK_Z]}>
      {/* Glow ring on the floor */}
      <mesh
        ref={glowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.04, 0]}
      >
        <ringGeometry args={[2.1, 3.4, 40]} />
        <meshBasicMaterial
          color={accentThree}
          transparent
          opacity={0.3}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* White pedestal */}
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.9, 1.9, 3.0, 24]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.6} />
      </mesh>

      {/* Floating book card */}
      <group ref={floatRef} position={[0, 4.4, 0]}>
        <Billboard>
          <mesh ref={coverMeshRef}>
            <planeGeometry args={[2.5, 3.4]} />
            <meshBasicMaterial
              map={coverTexture}
              transparent
              alphaTest={0.05}
              side={THREE.DoubleSide}
            />
          </mesh>
        </Billboard>
      </group>

      {/* Click hitbox */}
      <mesh
        position={[0, 4.4, 0]}
        onClick={(e) => { e.stopPropagation(); onClick(); }}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => { document.body.style.cursor = 'default'; }}
      >
        <boxGeometry args={[3, 4.2, 1]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>
    </group>
  );
}
