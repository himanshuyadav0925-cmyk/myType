import { motion } from 'framer-motion';

export function SpaceshipHeroVisual() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 18 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
      style={{
        position: 'relative',
        width: '100%',
        maxWidth: 540,
        aspectRatio: '1.12 / 1',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Ambient Halo */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: '12%',
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(115, 87, 255, 0.32) 0%, rgba(0, 217, 255, 0.14) 44%, transparent 72%)',
          filter: 'blur(26px)',
        }}
      />

      {/* Orbital Target Rings */}
      <svg
        viewBox="0 0 520 460"
        fill="none"
        role="img"
        aria-label="Futuristic myType interceptor starfighter illustration with targeting HUD"
        style={{ width: '100%', height: '100%', position: 'relative', zIndex: 1 }}
      >
        <defs>
          <linearGradient id="shipBody" x1="260" y1="68" x2="260" y2="338" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F7FF" />
            <stop offset="40%" stopColor="#CBD5E1" />
            <stop offset="75%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="wingLeft" x1="78" y1="240" x2="245" y2="270" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7357FF" />
            <stop offset="45%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="wingRight" x1="442" y1="240" x2="275" y2="270" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="45%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
          <linearGradient id="edgeGlow" x1="70" y1="160" x2="450" y2="320" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7357FF" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#00D9FF" />
          </linearGradient>
          <linearGradient id="canopyGrad" x1="260" y1="140" x2="260" y2="232" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="55%" stopColor="#3B82F6" />
            <stop offset="100%" stopColor="#1E1B4B" />
          </linearGradient>
          <linearGradient id="laserBeam" x1="260" y1="16" x2="260" y2="112" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00D9FF" stopOpacity="0" />
            <stop offset="70%" stopColor="#00D9FF" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#F5F7FF" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="thrusterCore" x1="260" y1="330" x2="260" y2="424" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F5F7FF" />
            <stop offset="28%" stopColor="#00D9FF" />
            <stop offset="68%" stopColor="#7357FF" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#7357FF" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hudGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#00D9FF" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#080B16" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Background HUD Radar */}
        <circle cx="260" cy="238" r="190" fill="url(#hudGlow)" />
        <circle
          cx="260"
          cy="238"
          r="176"
          stroke="rgba(115, 87, 255, 0.28)"
          strokeWidth="1"
          strokeDasharray="6 10"
        />
        <circle
          cx="260"
          cy="238"
          r="142"
          stroke="rgba(0, 217, 255, 0.22)"
          strokeWidth="1"
        />
        <ellipse
          cx="260"
          cy="248"
          rx="222"
          ry="74"
          stroke="rgba(148, 163, 184, 0.16)"
          strokeWidth="1"
          transform="rotate(-12 260 248)"
        />

        {/* HUD Ticks */}
        <path d="M98 118H124M104 118V134" stroke="#7357FF" strokeOpacity="0.65" strokeWidth="1.5" />
        <path d="M422 118H396M416 118V134" stroke="#00D9FF" strokeOpacity="0.65" strokeWidth="1.5" />
        <path d="M98 360H124M104 360V344" stroke="#00D9FF" strokeOpacity="0.55" strokeWidth="1.5" />
        <path d="M422 360H396M416 360V344" stroke="#7357FF" strokeOpacity="0.55" strokeWidth="1.5" />

        {/* Laser Targeting Lock */}
        <g>
          <rect x="198" y="22" width="124" height="28" rx="6" fill="rgba(13,20,36,0.85)" stroke="rgba(0,217,255,0.45)" />
          <text
            x="260"
            y="40"
            textAnchor="middle"
            fill="#E0F2FE"
            fontFamily="JetBrains Mono, monospace"
            fontSize="12"
            fontWeight="600"
            letterSpacing="0.16em"
          >
            TARGET LOCK
          </text>
          <line x1="260" y1="54" x2="260" y2="108" stroke="url(#laserBeam)" strokeWidth="3" strokeLinecap="round" />
          <circle cx="260" cy="54" r="3" fill="#00D9FF" />
        </g>

        {/* Starfighter Group */}
        <g style={{ animation: 'floatY 4.8s ease-in-out infinite' }}>
          {/* Thruster Plumes */}
          <polygon points="242,326 260,420 278,326" fill="url(#thrusterCore)" />
          <polygon points="184,310 194,368 204,310" fill="url(#thrusterCore)" opacity="0.72" />
          <polygon points="316,310 326,368 336,310" fill="url(#thrusterCore)" opacity="0.72" />

          {/* Swept Wings */}
          <polygon
            points="232,190 92,272 78,298 156,288 188,314 234,296"
            fill="url(#wingLeft)"
            stroke="url(#edgeGlow)"
            strokeWidth="1.5"
          />
          <polygon
            points="288,190 428,272 442,298 364,288 332,314 286,296"
            fill="url(#wingRight)"
            stroke="url(#edgeGlow)"
            strokeWidth="1.5"
          />

          {/* Wing Cannons */}
          <rect x="132" y="218" width="6" height="44" rx="3" fill="#94A3B8" />
          <rect x="382" y="218" width="6" height="44" rx="3" fill="#94A3B8" />
          <circle cx="135" cy="216" r="3" fill="#7357FF" />
          <circle cx="385" cy="216" r="3" fill="#00D9FF" />

          {/* Secondary Tail Fins */}
          <polygon points="222,290 196,332 232,316" fill="#1E293B" stroke="#7357FF" strokeWidth="1" />
          <polygon points="298,290 324,332 288,316" fill="#1E293B" stroke="#00D9FF" strokeWidth="1" />

          {/* Central Fuselage */}
          <polygon
            points="260,78 294,186 286,322 260,340 234,322 226,186"
            fill="url(#shipBody)"
            stroke="rgba(245,247,255,0.45)"
            strokeWidth="1.2"
          />

          {/* Nose Accent */}
          <polygon points="260,86 270,136 260,150 250,136" fill="#00D9FF" fillOpacity="0.9" />

          {/* Cockpit Canopy */}
          <polygon
            points="260,148 276,186 270,228 260,238 250,228 244,186"
            fill="url(#canopyGrad)"
            stroke="#67E8F9"
            strokeWidth="1.2"
          />
          <line x1="252" y1="168" x2="256" y2="216" stroke="rgba(245,247,255,0.5)" strokeWidth="2" strokeLinecap="round" />

          {/* Wing Energy Conduits */}
          <line x1="112" y1="276" x2="216" y2="232" stroke="#A78BFA" strokeWidth="2" strokeLinecap="round" />
          <line x1="408" y1="276" x2="304" y2="232" stroke="#00D9FF" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Minimal Floating Telemetry Callouts */}
        <g>
          <rect x="26" y="198" width="108" height="44" rx="10" fill="rgba(17,27,50,0.82)" stroke="rgba(115,87,255,0.36)" />
          <text x="40" y="216" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="9">
            VELOCITY
          </text>
          <text x="40" y="233" fill="#F5F7FF" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">
            124 WPM
          </text>
        </g>
        <g>
          <rect x="386" y="274" width="108" height="44" rx="10" fill="rgba(17,27,50,0.82)" stroke="rgba(0,217,255,0.34)" />
          <text x="400" y="292" fill="#94A3B8" fontFamily="JetBrains Mono, monospace" fontSize="9">
            ACCURACY
          </text>
          <text x="400" y="309" fill="#67E8F9" fontFamily="JetBrains Mono, monospace" fontSize="13" fontWeight="700">
            98.4%
          </text>
        </g>
      </svg>
    </motion.div>
  );
}
