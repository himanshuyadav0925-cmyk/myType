import { useMemo } from 'react';
import * as THREE from 'three';
import type { DyingShipFX, ExplosionFX, LaserBolt } from '../survivalStore';
import type { GraphicsQuality } from './SpaceEnvironment';

// Shared unit geometries eliminate per-frame GPU buffer allocations during intense waves.
const UNIT_BOX_GEO = new THREE.BoxGeometry(1.1, 0.42, 0.68);
const UNIT_OCTA_GEO = new THREE.OctahedronGeometry(1, 0);
const UNIT_FLASH_SPHERE_GEO = new THREE.SphereGeometry(0.55, 10, 8);
const UNIT_IMPACT_SPHERE_GEO = new THREE.SphereGeometry(0.42, 10, 8);
const UNIT_MUZZLE_SPHERE_GEO = new THREE.SphereGeometry(0.32, 8, 6);
const UNIT_CYL_GEO_8 = new THREE.CylinderGeometry(1, 1, 1, 8);
const UNIT_CYL_GEO_6 = new THREE.CylinderGeometry(1, 1, 1, 6);
const UNIT_IMPACT_RING_HIGH = new THREE.RingGeometry(0.46, 0.56, 22);
const UNIT_IMPACT_RING_LOW = new THREE.RingGeometry(0.46, 0.56, 12);
const UNIT_SHOCKWAVE_RING_HIGH = new THREE.RingGeometry(0.86, 1.0, 36);
const UNIT_SHOCKWAVE_RING_LOW = new THREE.RingGeometry(0.86, 1.0, 20);
const UNIT_CROSS_RING_HIGH = new THREE.RingGeometry(0.72, 0.82, 28);
const UNIT_DYING_BOX_GEO = new THREE.BoxGeometry(1.6, 0.45, 2.0);

function LaserBeamMesh({ laser, isHigh }: { laser: LaserBolt; isHigh: boolean }) {
  const { position, quaternion, length, opacity, startPos, endPos } = useMemo(() => {
    const startVec = new THREE.Vector3(laser.start[0], laser.start[1] + 0.52, laser.start[2]);
    const endVec = new THREE.Vector3(...laser.end);
    const diff = new THREE.Vector3().subVectors(endVec, startVec);
    const totalLen = Math.max(0.1, diff.length());
    const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);

    const quat = new THREE.Quaternion();
    quat.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().normalize());

    return {
      position: [mid.x, mid.y, mid.z] as [number, number, number],
      quaternion: quat,
      length: totalLen,
      opacity: Math.max(0, 1 - laser.progress),
      startPos: [startVec.x, startVec.y, startVec.z] as [number, number, number],
      endPos: laser.end,
    };
  }, [laser]);

  const radius = laser.heavy ? 0.14 : 0.07;
  const flashScale = Math.max(0.05, (1 - laser.progress) * (laser.heavy ? 1.05 : 0.6));

  return (
    <>
      <group position={position} quaternion={quaternion}>
        {/* Soft Outer Plasma Halo (FX+ high quality) */}
        {isHigh && (
          <mesh geometry={UNIT_CYL_GEO_8} scale={[radius * 2.6, length, radius * 2.6]}>
            <meshBasicMaterial
              color={laser.color}
              transparent
              opacity={opacity * 0.22}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        )}
        {/* Electric Mid Beam */}
        <mesh geometry={UNIT_CYL_GEO_8} scale={[radius, length, radius]}>
          <meshBasicMaterial
            color={laser.color}
            transparent
            opacity={opacity * 0.92}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        {/* Blazing White Core */}
        <mesh geometry={UNIT_CYL_GEO_6} scale={[radius * 0.4, length, radius * 0.4]}>
          <meshBasicMaterial
            color="#FFFFFF"
            transparent
            opacity={opacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      {/* Wing Cannon Muzzle Flash */}
      <mesh geometry={UNIT_MUZZLE_SPHERE_GEO} position={startPos} scale={flashScale * 0.55}>
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={opacity * 0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Impact Flare Rings */}
      <group position={endPos}>
        <mesh geometry={UNIT_IMPACT_SPHERE_GEO} scale={flashScale * 0.68}>
          <meshBasicMaterial
            color={laser.heavy ? '#FFFFFF' : laser.color}
            transparent
            opacity={opacity * 0.82}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh
          geometry={isHigh ? UNIT_IMPACT_RING_HIGH : UNIT_IMPACT_RING_LOW}
          scale={0.45 + laser.progress * (laser.heavy ? 2.5 : 1.5)}
        >
          <meshBasicMaterial
            color={laser.color}
            side={THREE.DoubleSide}
            transparent
            opacity={opacity * 0.8}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </>
  );
}

const SPARK_DIRS_HIGH = Array.from({ length: 18 }, (_, idx) => {
  const angle = (idx / 18) * Math.PI * 2;
  const pitch = ((idx % 4) - 1.5) * 0.46;
  return new THREE.Vector3(
    Math.cos(angle) * Math.cos(pitch),
    Math.sin(pitch),
    Math.sin(angle) * Math.cos(pitch)
  ).normalize();
});

