import { useRef, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import * as THREE from 'three';
import { drawCharacter, drawShadowTexture } from './canvasArt';

const BOUNDS = { xMin: -42, xMax: 42, zMin: -26, zMax: 28 };
const WALK_SPEED = 9;

export default function Player({ positionRef, avatar }) {
  const groupRef = useRef();
  const spriteRef = useRef();
  const shadowRef = useRef();
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const facingRef = useRef(1);
  const movingRef = useRef(false);
  const stepPhaseRef = useRef(0);

  const isGirl = avatar?.base_code === 'girl';

  // Character texture
  const charTexture = useMemo(() => {
    const canvas = drawCharacter(isGirl ? 'girl' : 'boy');
    const tex = new THREE.CanvasTexture(canvas);
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, [isGirl]);

  // Shadow texture
  const shadowTexture = useMemo(() => {
    const tex = new THREE.CanvasTexture(drawShadowTexture());
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }, []);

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

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const keys = keysRef.current;
    let dx = 0, dz = 0;
    if (keys.up) dz -= 1;
    if (keys.down) dz += 1;
    if (keys.left) dx -= 1;
    if (keys.right) dx += 1;
    const len = Math.hypot(dx, dz);
    const isMoving = len > 0;
    movingRef.current = isMoving;

    if (isMoving) {
      dx /= len; dz /= len;
      positionRef.current.x = THREE.MathUtils.clamp(
        positionRef.current.x + dx * WALK_SPEED * dt, BOUNDS.xMin, BOUNDS.xMax
      );
      positionRef.current.z = THREE.MathUtils.clamp(
        positionRef.current.z + dz * WALK_SPEED * dt, BOUNDS.zMin, BOUNDS.zMax
      );
      if (Math.abs(dx) > 0.15) facingRef.current = dx > 0 ? 1 : -1;
      stepPhaseRef.current += dt * 9;
    }

    const t = performance.now() / 1000;
    const bob = isMoving ? Math.abs(Math.sin(stepPhaseRef.current)) * 0.16 : 0;
    const squash = isMoving ? 1 + Math.sin(stepPhaseRef.current * 2) * 0.035 : 1;

    if (groupRef.current) {
      groupRef.current.position.set(
        positionRef.current.x,
        1.5 + bob,
        positionRef.current.z
      );
    }
    if (spriteRef.current) {
      spriteRef.current.scale.set(
        facingRef.current / squash,
        squash,
        1
      );
    }
    if (shadowRef.current) {
      shadowRef.current.position.set(
        positionRef.current.x,
        0.03,
        positionRef.current.z
      );
      shadowRef.current.scale.setScalar(1 / squash * 0.94 + 0.06);
    }
  });

  return (
    <>
      {/* Ground shadow — flat, not billboarded */}
      <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 18]}>
        <planeGeometry args={[2.1, 2.1]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          depthWrite={false}
        />
      </mesh>

      {/* Character sprite — billboarded to face camera */}
      <group ref={groupRef} position={[0, 1.5, 18]}>
        <Billboard>
          <mesh ref={spriteRef}>
            <planeGeometry args={[2.5, 2.85]} />
            <meshBasicMaterial
              map={charTexture}
              transparent
              alphaTest={0.2}
              side={THREE.DoubleSide}
            />
          </mesh>
        </Billboard>
      </group>
    </>
  );
}
