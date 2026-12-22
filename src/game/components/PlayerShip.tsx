import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PLAYER_Z, type SurvivalSimulation } from '../survivalStore';

interface PlayerShipProps {
  sim: SurvivalSimulation;
  introProgressRef: MutableRefObject<number>;
}

/** Creates a sleek beveled delta-wing silhouette shared cleanly between wings & hull. */
function buildInterceptorGeometries() {
  // Swept delta wing profile (XY extruded along Z thickness, then rotated flat into XZ)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0.32, 0.9);
  wingShape.lineTo(1.25, 0.3);
  wingShape.lineTo(2.75, -0.58);
  wingShape.lineTo(2.58, -1.06);
  wingShape.lineTo(1.55, -0.92);
  wingShape.lineTo(0.75, -1.16);
  wingShape.lineTo(0.32, -0.95);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  wingGeo.rotateX(-Math.PI / 2);

  // Sculpted razor-sharp fuselage body
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 2.25);
  hullShape.lineTo(0.36, 0.85);
  hullShape.lineTo(0.68, -0.4);
  hullShape.lineTo(0.56, -1.45);
  hullShape.lineTo(0.24, -1.62);
  hullShape.lineTo(-0.24, -1.62);
  hullShape.lineTo(-0.56, -1.45);
  hullShape.lineTo(-0.68, -0.4);
  hullShape.lineTo(-0.36, 0.85);
  hullShape.closePath();

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.08,
    bevelSegments: 3,
  });
  hullGeo.rotateX(-Math.PI / 2);

  // Forward canard fins
  const canardShape = new THREE.Shape();
  canardShape.moveTo(0.24, 0.48);
  canardShape.lineTo(1.06, -0.02);
  canardShape.lineTo(0.95, -0.32);
  canardShape.lineTo(0.24, -0.18);
  canardShape.closePath();

  const canardGeo = new THREE.ExtrudeGeometry(canardShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 1,
  });
  canardGeo.rotateX(-Math.PI / 2);

  // Canted swept vertical stabilizer
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(-0.85, 0);
  finShape.lineTo(-1.12, 0.68);
  finShape.lineTo(-0.72, 0.72);
  finShape.lineTo(-0.22, 0.22);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  finGeo.rotateY(Math.PI / 2);

  return { wingGeo, hullGeo, canardGeo, finGeo };
}

