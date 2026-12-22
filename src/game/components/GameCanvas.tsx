import { Component, memo, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AlertTriangle } from 'lucide-react';
import * as THREE from 'three';
import type { SurvivalSimulation } from '../survivalStore';
import { SpaceEnvironment, type GraphicsQuality } from './SpaceEnvironment';
import { PlayerShip } from './PlayerShip';
import { EnemyShip } from './EnemyShip';
import { LaserFX } from './LaserFX';

interface GameCanvasProps {
  sim: SurvivalSimulation;
  isActive: boolean;
  quality: GraphicsQuality;
  introActive: boolean;
  bossLabelRef?: RefObject<HTMLDivElement | null>;
  enemyLabelRefs?: RefObject<Map<string, HTMLDivElement>>;
  onIntroComplete: () => void;
}

class CanvasErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'WebGL initialization failed.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: 32,
            textAlign: 'center',
            color: 'var(--text-muted)',
          }}
        >
          <AlertTriangle size={34} style={{ color: 'var(--color-warning)' }} />
          <strong style={{ color: 'var(--text-primary)' }}>WebGL Renderer Unavailable</strong>
          <p style={{ maxWidth: 420, fontSize: '0.9rem' }}>
            {this.state.message} Enable hardware acceleration or try a modern desktop browser.
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}

const INTRO_DURATION = 3.2;
const MemoPlayerShip = memo(PlayerShip);

interface SurvivalSceneProps {
  sim: SurvivalSimulation;
  quality: GraphicsQuality;
  introActive: boolean;
  bossLabelRef?: RefObject<HTMLDivElement | null>;
  enemyLabelRefs?: RefObject<Map<string, HTMLDivElement>>;
  onIntroComplete: () => void;
}