const SPARK_DIRS_LOW = Array.from({ length: 7 }, (_, idx) => {
  const angle = (idx / 7) * Math.PI * 2;
  const pitch = ((idx % 3) - 1) * 0.42;
  return new THREE.Vector3(
    Math.cos(angle) * Math.cos(pitch),
    Math.sin(pitch),
    Math.sin(angle) * Math.cos(pitch)
  ).normalize();
});

function ExplosionBurst({ exp, isHigh }: { exp: ExplosionFX; isHigh: boolean }) {
  if (exp.age < 0) return null;

  const t = Math.min(1, exp.age / exp.duration);
  const fade = 1 - t;
  const radius = (0.7 + t * 3.8) * exp.scale;
  const sparkDirs = isHigh ? SPARK_DIRS_HIGH : SPARK_DIRS_LOW;

  return (
    <group position={[exp.x, exp.y, exp.z]}>
      {/* Sharp Expanding Shockwave Ring (shared unit geometry scaled on GPU) */}
      <mesh
        geometry={isHigh ? UNIT_SHOCKWAVE_RING_HIGH : UNIT_SHOCKWAVE_RING_LOW}
        scale={radius}
      >
        <meshBasicMaterial
          color={exp.color}
          side={THREE.DoubleSide}
          transparent
          opacity={fade * 0.9}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Secondary Cross Shockwave (FX+ high quality) */}
      {isHigh && (
        <mesh
          geometry={UNIT_CROSS_RING_HIGH}
          rotation={[Math.PI / 2.3, 0.3, 0]}
          scale={radius}
        >
          <meshBasicMaterial
            color="#FFFFFF"
            side={THREE.DoubleSide}
            transparent
            opacity={fade * 0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* Compact Hot Core Flash */}
      <mesh
        geometry={UNIT_FLASH_SPHERE_GEO}
        scale={Math.max(0.01, (1 - t) * (1 - t) * 1.1 * exp.scale)}
      >
        <meshBasicMaterial
          color="#FFFFFF"
          transparent
          opacity={fade * 0.92}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Fiery Elongated Debris & Plasma Shards */}
      {sparkDirs.map((dir, i) => {
        const dist = (0.4 + t * (3.6 + (i % 3) * 1.15)) * exp.scale;
        const isHullChunk = i % 5 === 0;
        const sparkColor = isHullChunk
          ? '#475569'
          : i % 3 === 0
          ? '#FF2D55'
          : i % 2 === 0
          ? '#FF9F1C'
          : exp.color;
        return (
          <mesh
            key={i}
            geometry={isHullChunk ? UNIT_BOX_GEO : UNIT_OCTA_GEO}
            position={[dir.x * dist, dir.y * dist, dir.z * dist]}
            rotation={[t * 7 + i, t * 6 + i * 0.8, i * 0.4]}
            scale={
              isHullChunk
                ? Math.max(0.05, fade * 0.36 * exp.scale)
                : [
                    Math.max(0.03, fade * 0.14 * exp.scale),
                    Math.max(0.08, fade * 0.48 * exp.scale),
                    Math.max(0.03, fade * 0.14 * exp.scale),
                  ]
            }
          >
            <meshBasicMaterial
              color={sparkColor}
              transparent
              opacity={fade}
              blending={isHullChunk ? THREE.NormalBlending : THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function DyingShipSilhouette({ dying }: { dying: DyingShipFX }) {
  const t = Math.min(1, dying.age / dying.duration);
  const fade = 1 - t;
  const baseScale = dying.tier === 'boss' ? 2.1 : dying.tier === 'cruiser' ? 1.45 : 0.95;

  return (
    <group
      position={[dying.x, dying.y, dying.z]}
      rotation={[t * dying.spinX, 0, t * dying.spinZ]}
      scale={baseScale * (1 - t * 0.22)}
    >
      <mesh geometry={UNIT_DYING_BOX_GEO}>
        <meshBasicMaterial
          color={t < 0.3 ? '#FFFFFF' : '#FF2D55'}
          transparent
          opacity={fade * 0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

export function LaserFX({
  lasers,
  explosions,
  dyingShips = [],
  quality = 'high',
}: {
  lasers: LaserBolt[];
  explosions: ExplosionFX[];
  dyingShips?: DyingShipFX[];
  quality?: GraphicsQuality;
}) {
  const isHigh = quality === 'high';
  return (
    <>
      {lasers.map((laser) => (
        <LaserBeamMesh key={laser.id} laser={laser} isHigh={isHigh} />
      ))}
      {dyingShips.map((dying) => (
        <DyingShipSilhouette key={dying.id} dying={dying} />
      ))}
      {explosions.map((exp) => (
        <ExplosionBurst key={exp.id} exp={exp} isHigh={isHigh} />
      ))}
    </>
  );
}
