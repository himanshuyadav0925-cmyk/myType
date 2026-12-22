import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Box,
  Code2,
  Cpu,
  Crosshair,
  Database,
  Keyboard,
  Layers,
  Monitor,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Swords,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo, StarfieldCanvas } from '@/components/common';
import { Footer, Navbar } from '@/components/layout';
import { Button } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { BRAND } from '@/utils';
import './LandingPage.css';

type ShowcaseId = 'combat' | 'boss' | 'mobile';

interface ShowcaseShot {
  id: ShowcaseId;
  label: string;
  eyebrow: string;
  title: string;
  caption: string;
  src: string;
  alt: string;
  portrait?: boolean;
  icon: typeof Monitor;
}

const SHOWCASE_SHOTS: ShowcaseShot[] = [
  {
    id: 'combat',
    label: 'Wave Combat',
    eyebrow: 'WAVE 3 // FX+ RENDERING',
    title: 'Real-Time 3D Typing Combat',
    caption:
      'In-engine capture of Survival Mode showing twin plasma lasers, particle bursts, locked word targeting, live WPM/accuracy telemetry, objectives, and radar.',
    src: '/screenshots/survival-combat.png',
    alt: 'myType Wave 3 3D gameplay showing the player interceptor firing a cyan laser at an enemy near the Obsidian Dreadnought boss',
    icon: Monitor,
  },
  {
    id: 'boss',
    label: 'Boss Encounter',
    eyebrow: 'WAVE 6 // DREADNOUGHT CLASS',
    title: 'Crimson Valkyrie Encounter',
    caption:
      'In-engine capture of a Wave 6 Dreadnought encounter with four armor pips, dedicated boss health bar, warning HUD, and projected 2D word tags.',
    src: '/screenshots/boss-encounter.png',
    alt: 'myType Wave 6 Crimson Valkyrie boss encounter showing four armor pips and the projected warship word label',
    icon: Swords,
  },
  {
    id: 'mobile',
    label: 'Mobile Layout',
    eyebrow: 'PORTRAIT // TOUCH READY',
    title: 'Responsive Portrait Gameplay',
    caption:
      'In-engine capture at 390×844 demonstrating portrait-aware camera framing, projected enemy word labels, compact HUD rails, and Clear Lock / Switch Target touch buttons.',
    src: '/screenshots/mobile-survival.png',
    alt: 'myType mobile portrait gameplay screenshot showing compact HUD, radar, touch target buttons, and projected enemy word labels',
    icon: Smartphone,
    portrait: true,
  },
];

const TECH_STACK = [
  {
    name: 'React 19',
    role: 'UI & HUD Layer',
    description: 'Modular components powering the landing experience, pilot dashboard, and low-overhead tactical HUD.',
    icon: Layers,
    accent: 'blue',
  },
  {
    name: 'TypeScript',
    role: 'Strict Type Safety',
    description: 'End-to-end contracts spanning authentication, simulation state, Supabase RPC responses, and UI props.',
    icon: Code2,
    accent: 'purple',
  },
  {
    name: 'Three.js',
    role: '3D Engine & Shaders',
    description: 'Procedural player interceptor, enemy fleets, ringed planets, orbital stations, laser beams, and GPU dust shaders.',
    icon: Box,
    accent: 'blue',
  },
  {
    name: 'React Three Fiber',
    role: 'WebGL Scene Graph',
    description: 'Declarative 3D scene management paired with imperative frame-loop updates and projected 2D DOM labels.',
    icon: Cpu,
    accent: 'purple',
  },
  {
    name: 'Supabase',
    role: 'Auth, Postgres & RLS',
    description: 'Email authentication, Row Level Security policies, public leaderboard views, and atomic XP progression RPCs.',
    icon: Database,
    accent: 'blue',
  },
] as const;