function SurvivalScene({
  sim,
  quality,
  introActive,
  bossLabelRef,
  enemyLabelRefs,
  onIntroComplete,
}: SurvivalSceneProps) {
  const [, forceTick] = useState(0);
  const introTimer = useRef(0);
  const introFinishedRef = useRef(false);
  const introProgressRef = useRef(introActive ? 0 : 1);
  const prevIntroActive = useRef(introActive);
  const smoothLookAt = useRef(new THREE.Vector3(0, 1.85, -22));
  const smoothCamRoll = useRef(0);
  const camSnappedRef = useRef(false);
  const projVecRef = useRef(new THREE.Vector3());
  const lastSceneVersionRef = useRef(sim.sceneVersion);
  const hadActiveFXRef = useRef(false);

  // Dirty-checked React sync timer (0 Hz reconciliation when idle/paused/quiet frames)
  useEffect(() => {
    if (introActive) return;
    const intervalMs = quality === 'low' ? 50 : 33;
    const id = window.setInterval(() => {
      const hasFX = sim.hasActiveFX();
      const versionChanged = lastSceneVersionRef.current !== sim.sceneVersion;
      if (versionChanged || hasFX || hadActiveFXRef.current) {
        lastSceneVersionRef.current = sim.sceneVersion;
        hadActiveFXRef.current = hasFX;
        forceTick((n) => (n + 1) % 100000);
      }
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [introActive, quality, sim]);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // Reset intro timer cleanly whenever intro starts again
    if (introActive && !prevIntroActive.current) {
      introTimer.current = 0;
      introProgressRef.current = 0;
      introFinishedRef.current = false;
    }
    prevIntroActive.current = introActive;

    let introProgress = 1;
    if (introActive) {
      introTimer.current += dt;
      introProgress = Math.min(1, introTimer.current / INTRO_DURATION);
      introProgressRef.current = introProgress;
      if (introProgress >= 1 && !introFinishedRef.current) {
        introFinishedRef.current = true;
        onIntroComplete();
      }
    } else {
      introProgressRef.current = 1;
    }

    // Advance core simulation (pauses automatically when sim.phase !== 'active')
    if (!introActive) {
      sim.step(dt);
    }

    const cam = state.camera;
    const aspect = state.size.width / Math.max(1, state.size.height);
    // Desktop (aspect >= 1) keeps exact original FOV, height, distance, and tracking.
    // Portrait viewports widen FOV & pull back so all 7 spawn lanes ([-9.5, 9.5]) stay visible.
    const portraitFactor = aspect < 1 ? THREE.MathUtils.clamp(1 - aspect, 0, 0.65) : 0;
    const targetFov = 56 + portraitFactor * 36;
    if (cam instanceof THREE.PerspectiveCamera && Math.abs(cam.fov - targetFov) > 0.05) {
      cam.fov = targetFov;
      cam.updateProjectionMatrix();
    }

    const portraitZOffset = portraitFactor * 11.5;
    const portraitYOffset = portraitFactor * 2.2;
    const portraitTrackScale = 1 - portraitFactor * 0.55;

    if (introActive) {
      // Cinematic sweeping reveal: wide planet vista → swoops behind interceptor
      const ease = 1 - Math.pow(1 - introProgress, 3);
      const startX = -8.5 * portraitTrackScale;
      const startY = 9.8 + portraitYOffset;
      const startZ = 21.0 + portraitZOffset;
      const endX = 0;
      const endY = 4.95 + portraitYOffset;
      const endZ = 16.4 + portraitZOffset;

      cam.position.set(
        THREE.MathUtils.lerp(startX, endX, ease),
        THREE.MathUtils.lerp(startY, endY, ease),
        THREE.MathUtils.lerp(startZ, endZ, ease)
      );

      smoothLookAt.current.set(
        THREE.MathUtils.lerp(-18 * portraitTrackScale, 0, ease),
        THREE.MathUtils.lerp(11.5, 1.85, ease),
        THREE.MathUtils.lerp(-62, -22, ease)
      );
      cam.lookAt(smoothLookAt.current);
      cam.rotation.z = THREE.MathUtils.lerp(-0.11, 0, ease);
    } else {
      // Heroic elevated third-person chase camera showing 100% of player ship + unobstructed corridor
      const lockedEnemy = sim.lockedEnemyId
        ? sim.enemies.find((e) => e.id === sim.lockedEnemyId) ?? null
        : null;

      const shipTrackX = sim.playerTargetX * 0.42 * portraitTrackScale;
      const focusBiasX = lockedEnemy ? lockedEnemy.x * 0.14 * portraitTrackScale : 0;
      const desiredCamX = THREE.MathUtils.clamp(shipTrackX + focusBiasX, -4.2, 4.2);
      const desiredCamY = (sim.phase === 'idle' ? 4.95 : 4.65) + portraitYOffset;
      const desiredCamZ = (sim.phase === 'idle' ? 18.2 : 17.8) + portraitZOffset;

      const shake = sim.cameraShake * 0.36;
      const shakeX = (Math.random() - 0.5) * shake;
      const shakeY = (Math.random() - 0.5) * shake;

      const prevCamX = cam.position.x;
      if (!camSnappedRef.current) {
        // Snap immediately on first frame so portrait viewports never start zoomed in behind the HUD
        camSnappedRef.current = true;
        cam.position.set(desiredCamX, desiredCamY, desiredCamZ);
        smoothLookAt.current.set(
          THREE.MathUtils.clamp(
            sim.playerTargetX * 0.22 * portraitTrackScale +
              (lockedEnemy ? lockedEnemy.x * 0.1 * portraitTrackScale : 0),
            -3.6,
            3.6
          ),
          0.85,
          -22
        );
      } else {
        cam.position.x = THREE.MathUtils.lerp(cam.position.x, desiredCamX, Math.min(1, dt * 4.2)) + shakeX;
        cam.position.y = THREE.MathUtils.lerp(cam.position.y, desiredCamY, Math.min(1, dt * 3.8)) + shakeY;
        cam.position.z = THREE.MathUtils.lerp(cam.position.z, desiredCamZ, Math.min(1, dt * 3.2));

        const desiredLookX = THREE.MathUtils.clamp(
          sim.playerTargetX * 0.22 * portraitTrackScale +
            (lockedEnemy ? lockedEnemy.x * 0.1 * portraitTrackScale : 0),
          -3.6,
          3.6
        );
        smoothLookAt.current.x = THREE.MathUtils.lerp(smoothLookAt.current.x, desiredLookX, Math.min(1, dt * 5.0));
        smoothLookAt.current.y = THREE.MathUtils.lerp(smoothLookAt.current.y, 0.85, Math.min(1, dt * 4.0));
        smoothLookAt.current.z = -22;
      }

      cam.lookAt(smoothLookAt.current);

      // Subtle camera banking during ship turns
      const camVelX = (cam.position.x - prevCamX) / Math.max(dt, 0.001);
      const targetRoll = THREE.MathUtils.clamp(-camVelX * 0.008, -0.045, 0.045);
      smoothCamRoll.current = THREE.MathUtils.lerp(smoothCamRoll.current, targetRoll, Math.min(1, dt * 6));
      cam.rotation.z += smoothCamRoll.current;
    }

    // Project active enemy & boss 3D positions directly onto 2D HUD labels (zero React re-renders)
    const shouldShowLabels = !introActive && (sim.phase === 'active' || sim.phase === 'paused');
    const bossLabelEl = bossLabelRef?.current ?? null;
    const enemyMap = enemyLabelRefs?.current ?? null;

    if (bossLabelEl || (enemyMap && enemyMap.size > 0)) {
      const vw = state.size.width;
      const vh = state.size.height;
      const isPortraitMobile = vw <= 640;
      const isShortLandscape = vh <= 520 && vw > vh;
      const minY = isPortraitMobile ? 152 : isShortLandscape ? 104 : 78;
      const maxY = isPortraitMobile ? vh - 118 : isShortLandscape ? vh - 64 : vh - 86;
      const minX = 48;

      cam.updateMatrixWorld();
      const v = projVecRef.current;

      const projectIntoEl = (
        el: HTMLDivElement,
        wx: number,
        wy: number,
        wz: number,
        isBossLabel: boolean,
        isLocked: boolean
      ) => {
        if (!shouldShowLabels) {
          if (el.style.visibility !== 'hidden') {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
          }
          return;
        }

        v.set(wx, wy, wz).project(cam);
        const inFront = v.z >= -1 && v.z <= 1;
        const limit = isBossLabel ? 1.15 : 1.04;
        const inRange = Math.abs(v.x) <= limit && Math.abs(v.y) <= limit;

        if (!inFront || !inRange) {
          if (el.style.visibility !== 'hidden') {
            el.style.opacity = '0';
            el.style.visibility = 'hidden';
          }
          return;
        }

        const rawX = (v.x * 0.5 + 0.5) * vw;
        const rawY = (-v.y * 0.5 + 0.5) * vh;
        const padX = isBossLabel ? Math.max(72, minX) : minX;
        const clampedX = THREE.MathUtils.clamp(rawX, padX, Math.max(padX, vw - padX));
        const clampedY = THREE.MathUtils.clamp(rawY, minY, Math.max(minY, maxY));
        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        el.style.zIndex = isLocked ? '16' : isBossLabel ? '15' : '14';
        el.style.visibility = 'visible';
        el.style.opacity = '1';
      };

      let bossEntity = null;
      for (const enemy of sim.enemies) {
        if (enemy.tier === 'boss') {
          bossEntity = enemy;
        } else if (enemyMap) {
          const el = enemyMap.get(enemy.id);
          if (el) {
            const offsetY = enemy.tier === 'cruiser' ? 2.75 : 1.95;
            projectIntoEl(el, enemy.x, enemy.y + offsetY, enemy.z, false, enemy.isLocked);
          }
        }
      }

      if (bossLabelEl) {
        if (!bossEntity) {
          if (bossLabelEl.style.visibility !== 'hidden') {
            bossLabelEl.style.opacity = '0';
            bossLabelEl.style.visibility = 'hidden';
          }
        } else {
          projectIntoEl(
            bossLabelEl,
            bossEntity.x,
            bossEntity.y + 4.4,
            bossEntity.z,
            true,
            bossEntity.isLocked
          );
        }
      }
    }
  });

  return (
    <>
      <SpaceEnvironment active={sim.phase === 'active' || introActive} quality={quality} />
      <MemoPlayerShip sim={sim} introProgressRef={introProgressRef} />
      {!introActive &&
        sim.enemies.map((enemy) => <EnemyShip key={enemy.id} enemy={enemy} />)}
      {!introActive && (
        <LaserFX
          lasers={sim.lasers}
          explosions={sim.explosions}
          dyingShips={sim.dyingShips}
          quality={quality}
        />
      )}
    </>
  );
}

export function GameCanvas({
  sim,
  isActive,
  quality,
  introActive,
  bossLabelRef,
  enemyLabelRefs,
  onIntroComplete,
}: GameCanvasProps) {
  const [contextLost, setContextLost] = useState(false);

  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    const dom = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => {
      setContextLost(false);
    };
    dom.addEventListener('webglcontextlost', onLost, false);
    dom.addEventListener('webglcontextrestored', onRestored, false);
  }, []);

  if (contextLost) {
    return (
      <div
        className="arena-canvas-wrap"
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 12,
          padding: 32,
          textAlign: 'center',
          color: 'var(--text-muted)',
        }}
      >
        <AlertTriangle size={34} style={{ color: 'var(--color-warning)' }} />
        <strong style={{ color: 'var(--text-primary)' }}>Graphics Context Lost</strong>
        <p style={{ maxWidth: 420, fontSize: '0.9rem' }}>
          Your browser reset the WebGL renderer. Wait a moment or refresh the page to restore the 3D scene.
        </p>
      </div>
    );
  }

  return (
    <CanvasErrorBoundary>
      <div className="arena-canvas-wrap" aria-label="myType 3D space combat viewport">
        <Canvas
          dpr={quality === 'high' ? [1, 2] : 1}
          camera={{ position: [0, 5.25, 16.8], fov: 56, near: 0.1, far: 260 }}
          gl={{
            antialias: quality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.12,
          }}
          onCreated={handleCreated}
        >
          <SurvivalScene
            sim={sim}
            quality={quality}
            introActive={introActive}
            bossLabelRef={bossLabelRef}
            enemyLabelRefs={enemyLabelRefs}
            onIntroComplete={onIntroComplete}
          />
        </Canvas>
        {isActive && <div className="arena-vignette" aria-hidden="true" />}
      </div>
    </CanvasErrorBoundary>
  );
}
