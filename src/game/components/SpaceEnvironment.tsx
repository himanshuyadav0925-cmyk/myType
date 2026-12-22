import { memo, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer, Stars } from '@react-three/drei';
import * as THREE from 'three';

export type GraphicsQuality = 'high' | 'low';

interface SpaceEnvironmentProps {
  active: boolean;
  quality: GraphicsQuality;
}

/** Soft circular glowing dot texture so Points never render as ugly squares. */
function createGlowDotTexture(size = 64): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255, 255, 255, 1)');
  g.addColorStop(0.28, 'rgba(224, 242, 254, 0.85)');
  g.addColorStop(0.62, 'rgba(103, 232, 249, 0.25)');
  g.addColorStop(1, 'rgba(8, 11, 22, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** High-detail banded gas-giant texture with subtle shading & storm swirls. */
function createPlanetTexture(
  palette: [string, string, string, string, string],
  seedOffset: number,
  width = 1024,
  height = 512
): THREE.CanvasTexture {
  const scale = width / 1024;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const baseGrad = ctx.createLinearGradient(0, 0, 0, height);
  baseGrad.addColorStop(0, palette[0]);
  baseGrad.addColorStop(0.2, palette[1]);
  baseGrad.addColorStop(0.45, palette[2]);
  baseGrad.addColorStop(0.68, palette[3]);
  baseGrad.addColorStop(0.88, palette[1]);
  baseGrad.addColorStop(1, palette[4]);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, width, height);

  // Soft wavy atmospheric bands
  const bandCount = Math.round(64 * scale);
  const stepX = Math.max(32, Math.round(64 * scale));
  for (let i = 0; i < bandCount; i += 1) {
    const y = (i / bandCount) * height;
    const h = (4 + ((i * 7 + seedOffset * 5) % 14)) * scale;
    const alpha = 0.04 + ((i * 13) % 8) * 0.014;
    ctx.fillStyle =
      i % 5 === 0
        ? `rgba(0, 217, 255, ${alpha * 1.1})`
        : i % 3 === 0
        ? `rgba(139, 92, 246, ${alpha * 1.2})`
        : `rgba(241, 245, 249, ${alpha * 0.5})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= width; x += stepX) {
      const wave = Math.sin((x / width) * Math.PI * 4 + i * 0.6 + seedOffset) * 5 * scale;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(width, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  // Smooth cyclone storms
  for (let i = 0; i < 6; i += 1) {
    const cx = ((i * 167 + seedOffset * 71) % 1024) * scale;
    const cy = (96 + ((i * 59) % 300)) * scale;
    const rx = (44 + (i % 3) * 26) * scale;
    const ry = (12 + (i % 2) * 9) * scale;
    const g = ctx.createRadialGradient(cx, cy, Math.max(2, 4 * scale), cx, cy, rx);
    g.addColorStop(0, 'rgba(0, 217, 255, 0.3)');
    g.addColorStop(0.5, 'rgba(115, 87, 255, 0.16)');
    g.addColorStop(1, 'rgba(8, 11, 22, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Rich multi-band translucent Saturn-style planetary ring texture. */
function createRingTexture(size = 512): THREE.CanvasTexture {
  const height = size <= 256 ? 16 : 32;
  const scale = size / 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, 'rgba(115, 87, 255, 0)');
  grad.addColorStop(0.08, 'rgba(139, 92, 246, 0.48)');
  grad.addColorStop(0.22, 'rgba(196, 181, 253, 0.65)');
  grad.addColorStop(0.32, 'rgba(0, 217, 255, 0.42)');
  grad.addColorStop(0.39, 'rgba(8, 11, 22, 0.04)'); // Cassini-style gap
  grad.addColorStop(0.45, 'rgba(8, 11, 22, 0.04)');
  grad.addColorStop(0.52, 'rgba(226, 232, 240, 0.72)');
  grad.addColorStop(0.66, 'rgba(0, 217, 255, 0.56)');
  grad.addColorStop(0.82, 'rgba(115, 87, 255, 0.42)');
  grad.addColorStop(0.95, 'rgba(0, 217, 255, 0.14)');
  grad.addColorStop(1, 'rgba(0, 217, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, height);

  // Fine concentric micro-ringlets
  const step = Math.max(4, Math.round(6 * scale));
  for (let x = Math.round(30 * scale); x < size - Math.round(20 * scale); x += step) {
    if (x > 195 * scale && x < 235 * scale) continue;
    ctx.fillStyle = x % (step * 2) === 0 ? 'rgba(255,255,255,0.12)' : 'rgba(8,11,22,0.16)';
    ctx.fillRect(x, 0, Math.max(1, Math.round(2 * scale)), height);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Rich layered nebula cloud texture. */
function createNebulaTexture(
  coreColor: string,
  midColor: string,
  edgeColor: string,
  size = 512
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    Math.max(4, size * 0.023),
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, coreColor);
  grad.addColorStop(0.36, midColor);
  grad.addColorStop(0.7, edgeColor);
  grad.addColorStop(1, 'rgba(8, 11, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const puffs = [
    [0.3, 0.4, 0.28],
    [0.7, 0.56, 0.26],
    [0.52, 0.28, 0.22],
    [0.44, 0.68, 0.24],
    [0.64, 0.34, 0.2],
  ];
  for (const [px, py, pr] of puffs) {
    const pg = ctx.createRadialGradient(
      px * size,
      py * size,
      Math.max(2, size * 0.008),
      px * size,
      py * size,
      pr * size
    );
    pg.addColorStop(0, coreColor);
    pg.addColorStop(0.55, midColor);
    pg.addColorStop(1, 'rgba(8, 11, 22, 0)');
    ctx.fillStyle = pg;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface AsteroidData {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  spinX: number;
  spinY: number;
  speed: number;
}

// GPU-wrapped warp dust shader (eliminates per-frame CPU loop & buffer upload)
const DUST_VERTEX = /* glsl */ `
  uniform float uOffset;
  uniform float uPointSize;
  uniform float uPixelRatio;
  void main() {
    vec3 p = position;
    p.z = mod(p.z + uOffset + 76.0, 94.0) - 76.0;
    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = clamp((uPointSize * uPixelRatio * 90.0) / max(-mvPos.z, 1.0), 1.5, 18.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const DUST_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float alpha = pow(1.0 - dist * 2.0, 1.8) * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`;

// Soft outer atmospheric Fresnel glow (no hard cartoon edge!)
const ATMOSPHERE_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const ATMOSPHERE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    float ndv = max(dot(-vNormal, vViewDir), 0.0);
    float glow = pow(ndv, 3.6) * uIntensity;
    gl_FragColor = vec4(uColor, glow);
  }
`;

function DistantSpaceStation({
  position,
  scale = 1,
  rotationZ = 0,
}: {
  position: [number, number, number];
  scale?: number;
  rotationZ?: number;
}) {
  const outerRingRef = useRef<THREE.Group | null>(null);
  const innerRingRef = useRef<THREE.Mesh | null>(null);
  const beaconRef = useRef<THREE.Mesh | null>(null);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (outerRingRef.current) outerRingRef.current.rotation.z += dt * 0.1;
    if (innerRingRef.current) innerRingRef.current.rotation.z -= dt * 0.18;
    if (beaconRef.current) {
      const mat = beaconRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.55 + Math.sin(state.clock.elapsedTime * 3.8) * 0.4;
    }
  });

  return (
    <group position={position} scale={scale} rotation={[0.18, -0.45, rotationZ]}>
      {/* Central Armored Command Spire */}
      <mesh>
        <cylinderGeometry args={[0.72, 1.12, 22, 8]} />
        <meshStandardMaterial
          color="#2C3A5A"
          metalness={0.86}
          roughness={0.28}
          emissive="#0D1424"
          emissiveIntensity={0.4}
          fog={false}
        />
      </mesh>
      {/* Upper Command Citadel */}
      <mesh position={[0, 6.2, 0]}>
        <cylinderGeometry args={[1.65, 2.2, 2.4, 8]} />
        <meshStandardMaterial
          color="#3A4A6E"
          metalness={0.85}
          roughness={0.26}
          fog={false}
        />
      </mesh>
      {/* Illuminated Command Deck Strips */}
      <mesh position={[0, 6.4, 1.85]}>
        <boxGeometry args={[2.2, 0.22, 0.08]} />
        <meshBasicMaterial color="#00D9FF" fog={false} />
      </mesh>
      <mesh position={[0, 5.7, 1.98]}>
        <boxGeometry args={[1.6, 0.12, 0.08]} />
        <meshBasicMaterial color="#A78BFA" fog={false} />
      </mesh>
      {/* Mid Reactor Collar */}
      <mesh position={[0, -3.5, 0]}>
        <cylinderGeometry args={[2.1, 1.45, 2.6, 8]} />
        <meshStandardMaterial color="#253352" metalness={0.84} roughness={0.3} fog={false} />
      </mesh>
      <mesh position={[0, -3.5, 1.78]}>
        <boxGeometry args={[1.6, 0.18, 0.08]} />
        <meshBasicMaterial color="#FF2D55" fog={false} />
      </mesh>
      {/* Sleek Rotating Habitat Ring + Lights */}
      <group ref={outerRingRef} position={[0, 1.4, 0]} rotation={[Math.PI / 2.2, 0, 0]}>
        <mesh>
          <torusGeometry args={[8.8, 0.42, 10, 52]} />
          <meshStandardMaterial
            color="#36466B"
            emissive="#1E1B4B"
            emissiveIntensity={0.4}
            metalness={0.88}
            roughness={0.24}
            fog={false}
          />
        </mesh>
        <mesh>
          <torusGeometry args={[8.8, 0.09, 6, 52]} />
          <meshBasicMaterial color="#00D9FF" transparent opacity={0.75} fog={false} />
        </mesh>
        {/* 4 Structural Truss Spokes */}
        <mesh>
          <boxGeometry args={[17.4, 0.28, 0.34]} />
          <meshStandardMaterial color="#2A3959" metalness={0.86} roughness={0.28} fog={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.28, 17.4, 0.34]} />
          <meshStandardMaterial color="#2A3959" metalness={0.86} roughness={0.28} fog={false} />
        </mesh>
        {/* Docking Lights */}
        {Array.from({ length: 8 }, (_, i) => {
          const ang = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(ang) * 9.28, Math.sin(ang) * 9.28, 0]}>
              <sphereGeometry args={[0.16, 8, 8]} />
              <meshBasicMaterial color={i % 2 === 0 ? '#00D9FF' : '#A78BFA'} fog={false} />
            </mesh>
          );
        })}
      </group>
      {/* Inner Gyro Ring */}
      <mesh ref={innerRingRef} position={[0, 1.4, 0]} rotation={[Math.PI / 2.2, 0, 0]}>
        <torusGeometry args={[5.2, 0.14, 8, 36]} />
        <meshBasicMaterial color="#8B5CF6" transparent opacity={0.72} fog={false} />
      </mesh>
      {/* Pulsing Red Antenna Beacon */}
      <mesh ref={beaconRef} position={[0, 11.4, 0]}>
        <sphereGeometry args={[0.45, 10, 10]} />
        <meshBasicMaterial color="#FF2D55" transparent opacity={0.9} fog={false} />
      </mesh>
    </group>
  );
}

