import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { EnemyEntity } from '../survivalStore';

interface EnemyShipProps {
  enemy: EnemyEntity;
}

/** Shared beveled stealth-hull geometries for crisp metallic enemy silhouettes. */
function buildEnemyGeometries() {
  // Scout sharp arrow delta
  const scoutShape = new THREE.Shape();
  scoutShape.moveTo(0, -1.05);
  scoutShape.lineTo(1.22, 0.55);
  scoutShape.lineTo(0.45, 0.92);
  scoutShape.lineTo(0, 0.42);
  scoutShape.lineTo(-0.45, 0.92);
  scoutShape.lineTo(-1.22, 0.55);
  scoutShape.closePath();
  const scoutGeo = new THREE.ExtrudeGeometry(scoutShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  scoutGeo.rotateX(-Math.PI / 2);

  // Interceptor aggressive swept-forward predator hull
  const intShape = new THREE.Shape();
  intShape.moveTo(0, -1.45);
  intShape.lineTo(0.55, -0.35);
  intShape.lineTo(1.95, 0.32);
  intShape.lineTo(1.75, 0.92);
  intShape.lineTo(0.75, 0.48);
  intShape.lineTo(0.42, 1.05);
  intShape.lineTo(-0.42, 1.05);
  intShape.lineTo(-0.75, 0.48);
  intShape.lineTo(-1.75, 0.92);
  intShape.lineTo(-1.95, 0.32);
  intShape.lineTo(-0.55, -0.35);
  intShape.closePath();
  const interceptorGeo = new THREE.ExtrudeGeometry(intShape, {
    depth: 0.2,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.05,
    bevelSegments: 2,
  });
  interceptorGeo.rotateX(-Math.PI / 2);

  // Heavy Cruiser angular dread-hull
  const cruiserShape = new THREE.Shape();
  cruiserShape.moveTo(0, -1.75);
  cruiserShape.lineTo(0.72, -1.15);
  cruiserShape.lineTo(1.85, -0.35);
  cruiserShape.lineTo(1.98, 0.85);
  cruiserShape.lineTo(1.1, 1.45);
  cruiserShape.lineTo(-1.1, 1.45);
  cruiserShape.lineTo(-1.98, 0.85);
  cruiserShape.lineTo(-1.85, -0.35);
  cruiserShape.lineTo(-0.72, -1.15);
  cruiserShape.closePath();
  const cruiserGeo = new THREE.ExtrudeGeometry(cruiserShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  cruiserGeo.rotateX(-Math.PI / 2);

  // Dreadnought Boss monumental twin-prow command warship
  const bossShape = new THREE.Shape();
  bossShape.moveTo(-0.55, -2.55);
  bossShape.lineTo(-0.18, -1.85);
  bossShape.lineTo(0.18, -1.85);
  bossShape.lineTo(0.55, -2.55);
  bossShape.lineTo(1.3, -1.65);
  bossShape.lineTo(2.95, -0.65);
  bossShape.lineTo(3.2, 0.55);
  bossShape.lineTo(2.1, 1.35);
  bossShape.lineTo(1.5, 2.05);
  bossShape.lineTo(-1.5, 2.05);
  bossShape.lineTo(-2.1, 1.35);
  bossShape.lineTo(-3.2, 0.55);
  bossShape.lineTo(-2.95, -0.65);
  bossShape.lineTo(-1.3, -1.65);
  bossShape.closePath();
  const bossGeo = new THREE.ExtrudeGeometry(bossShape, {
    depth: 0.62,
    bevelEnabled: true,
    bevelThickness: 0.2,
    bevelSize: 0.12,
    bevelSegments: 2,
  });
  bossGeo.rotateX(-Math.PI / 2);

  return { scoutGeo, interceptorGeo, cruiserGeo, bossGeo };
}

let sharedEnemyGeos: ReturnType<typeof buildEnemyGeometries> | null = null;
function getSharedEnemyGeometries() {
  if (!sharedEnemyGeos) {
    sharedEnemyGeos = buildEnemyGeometries();
  }
  return sharedEnemyGeos;
}

export function EnemyShip({ enemy }: EnemyShipProps) {
  const rootRef = useRef<THREE.Group | null>(null);
  const reticleRef = useRef<THREE.Mesh | null>(null);
  const bodyRef = useRef<THREE.Group | null>(null);
  const bossRingRef = useRef<THREE.Mesh | null>(null);
  const coreRef = useRef<THREE.Mesh | null>(null);

  const geos = useMemo(() => getSharedEnemyGeometries(), []);

  useEffect(() => {
    // Shared geometries live across enemy lifetimes to avoid GC hitches during waves
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    // Drive smooth 60fps enemy motion directly on the Three.js group without React reconciliation
    if (rootRef.current) {
      rootRef.current.position.set(enemy.x, enemy.y, enemy.z);
    }
    if (reticleRef.current) {
      reticleRef.current.rotation.z += dt * (enemy.isLocked ? 2.6 : 0.7);
    }
    if (bodyRef.current) {
      const swayAmt = enemy.tier === 'boss' ? 0.04 : enemy.tier === 'cruiser' ? 0.08 : 0.16;
      bodyRef.current.rotation.z = Math.sin(t * 1.8 + enemy.swayPhase) * swayAmt;
      // Tilt menacing 3/4 silhouette toward chase camera so players see full armored hull
      bodyRef.current.rotation.x = enemy.tier === 'boss' ? 0.34 : enemy.tier === 'cruiser' ? 0.38 : 0.42;
    }
    if (bossRingRef.current) {
      bossRingRef.current.rotation.z -= dt * 0.75;
    }
    if (coreRef.current) {
      const pulse = 0.88 + Math.sin(t * (enemy.tier === 'boss' ? 6 : 9) + enemy.swayPhase) * 0.2;
      coreRef.current.scale.setScalar(pulse);
    }
  });

  const isBoss = enemy.tier === 'boss';
  const hitWhite = enemy.hitFlash > 0.22;

  // Dark obsidian metallic hulls catching Lightformer reflections — ONLY cores/vents blaze red!
  const hullColor = hitWhite ? '#F5F7FF' : isBoss ? '#222B42' : '#2A3654';
  const coreColor = hitWhite ? '#00D9FF' : '#FF2D55';

  const shipScale = isBoss
    ? 2.45
    : enemy.tier === 'cruiser'
    ? 1.55
    : enemy.tier === 'interceptor'
    ? 1.28
    : 1.1;

  return (
    <group ref={rootRef} position={[enemy.x, enemy.y, enemy.z]}>
      <group ref={bodyRef} scale={shipScale}>
        {/* SCOUT */}
        {enemy.tier === 'scout' && (
          <>
            <mesh geometry={geos.scoutGeo} position={[0, -0.07, 0]}>
              <meshStandardMaterial
                color={hullColor}
                emissive={hitWhite ? '#00D9FF' : '#FF2D55'}
                emissiveIntensity={hitWhite ? 1.8 : 0.18}
                metalness={0.86}
                roughness={0.24}
              />
            </mesh>
            <mesh ref={coreRef} position={[0, 0.04, 0.56]}>
              <sphereGeometry args={[0.24, 12, 12]} />
              <meshBasicMaterial color={coreColor} />
            </mesh>
            <mesh position={[-0.74, 0.04, 0.06]}>
              <boxGeometry args={[0.58, 0.05, 0.08]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            <mesh position={[0.74, 0.04, 0.06]}>
              <boxGeometry args={[0.58, 0.05, 0.08]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
          </>
        )}

        {/* INTERCEPTOR */}
        {enemy.tier === 'interceptor' && (
          <>
            <mesh geometry={geos.interceptorGeo} position={[0, -0.1, 0]}>
              <meshStandardMaterial
                color={hullColor}
                emissive={hitWhite ? '#00D9FF' : '#7357FF'}
                emissiveIntensity={hitWhite ? 1.8 : 0.2}
                metalness={0.86}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0.2, 0.12]}>
              <boxGeometry args={[0.62, 0.18, 1.15]} />
              <meshStandardMaterial color="#111827" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[-1.12, 0.14, 0.18]} rotation={[0, -0.35, 0]}>
              <boxGeometry args={[1.15, 0.045, 0.09]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            <mesh position={[1.12, 0.14, 0.18]} rotation={[0, 0.35, 0]}>
              <boxGeometry args={[1.15, 0.045, 0.09]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            <mesh ref={coreRef} position={[0, 0.06, 1.05]}>
              <sphereGeometry args={[0.28, 14, 12]} />
              <meshBasicMaterial color={coreColor} />
            </mesh>
          </>
        )}

        {/* HEAVY CRUISER */}
        {enemy.tier === 'cruiser' && (
          <>
            <mesh geometry={geos.cruiserGeo} position={[0, -0.21, 0]}>
              <meshStandardMaterial
                color={hullColor}
                emissive={hitWhite ? '#00D9FF' : '#3B2F7D'}
                emissiveIntensity={hitWhite ? 1.9 : 0.08}
                metalness={0.9}
                roughness={0.2}
              />
            </mesh>
            {/* Armored Bridge Citadel */}
            <mesh position={[0, 0.44, -0.25]}>
              <boxGeometry args={[1.1, 0.52, 1.35]} />
              <meshStandardMaterial color="#1A2238" metalness={0.88} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.54, 0.44]}>
              <boxGeometry args={[0.88, 0.12, 0.06]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            {/* Purple Wing Energy Strips */}
            <mesh position={[-1.42, 0.28, 0.18]}>
              <boxGeometry args={[0.22, 0.06, 1.7]} />
              <meshBasicMaterial color="#8B5CF6" />
            </mesh>
            <mesh position={[1.42, 0.28, 0.18]}>
              <boxGeometry args={[0.22, 0.06, 1.7]} />
              <meshBasicMaterial color="#8B5CF6" />
            </mesh>
            <mesh ref={coreRef} position={[0, 0.08, 1.52]}>
              <sphereGeometry args={[0.38, 16, 14]} />
              <meshBasicMaterial color={coreColor} />
            </mesh>
          </>
        )}

        {/* MASSIVE DREADNOUGHT BOSS */}
        {isBoss && (
          <>
            <mesh geometry={geos.bossGeo} position={[0, -0.31, 0]}>
              <meshStandardMaterial
                color={hullColor}
                emissive={hitWhite ? '#00D9FF' : '#7F1D1D'}
                emissiveIntensity={hitWhite ? 2.0 : 0.07}
                metalness={0.92}
                roughness={0.18}
              />
            </mesh>
            {/* Towering Citadel Command Superstructure */}
            <mesh position={[0, 0.72, -0.45]}>
              <boxGeometry args={[1.45, 0.92, 1.85]} />
              <meshStandardMaterial color="#182038" metalness={0.9} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.88, 0.49]}>
              <boxGeometry args={[1.22, 0.18, 0.08]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            {/* Flank Siege Cannons */}
            <mesh position={[-2.55, 0.18, 1.35]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.2, 1.8, 10]} />
              <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[2.55, 0.18, 1.35]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.16, 0.2, 1.8, 10]} />
              <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
            </mesh>
            <mesh position={[-2.55, 0.18, 2.26]}>
              <sphereGeometry args={[0.18, 10, 10]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            <mesh position={[2.55, 0.18, 2.26]}>
              <sphereGeometry args={[0.18, 10, 10]} />
              <meshBasicMaterial color="#FF2D55" />
            </mesh>
            {/* Purple Reactor Conduits */}
            <mesh position={[-1.95, 0.45, 0.3]} rotation={[0, -0.32, 0]}>
              <boxGeometry args={[2.1, 0.08, 0.16]} />
              <meshBasicMaterial color="#8B5CF6" />
            </mesh>
            <mesh position={[1.95, 0.45, 0.3]} rotation={[0, 0.32, 0]}>
              <boxGeometry args={[2.1, 0.08, 0.16]} />
              <meshBasicMaterial color="#8B5CF6" />
            </mesh>
            {/* Pulsing Crimson Reactor Core */}
            <mesh ref={coreRef} position={[0, 0.12, 2.08]}>
              <sphereGeometry args={[0.56, 20, 16]} />
              <meshBasicMaterial color={coreColor} />
            </mesh>
            {/* Rotating Shield Energy Ring */}
            <mesh ref={bossRingRef} position={[0, 0.12, 1.85]}>
              <torusGeometry args={[1.22, 0.075, 10, 32]} />
              <meshBasicMaterial color="#FF2D55" transparent opacity={0.85} />
            </mesh>
          </>
        )}
      </group>

      {/* Active Target Lock Reticle Ring */}
      {enemy.isLocked && (
        <mesh ref={reticleRef} position={[0, 0, isBoss ? 3.5 : 0.9]}>
          <ringGeometry args={[1.38 * shipScale, 1.52 * shipScale, isBoss ? 36 : 24]} />
          <meshBasicMaterial
            color={isBoss ? '#FF2D55' : '#00D9FF'}
            side={THREE.DoubleSide}
            transparent
            opacity={0.94}
          />
        </mesh>
      )}
    </group>
  );
}