export function PlayerShip({ sim, introProgressRef }: PlayerShipProps) {
  const groupRef = useRef<THREE.Group | null>(null);
  const mainOuterPlumeRef = useRef<THREE.Mesh | null>(null);
  const mainInnerPlumeRef = useRef<THREE.Mesh | null>(null);
  const leftPlumeRef = useRef<THREE.Mesh | null>(null);
  const rightPlumeRef = useRef<THREE.Mesh | null>(null);
  const engineLightRef = useRef<THREE.PointLight | null>(null);
  const shieldRef = useRef<THREE.Mesh | null>(null);
  const currentX = useRef(0);

  const geos = useMemo(() => buildInterceptorGeometries(), []);

  useEffect(() => {
    return () => {
      geos.wingGeo.dispose();
      geos.hullGeo.dispose();
      geos.canardGeo.dispose();
      geos.finGeo.dispose();
    };
  }, [geos]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const t = state.clock.elapsedTime;
    const g = groupRef.current;
    if (!g) return;

    const introProgress = introProgressRef.current;
    const ease = 1 - Math.pow(1 - THREE.MathUtils.clamp(introProgress, 0, 1), 3);
    const introZOffset = (1 - ease) * 9.5;
    const introXOffset = (1 - ease) * -2.8;
    const introYOffset = (1 - ease) * -1.4;
    const introRoll = (1 - ease) * -0.45;

    const lockedEnemy = sim.lockedEnemyId
      ? sim.enemies.find((e) => e.id === sim.lockedEnemyId) ?? null
      : null;

    const targetX = sim.playerTargetX * 0.72;
    const prevX = currentX.current;
    currentX.current = THREE.MathUtils.lerp(currentX.current, targetX, Math.min(1, dt * 8.2));
    sim.playerCurrentX = currentX.current;
    const velocityX = (currentX.current - prevX) / Math.max(dt, 0.001);

    g.position.x = currentX.current + introXOffset;
    g.position.y = Math.sin(t * 2.15) * 0.08 + 0.75 + introYOffset;
    g.position.z = PLAYER_Z + sim.shipRecoil * 0.26 + introZOffset;

    const targetYaw = lockedEnemy
      ? THREE.MathUtils.clamp(-(lockedEnemy.x - currentX.current) * 0.022, -0.22, 0.22)
      : THREE.MathUtils.clamp(-velocityX * 0.015, -0.14, 0.14);

    g.rotation.z = THREE.MathUtils.lerp(
      g.rotation.z,
      THREE.MathUtils.clamp(-velocityX * 0.036, -0.38, 0.38) + introRoll,
      Math.min(1, dt * 10)
    );
    g.rotation.x = THREE.MathUtils.lerp(
      g.rotation.x,
      sim.shipRecoil * 0.075 + Math.cos(t * 1.8) * 0.015,
      Math.min(1, dt * 12)
    );
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, targetYaw, Math.min(1, dt * 8));

    const activeBoost = sim.phase === 'active' ? 1.15 : 0.88;
    const introBoost = introProgress < 1 ? 1.48 : 1;
    const recoilBoost = 1 + sim.shipRecoil * 0.32;
    const flicker = 0.9 + Math.sin(t * 36) * 0.11 + Math.cos(t * 23) * 0.05;
    const mainScale = activeBoost * introBoost * recoilBoost * flicker;

    if (mainOuterPlumeRef.current) mainOuterPlumeRef.current.scale.set(1, mainScale, 1);
    if (mainInnerPlumeRef.current) mainInnerPlumeRef.current.scale.set(1, mainScale * 0.96, 1);
    if (leftPlumeRef.current) leftPlumeRef.current.scale.set(1, mainScale * 0.92, 1);
    if (rightPlumeRef.current) rightPlumeRef.current.scale.set(1, mainScale * 0.92, 1);
    if (engineLightRef.current) {
      engineLightRef.current.intensity = 10 * flicker + sim.shipRecoil * 6;
    }

    if (shieldRef.current) {
      const mat = shieldRef.current.material as THREE.MeshBasicMaterial;
      if (sim.damageFlash > 0.02) {
        mat.opacity = sim.damageFlash * 0.62;
        shieldRef.current.visible = true;
      } else {
        mat.opacity = 0;
        shieldRef.current.visible = false;
      }
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.1, PLAYER_Z]}>
      {/* Main Beveled Titanium Interceptor Fuselage */}
      <mesh geometry={geos.hullGeo} position={[0, -0.06, 0]}>
        <meshStandardMaterial
          color="#CBD5E1"
          metalness={0.86}
          roughness={0.22}
          emissive="#111B32"
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Dark Armored Dorsal Spine Strip */}
      <mesh position={[0, 0.24, 0.56]}>
        <boxGeometry args={[0.42, 0.12, 1.85]} />
        <meshStandardMaterial color="#1E293B" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.31, 0.72]}>
        <boxGeometry args={[0.1, 0.035, 1.48]} />
        <meshBasicMaterial color="#00D9FF" />
      </mesh>

      {/* Nose Tip Targeting Sensor */}
      <mesh position={[0, 0.04, -2.35]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.075, 0.36, 6]} />
        <meshBasicMaterial color="#00D9FF" />
      </mesh>

      {/* Sculpted Glossy Cockpit Canopy */}
      <mesh position={[0, 0.32, -0.35]} rotation={[0.18, 0, 0]} scale={[0.56, 0.4, 1.38]}>
        <sphereGeometry args={[0.48, 22, 14]} />
        <meshStandardMaterial
          color="#0EA5E9"
          emissive="#00D9FF"
          emissiveIntensity={0.95}
          metalness={0.92}
          roughness={0.08}
        />
      </mesh>
      <mesh position={[0, 0.35, -0.35]} rotation={[0.2, 0, 0]}>
        <torusGeometry args={[0.27, 0.02, 8, 20, Math.PI]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
      </mesh>

      {/* Forward Canards */}
      <mesh geometry={geos.canardGeo} position={[0, 0.02, -1.0]} scale={[-1, 1, 1]}>
        <meshStandardMaterial color="#334155" metalness={0.84} roughness={0.24} />
      </mesh>
      <mesh geometry={geos.canardGeo} position={[0, 0.02, -1.0]}>
        <meshStandardMaterial color="#334155" metalness={0.84} roughness={0.24} />
      </mesh>

      {/* Swept Beveled Delta Wings (Port = Purple conduit, Starboard = Electric Blue conduit) */}
      <mesh geometry={geos.wingGeo} position={[0, -0.02, 0.35]} scale={[-1, 1, 1]}>
        <meshStandardMaterial
          color="#1E2B4B"
          metalness={0.84}
          roughness={0.25}
          emissive="#111B32"
          emissiveIntensity={0.3}
        />
      </mesh>
      <mesh position={[-1.42, 0.08, 0.56]} rotation={[0, 0.54, 0]}>
        <boxGeometry args={[2.15, 0.04, 0.085]} />
        <meshBasicMaterial color="#8B5CF6" />
      </mesh>

      <mesh geometry={geos.wingGeo} position={[0, -0.02, 0.35]}>
        <meshStandardMaterial
          color="#1E2B4B"
          metalness={0.84}
          roughness={0.25}
          emissive="#111B32"
          emissiveIntensity={0.3}
        />
      </mesh>
      <mesh position={[1.42, 0.08, 0.56]} rotation={[0, -0.54, 0]}>
        <boxGeometry args={[2.15, 0.04, 0.085]} />
        <meshBasicMaterial color="#00D9FF" />
      </mesh>

      {/* Twin Angled Vertical Tail Stabilizers */}
      <mesh geometry={geos.finGeo} position={[-0.44, 0.16, 0.56]} rotation={[0, 0, 0.36]}>
        <meshStandardMaterial color="#334155" metalness={0.86} roughness={0.22} />
      </mesh>
      <mesh geometry={geos.finGeo} position={[0.44, 0.16, 0.56]} rotation={[0, 0, -0.36]}>
        <meshStandardMaterial color="#334155" metalness={0.86} roughness={0.22} />
      </mesh>

      {/* Twin Heavy Wingtip Plasma Cannons */}
      <mesh position={[-2.58, 0.02, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.068, 0.085, 1.48, 12]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[2.58, 0.02, 0.62]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.068, 0.085, 1.48, 12]} />
        <meshStandardMaterial color="#CBD5E1" metalness={0.9} roughness={0.18} />
      </mesh>
      <mesh position={[-2.58, 0.02, -0.14]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshBasicMaterial color="#8B5CF6" />
      </mesh>
      <mesh position={[2.58, 0.02, -0.14]}>
        <sphereGeometry args={[0.09, 10, 10]} />
        <meshBasicMaterial color="#00D9FF" />
      </mesh>

      {/* Twin Thruster Housing Nacelles & Metallic Nozzle Rings */}
      <mesh position={[-0.64, 0.02, 0.96]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.21, 0.24, 1.25, 14]} />
        <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0.64, 0.02, 0.96]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.21, 0.24, 1.25, 14]} />
        <meshStandardMaterial color="#334155" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.04, 1.64]}>
        <torusGeometry args={[0.3, 0.05, 8, 22]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[-0.64, 0.02, 1.6]}>
        <torusGeometry args={[0.17, 0.032, 8, 18]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
      </mesh>
      <mesh position={[0.64, 0.02, 1.6]}>
        <torusGeometry args={[0.17, 0.032, 8, 18]} />
        <meshStandardMaterial color="#E2E8F0" metalness={0.92} roughness={0.16} />
      </mesh>

      {/* Glowing Plasma Thruster Plumes */}
      <mesh ref={mainOuterPlumeRef} position={[0, 0.04, 2.58]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.34, 2.05, 14]} />
        <meshBasicMaterial
          color="#00D9FF"
          transparent
          opacity={0.78}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={mainInnerPlumeRef} position={[0, 0.04, 2.28]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.17, 1.4, 10]} />
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={0.95}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={leftPlumeRef} position={[-0.64, 0.02, 2.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 1.05, 10]} />
        <meshBasicMaterial
          color="#8B5CF6"
          transparent
          opacity={0.88}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
      <mesh ref={rightPlumeRef} position={[0.64, 0.02, 2.02]} rotation={[-Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.16, 1.05, 10]} />
        <meshBasicMaterial
          color="#8B5CF6"
          transparent
          opacity={0.88}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Engine Glow Light */}
      <pointLight
        ref={engineLightRef}
        position={[0, 0.14, 2.4]}
        color="#00D9FF"
        intensity={10}
        distance={10}
      />

      {/* Red Damage Shield Flash Bubble */}
      <mesh ref={shieldRef} visible={false} scale={[3.0, 1.25, 2.85]}>
        <sphereGeometry args={[1, 22, 16]} />
        <meshBasicMaterial
          color="#F43F5E"
          transparent
          opacity={0}
          wireframe
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