const ROADMAP_MODES = [
  { name: 'Survival Mode', status: 'LIVE NOW', tone: 'blue' },
  { name: 'Campaign Mode', status: 'PLANNED', tone: 'neutral' },
  { name: 'Time Attack', status: 'PLANNED', tone: 'neutral' },
  { name: 'Standalone Boss Battles', status: 'PLANNED', tone: 'neutral' },
] as const;

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export default function LandingPage() {
  usePageTitle('Type Fast. Aim Smart. Conquer Space.');
  const navigate = useNavigate();
  const { user } = useAuth();
  const [activeShotId, setActiveShotId] = useState<ShowcaseId>('combat');

  const activeShot =
    SHOWCASE_SHOTS.find((shot) => shot.id === activeShotId) ?? SHOWCASE_SHOTS[0];

  const handlePlayNow = () => {
    navigate(user ? '/dashboard/play' : '/signup');
  };

  return (
    <div className="landing-page">
      <Navbar />

      <main>
        {/* 1. HERO SECTION */}
        <section className="hero">
          <StarfieldCanvas density={110} />
          <div className="hero-grid-overlay" aria-hidden="true" />
          <div className="hero-glow-purple" aria-hidden="true" />
          <div className="hero-glow-blue" aria-hidden="true" />

          <div className="container hero-layout">
            <motion.div
              className="hero-copy"
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.72, ease: EASE_OUT }}
            >
              <div className="hero-brand-lockup">
                <BrandLogo variant="concept01" size="sm" showWordmark={false} />
                <span className="hero-tagline">
                  <Sparkles size={12} />
                  {BRAND.tagline}
                </span>
              </div>

              <h1 className="hero-title">
                YOUR KEYBOARD.
                <br />
                <span className="gradient-text">YOUR WEAPON.</span>
              </h1>

              <p className="hero-subtitle">
                A browser-based 3D space typing shooter. Lock hostile ships by word signature, fire
                plasma salvos on every keystroke, survive Dreadnought waves, and climb a verified
                leaderboard.
              </p>

              <div className="hero-ctas">
                <Button size="lg" leftIcon={<Play size={17} />} onClick={handlePlayNow}>
                  PLAY NOW
                </Button>
                <a href="#preview" className="btn btn-secondary btn-lg">
                  EXPLORE GAMEPLAY
                  <ArrowRight size={17} />
                </a>
              </div>

              <div className="hero-pillars" aria-label="Core game capabilities">
                <div className="hero-pillar">
                  <Crosshair size={15} />
                  <span>Survival Mode Live</span>
                </div>
                <div className="hero-pillar">
                  <Swords size={15} />
                  <span>Dreadnought Boss Waves</span>
                </div>
                <div className="hero-pillar">
                  <ShieldCheck size={15} />
                  <span>Server-Verified XP</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="hero-visual"
              initial={{ opacity: 0, y: 26, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.85, delay: 0.12, ease: EASE_OUT }}
            >
              <div className="hero-frame">
                <div className="hero-frame-bar" aria-hidden="true">
                  <span className="hero-frame-dot" />
                  <span className="hero-frame-dot" />
                  <span className="hero-frame-dot" />
                  <span className="hero-frame-label mono">myType // Survival Mode (Live 3D Build)</span>
                </div>
                <div className="hero-frame-media">
                  <img
                    src="/screenshots/survival-combat.png"
                    alt="Actual in-engine screenshot of myType Survival Mode showing a player interceptor firing a cyan laser in Wave 3"
                    width={1280}
                    height={720}
                  />
                  <div className="hero-frame-vignette" aria-hidden="true" />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 2. ACTUAL GAMEPLAY PREVIEW */}
        <section id="preview" className="section">
          <div className="container">
            <motion.div
              className="section-header"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
            >
              <span className="section-eyebrow">Actual Gameplay Preview</span>
              <h2 className="section-title">
                Captured directly from the <span className="gradient-text">3D engine.</span>
              </h2>
              <p className="section-subtitle">
                Real screenshots from the current Survival Mode build — showcasing wave combat,
                Dreadnought boss encounters, and responsive mobile framing.
              </p>
            </motion.div>

            <div className="showcase-tabs" role="tablist" aria-label="Gameplay screenshot views">
              {SHOWCASE_SHOTS.map((shot) => {
                const Icon = shot.icon;
                const isSelected = shot.id === activeShot.id;
                return (
                  <button
                    key={shot.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`showcase-panel-${shot.id}`}
                    className={`showcase-tab ${isSelected ? 'active' : ''}`}
                    onClick={() => setActiveShotId(shot.id)}
                  >
                    <Icon size={15} />
                    <span>{shot.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="glass-card showcase-stage">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeShot.id}
                  id={`showcase-panel-${activeShot.id}`}
                  role="tabpanel"
                  className={`showcase-panel ${activeShot.portrait ? 'is-portrait' : ''}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: EASE_OUT }}
                >
                  <div className="showcase-media-wrap">
                    <img
                      src={activeShot.src}
                      alt={activeShot.alt}
                      className={activeShot.portrait ? 'showcase-img-portrait' : 'showcase-img-wide'}
                      loading="lazy"
                    />
                  </div>

                  <div className="showcase-caption">
                    <span className="badge badge-blue">{activeShot.eyebrow}</span>
                    <h3>{activeShot.title}</h3>
                    <p>{activeShot.caption}</p>
                    <div className="showcase-footnote mono">
                      In-engine screenshot · No pre-rendered footage
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* 3. CORE FEATURES */}
        <section id="features" className="section">
          <div className="container">
            <motion.div
              className="section-header"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
            >
              <span className="section-eyebrow">Core Features</span>
              <h2 className="section-title">Built around speed, precision, and stakes</h2>
              <p className="section-subtitle">
                Every system connects the typing loop directly to 3D combat feedback and persistent
                player progression.
              </p>
            </motion.div>

            <div className="bento-grid">
              {/* Large Feature 1 */}
              <motion.article
                className="glass-card glass-card-interactive bento-card bento-wide"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, ease: EASE_OUT }}
              >
                <div className="bento-top">
                  <span className="icon-tile icon-tile-blue">
                    <Keyboard size={20} />
                  </span>
                  <span className="badge badge-blue">LIVE ENGINE</span>
                </div>
                <h3>3D Typing Combat</h3>
                <p>
                  Incoming scouts, interceptors, and cruisers carry live word signatures projected
                  above each hull. Every correct character locks your target and fires twin plasma
                  beams; combos multiply score while mistakes break your rhythm.
                </p>
                <div className="bento-chips mono">
                  <span>Tab Target Switch</span>
                  <span>FX+ &amp; ECO Modes</span>
                  <span>Synth SFX &amp; Music</span>
                </div>
              </motion.article>

              {/* Large Feature 2 */}
              <motion.article
                className="glass-card glass-card-interactive bento-card bento-wide"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.06, ease: EASE_OUT }}
              >
                <div className="bento-top">
                  <span className="icon-tile icon-tile-danger">
                    <ShieldAlert size={20} />
                  </span>
                  <span className="badge badge-purple">WAVE 3+</span>
                </div>
                <h3>Boss Encounters</h3>
                <p>
                  Every third wave deploys a Dreadnought-class command vessel with multi-phase armor
                  pips, dedicated warning sequences, boss health HUD, and high-value word targets
                  that push speed and accuracy under pressure.
                </p>
                <div className="bento-chips mono">
                  <span>Armor Phases</span>
                  <span>Warning Vignette</span>
                  <span>Escalating Waves</span>
                </div>
              </motion.article>

              {/* Feature 3 */}
              <motion.article
                className="glass-card glass-card-interactive bento-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.1, ease: EASE_OUT }}
              >
                <span className="icon-tile">
                  <TrendingUp size={20} />
                </span>
                <h3>Progression System</h3>
                <p>
                  Completed runs submit through an atomic Supabase RPC that validates match bounds,
                  awards XP, and updates pilot levels server-side — preventing direct client XP
                  edits.
                </p>
              </motion.article>

              {/* Feature 4 */}
              <motion.article
                className="glass-card glass-card-interactive bento-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.14, ease: EASE_OUT }}
              >
                <span className="icon-tile icon-tile-blue">
                  <Award size={20} />
                </span>
                <h3>Achievements</h3>
                <p>
                  Six PostgreSQL-seeded achievements unlock automatically from validated session
                  results, awarding bonus XP and displaying newly earned badges right on the Game
                  Over screen.
                </p>
              </motion.article>

              {/* Feature 5 */}
              <motion.article
                className="glass-card glass-card-interactive bento-card"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.18, ease: EASE_OUT }}
              >
                <span className="icon-tile">
                  <Trophy size={20} />
                </span>
                <h3>Leaderboard</h3>
                <p>
                  Public leaderboard rankings draw from a dedicated database view exposing only
                  intended competitive metrics, while private settings and match history stay locked
                  behind Row Level Security.
                </p>
              </motion.article>
            </div>
          </div>
        </section>

        {/* 4. TECHNOLOGY STACK */}
        <section id="stack" className="section">
          <div className="container">
            <motion.div
              className="section-header"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
            >
              <span className="section-eyebrow">Technology Stack</span>
              <h2 className="section-title">Modern web graphics meet secure cloud data</h2>
              <p className="section-subtitle">
                Engineered with a focused, modular frontend and backend stack — zero bloat, real
                3D rendering, and database-enforced access rules.
              </p>
            </motion.div>

            <div className="stack-grid">
              {TECH_STACK.map(({ name, role, description, icon: Icon, accent }) => (
                <div key={name} className="glass-card stack-card">
                  <div className="stack-card-head">
                    <span className={`icon-tile ${accent === 'blue' ? 'icon-tile-blue' : ''}`}>
                      <Icon size={19} />
                    </span>
                    <span className="stack-role mono">{role}</span>
                  </div>
                  <h3>{name}</h3>
                  <p>{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 5. ABOUT MYTYPE */}
        <section id="about" className="section">
          <div className="container about-grid">
            <motion.div
              className="about-copy"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
            >
              <span className="section-eyebrow">About myType</span>
              <h2 className="section-title">
                Turning typing mastery into <span className="gradient-text">orbital combat.</span>
              </h2>
              <p className="about-lead">
                myType was built to make typing practice feel like piloting an actual sci-fi
                arcade shooter instead of staring at a plain text box. Every word represents an
                approaching hostile ship, every keystroke triggers immediate laser and audio
                feedback, and clearing waves builds measurable speed and composure.
              </p>
              <p className="about-body">
                Sessions run directly inside the browser with a third-person chase camera, desktop
                keyboard support, touch-friendly mobile controls, and quality toggles (
                <strong>FX+</strong> / <strong>ECO</strong>) so you can balance cinematic
                atmosphere and smooth frame rates.
              </p>

              <div className="about-steps mono">
                <div>
                  <strong>01</strong>
                  <span>Lock an incoming ship</span>
                </div>
                <div>
                  <strong>02</strong>
                  <span>Type accurately to fire</span>
                </div>
                <div>
                  <strong>03</strong>
                  <span>Clear bosses &amp; earn XP</span>
                </div>
              </div>
            </motion.div>

            <motion.div
              className="glass-card about-panel"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
            >
              <BrandLogo variant="concept01" size="md" />
              <div className="about-roadmap">
                <span className="about-roadmap-title mono">COMBAT MODE STATUS</span>
                <ul>
                  {ROADMAP_MODES.map((mode) => (
                    <li key={mode.name}>
                      <span>{mode.name}</span>
                      <span className={`badge badge-${mode.tone}`}>{mode.status}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <p className="about-disclaimer">
                Survival Mode with escalating Dreadnought boss waves is playable today. Additional
                modes are planned on the same Three.js combat architecture.
              </p>
            </motion.div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="section final-cta-section">
          <div className="container">
            <div className="glass-card final-cta-card">
              <StarfieldCanvas density={50} />
              <div className="final-cta-inner">
                <span className="section-eyebrow">Launch Ready</span>
                <h2>
                  Step into the <span className="gradient-text">cockpit.</span>
                </h2>
                <p>
                  Create a pilot account to save verified match history, earn XP, unlock
                  achievements, and compete on the leaderboard.
                </p>
                <div className="final-cta-actions">
                  <Button size="lg" leftIcon={<Play size={17} />} onClick={handlePlayNow}>
                    {user ? 'PLAY SURVIVAL NOW' : 'PLAY NOW'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => navigate(user ? '/dashboard' : '/login')}
                  >
                    {user ? 'OPEN DASHBOARD' : 'PILOT SIGN IN'}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