export const SpaceEnvironment = memo(function SpaceEnvironment({
  active,
  quality,
}: SpaceEnvironmentProps) {
  const isHigh = quality === 'high';
  const dustShaderRef = useRef<THREE.ShaderMaterial | null>(null);
  const dustOffsetRef = useRef(0);
  const nebulaParticlesRef = useRef<THREE.Points | null>(null);
  const laneMarkersRef = useRef<THREE.Group | null>(null);
  const planetRef = useRef<THREE.Mesh | null>(null);
  const moonRef = useRef<THREE.Mesh | null>(null);
  const asteroidMeshRef = useRef<THREE.InstancedMesh | null>(null);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  const textures = useMemo(() => {
    const dotSize = isHigh ? 64 : 32;
    const planetW = isHigh ? 1024 : 512;
    const planetH = isHigh ? 512 : 256;
    const ringSize = isHigh ? 512 : 256;
    const nebulaSize = isHigh ? 512 : 256;

    const glowDot = createGlowDotTexture(dotSize);
    const primaryPlanet = createPlanetTexture(
      ['#15193B', '#2C2A72', '#5234A8', '#22477A', '#0C1226'],
      1,
      planetW,
      planetH
    );
    const secondaryMoon = createPlanetTexture(
      ['#0E1A30', '#1B3A5C', '#2E6287', '#1D3354', '#0A1020'],
      5,
      planetW,
      planetH
    );
    const ringTex = createRingTexture(ringSize);
    const purpleNebula = createNebulaTexture(
      'rgba(139, 92, 246, 0.44)',
      'rgba(115, 87, 255, 0.22)',
      'rgba(46, 26, 112, 0.06)',
      nebulaSize
    );
    const cyanNebula = createNebulaTexture(
      'rgba(0, 217, 255, 0.34)',
      'rgba(14, 116, 144, 0.16)',
      'rgba(8, 51, 68, 0.04)',
      nebulaSize
    );
    const magentaNebula = isHigh
      ? createNebulaTexture(
          'rgba(217, 70, 239, 0.28)',
          'rgba(115, 87, 255, 0.16)',
          'rgba(59, 7, 100, 0.04)',
          nebulaSize
        )
      : null;
    return {
      glowDot,
      primaryPlanet,
      secondaryMoon,
      ringTex,
      purpleNebula,
      cyanNebula,
      magentaNebula,
    };
  }, [isHigh]);

  useEffect(() => {
    return () => {
      Object.values(textures).forEach((t) => t?.dispose());
    };
  }, [textures]);

  const atmosphereUniforms = useMemo(
    () => ({
      primary: {
        uColor: { value: new THREE.Color('#38BDF8') },
        uIntensity: { value: 0.72 },
      },
      secondary: {
        uColor: { value: new THREE.Color('#8B5CF6') },
        uIntensity: { value: 0.65 },
      },
    }),
    []
  );

  const asteroidGeometry = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(1, 0);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const n = 0.74 + Math.abs(Math.sin(x * 3.1 + y * 2.7 + z * 1.9)) * 0.44;
      pos.setXYZ(i, x * n, y * n * 0.82, z * n);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  useEffect(() => {
    return () => {
      asteroidGeometry.dispose();
    };
  }, [asteroidGeometry]);

  const asteroids = useMemo<AsteroidData[]>(() => {
    const count = isHigh ? 68 : 18;
    return Array.from({ length: count }, (_, i) => {
      const side = i % 2 === 0 ? -1 : 1;
      return {
        x: side * (16.5 + Math.random() * 32),
        y: -7 + Math.random() * 24,
        z: -Math.random() * 98 + 10,
        scale: 0.4 + Math.random() * 1.45,
        rotX: Math.random() * Math.PI * 2,
        rotY: Math.random() * Math.PI * 2,
        spinX: (Math.random() - 0.5) * 0.6,
        spinY: (Math.random() - 0.5) * 0.7,
        speed: 4.5 + Math.random() * 5.8,
      };
    });
  }, [isHigh]);

  const dustUniforms = useMemo(
    () => ({
      uOffset: { value: 0 },
      uPointSize: { value: isHigh ? 0.42 : 0.34 },
      uPixelRatio: { value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1 },
      uColor: { value: new THREE.Color('#67E8F9') },
      uOpacity: { value: 0.72 },
    }),
    [isHigh]
  );

  const dustPositions = useMemo(() => {
    const count = isHigh ? 360 : 90;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 62;
      positions[i * 3 + 1] = Math.random() * 20 - 4;
      positions[i * 3 + 2] = -Math.random() * 94 + 18;
    }
    return positions;
  }, [isHigh]);

  const nebulaPoints = useMemo(() => {
    const count = isHigh ? 140 : 28;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 110;
      positions[i * 3 + 1] = Math.random() * 38 - 6;
      positions[i * 3 + 2] = -40 - Math.random() * 75;
    }
    return positions;
  }, [isHigh]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const speedFactor = active ? 1 : 0.32;

    if (planetRef.current) planetRef.current.rotation.y += dt * 0.025;
    if (moonRef.current) moonRef.current.rotation.y -= dt * 0.04;

    if (dustShaderRef.current) {
      dustOffsetRef.current = (dustOffsetRef.current + dt * 24 * speedFactor) % 94;
      dustShaderRef.current.uniforms.uOffset.value = dustOffsetRef.current;
    }

    if (nebulaParticlesRef.current) {
      nebulaParticlesRef.current.rotation.z += dt * 0.009 * speedFactor;
    }

    if (laneMarkersRef.current) {
      laneMarkersRef.current.position.z =
        (laneMarkersRef.current.position.z + dt * 15 * speedFactor) % 10;
    }

    const mesh = asteroidMeshRef.current;
    if (mesh) {
      for (let i = 0; i < asteroids.length; i += 1) {
        const a = asteroids[i];
        a.z += dt * a.speed * speedFactor;
        if (a.z > 18) a.z = -88 - Math.random() * 14;
        a.rotX += dt * a.spinX;
        a.rotY += dt * a.spinY;
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(a.rotX, a.rotY, 0);
        dummy.scale.setScalar(a.scale);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <>
      <color attach="background" args={['#060914']} />
      <fog attach="fog" args={['#060914', 68, 210]} />

      {/* Local Procedural IBL Reflections for gleaming metallic ships */}
      <Environment resolution={isHigh ? 128 : 64} frames={1} environmentIntensity={1.05}>
        <Lightformer
          form="ring"
          intensity={2.6}
          color="#E0E7FF"
          position={[0, 12, 6]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={18}
        />
        <Lightformer
          form="rect"
          intensity={3.4}
          color="#00D9FF"
          position={[14, 5, -4]}
          rotation={[0, -Math.PI / 2, 0]}
          scale={[18, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3.2}
          color="#8B5CF6"
          position={[-14, 6, -4]}
          rotation={[0, Math.PI / 2, 0]}
          scale={[18, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          color="#F5F7FF"
          position={[0, 10, 14]}
          rotation={[0, Math.PI, 0]}
          scale={[14, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.0}
          color="#1E293B"
          position={[0, -8, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[24, 24, 1]}
        />
      </Environment>

      {/* Cinematic Three-Point + Colored Rim Rig */}
      <hemisphereLight args={['#A5B4FC', '#172554', 0.9]} />
      <directionalLight position={[18, 24, 18]} intensity={2.4} color="#F8FAFC" />
      <directionalLight position={[-20, 10, -24]} intensity={1.55} color="#8B5CF6" />
      <directionalLight position={[24, 6, -28]} intensity={1.45} color="#00D9FF" />

      {/* Crisp Deep Starfield */}
      <Stars
        radius={140}
        depth={65}
        count={isHigh ? 4800 : 1400}
        factor={3.6}
        saturation={0.35}
        fade
        speed={active ? 0.55 : 0.2}
      />

      {/* Rich Layered Cyberpunk Nebula Clouds */}
      <mesh position={[-36, 18, -118]}>
        <planeGeometry args={[110, 74]} />
        <meshBasicMaterial
          map={textures.purpleNebula}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      <mesh position={[38, 14, -122]}>
        <planeGeometry args={[104, 68]} />
        <meshBasicMaterial
          map={textures.cyanNebula}
          transparent
          opacity={0.62}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          fog={false}
        />
      </mesh>
      {isHigh && textures.magentaNebula && (
        <mesh position={[0, 22, -132]}>
          <planeGeometry args={[128, 60]} />
          <meshBasicMaterial
            map={textures.magentaNebula}
            transparent
            opacity={0.48}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      )}

      {/* Massive Ringed Gas Giant (Framed Upper-Left, tilted dramatic rings, soft atmospheric halo!) */}
      <group position={[-38, 18, -98]} rotation={[0.38, 0.22, -0.32]}>
        <mesh ref={planetRef}>
          <sphereGeometry args={[17, isHigh ? 52 : 32, isHigh ? 38 : 24]} />
          <meshStandardMaterial
            map={textures.primaryPlanet}
            roughness={0.8}
            metalness={0.04}
            emissive="#19163A"
            emissiveIntensity={0.48}
            fog={false}
          />
        </mesh>
        {/* Soft Volumetric Atmosphere Shell (no hard cartoon rim!) */}
        <mesh scale={1.18}>
          <sphereGeometry args={[17, isHigh ? 36 : 24, isHigh ? 26 : 18]} />
          <shaderMaterial
            vertexShader={ATMOSPHERE_VERTEX}
            fragmentShader={ATMOSPHERE_FRAGMENT}
            uniforms={atmosphereUniforms.primary}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.BackSide}
            fog={false}
          />
        </mesh>
        {/* Tilted Saturn-style Ring System clearly visible sweeping across space */}
        <mesh rotation={[Math.PI / 2.65, 0.14, -0.18]}>
          <ringGeometry args={[20.5, 36.0, isHigh ? 96 : 48]} />
          <meshBasicMaterial
            map={textures.ringTex}
            side={THREE.DoubleSide}
            transparent
            opacity={0.88}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </group>

      {/* Distant Ice Moon (Clean Upper-Right — completely separated from orbital station) */}
      <group position={[66, 26, -124]}>
        <mesh ref={moonRef}>
          <sphereGeometry args={[6.2, isHigh ? 32 : 20, isHigh ? 24 : 14]} />
          <meshStandardMaterial
            map={textures.secondaryMoon}
            roughness={0.84}
            metalness={0.06}
            emissive="#0A1F38"
            emissiveIntensity={0.45}
            fog={false}
          />
        </mesh>
        <mesh scale={1.2}>
          <sphereGeometry args={[6.2, isHigh ? 24 : 16, isHigh ? 18 : 12]} />
          <shaderMaterial
            vertexShader={ATMOSPHERE_VERTEX}
            fragmentShader={ATMOSPHERE_FRAGMENT}
            uniforms={atmosphereUniforms.secondary}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.BackSide}
            fog={false}
          />
        </mesh>
      </group>

      {/* Sleek Distant Orbital Space Stations (Well-separated flanks, clear center!) */}
      <DistantSpaceStation position={[36, 6, -82]} scale={1.08} rotationZ={0.12} />
      {isHigh && (
        <DistantSpaceStation position={[-52, -3, -96]} scale={0.78} rotationZ={-0.16} />
      )}

      {/* Soft Glowing Circular Nebula Motes (NO ugly white squares!) */}
      <points ref={nebulaParticlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[nebulaPoints, 3]} />
        </bufferGeometry>
        <pointsMaterial
          map={textures.glowDot}
          color="#C4B5FD"
          size={1.2}
          transparent
          opacity={0.5}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          fog={false}
        />
      </points>

      {/* Soft Glowing Warp-Speed Dust Particles (GPU-wrapped, zero per-frame buffer upload) */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[dustPositions, 3]} />
        </bufferGeometry>
        <shaderMaterial
          ref={dustShaderRef}
          vertexShader={DUST_VERTEX}
          fragmentShader={DUST_FRAGMENT}
          uniforms={dustUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Instanced Rocky Asteroid Formations (Outer Flanks Only) */}
      <instancedMesh
        ref={asteroidMeshRef}
        args={[asteroidGeometry, undefined, asteroids.length]}
        frustumCulled={false}
      >
        <meshStandardMaterial
          color="#475569"
          roughness={0.82}
          metalness={0.32}
          emissive="#111B32"
          emissiveIntensity={0.28}
        />
      </instancedMesh>

      {/* Sleek Subtle Corridor Speed Guides */}
      <group ref={laneMarkersRef} position={[0, -4.1, 0]}>
        {Array.from({ length: 10 }, (_, idx) => {
          const zPos = 10 - idx * 10;
          return (
            <group key={idx} position={[0, 0, zPos]}>
              <mesh position={[-13.5, 0, 0]}>
                <boxGeometry args={[0.14, 0.05, 2.4]} />
                <meshBasicMaterial color="#7357FF" transparent opacity={0.36} />
              </mesh>
              <mesh position={[13.5, 0, 0]}>
                <boxGeometry args={[0.14, 0.05, 2.4]} />
                <meshBasicMaterial color="#00D9FF" transparent opacity={0.36} />
              </mesh>
            </group>
          );
        })}
      </group>
    </>
  );
});
