export type EnemyTier = 'scout' | 'interceptor' | 'cruiser' | 'boss';

export const BOSS_NAMES = [
  'OBSIDIAN DREADNOUGHT',
  'CRIMSON VALKYRIE',
  'VOID LEVIATHAN',
  'ECLIPSE CITADEL',
  'IRON SOVEREIGN',
] as const;

export const WORDS_BY_TIER: Record<EnemyTier, readonly string[]> = {
  scout: [
    'arc', 'beam', 'bolt', 'core', 'dart', 'drift', 'echo', 'edge', 'flare', 'flux',
    'fuse', 'gate', 'glow', 'grid', 'halo', 'helm', 'ion', 'jet', 'keel', 'laser',
    'lock', 'loop', 'mars', 'mass', 'nova', 'node', 'orb', 'orbit', 'path', 'peak',
    'pier', 'ping', 'port', 'pulse', 'rail', 'ray', 'rift', 'ring', 'scan', 'ship',
    'shot', 'skip', 'slot', 'snap', 'solar', 'spark', 'spin', 'star', 'sync', 'tail',
    'tech', 'tide', 'time', 'tone', 'turn', 'unit', 'vale', 'vane', 'veil', 'volt',
    'warp', 'wave', 'wing', 'wire', 'zero', 'zone', 'zoom', 'aim', 'dash', 'fire',
  ],
  interceptor: [
    'vector', 'photon', 'nebula', 'pulsar', 'quasar', 'matrix', 'beacon', 'cannon',
    'cipher', 'comet', 'cosmos', 'cruiser', 'engine', 'fusion', 'galaxy', 'gravity',
    'hazard', 'horizon', 'impact', 'launch', 'meteor', 'module', 'optics', 'plasma',
    'portal', 'prism', 'radar', 'reactor', 'relay', 'rocket', 'sector', 'sensor',
    'shield', 'signal', 'sprint', 'strike', 'system', 'target', 'thruster', 'titan',
    'tracer', 'turret', 'uptime', 'vanguard', 'velocity', 'vortex', 'zenith', 'binary',
    'chrome', 'combat', 'damage', 'defend', 'energy', 'flight', 'hyper',
  ],
  cruiser: [
    'accelerator', 'asteroid', 'afterburner', 'constellation', 'cybernetic',
    'destructor', 'dreadnought', 'electromagnetic', 'equilibrium', 'frequency',
    'galactic', 'interceptor', 'ionosphere', 'luminescence', 'navigation',
    'observatory', 'overdrive', 'perimeter', 'precision', 'propulsion',
    'quantum', 'reconnaissance', 'resonance', 'satellite', 'shockwave',
    'singularity', 'spacecraft', 'starfighter', 'supernova', 'telemetry',
    'trajectory', 'transmission', 'turbulence', 'wavelength', 'command',
  ],
  boss: [
    'annihilator', 'battlecruiser', 'cataclysm', 'dominion', 'eclipse',
    'hyperion', 'juggernaut', 'leviathan', 'obliterator', 'overlord',
    'protocol', 'retaliation', 'sovereign', 'starbreaker', 'supremacy',
    'vanguard', 'warship', 'catastrophe', 'extinction', 'invasion',
  ],
};

/**
 * Picks a word matching the tier, avoiding duplicates and preferring a unique
 * starting letter among currently active enemies so targeting stays fair.
 */
export function pickWord(tier: EnemyTier, activeWords: Set<string>, activeFirstLetters: Set<string>): string {
  const pool = WORDS_BY_TIER[tier];

  // First pass: unused word AND unique starting letter
  const ideal = pool.filter(
    (w) => !activeWords.has(w) && !activeFirstLetters.has(w[0].toLowerCase())
  );
  if (ideal.length > 0) {
    return ideal[Math.floor(Math.random() * ideal.length)];
  }

  // Second pass: any unused word
  const unused = pool.filter((w) => !activeWords.has(w));
  if (unused.length > 0) {
    return unused[Math.floor(Math.random() * unused.length)];
  }

  return pool[Math.floor(Math.random() * pool.length)];
}
