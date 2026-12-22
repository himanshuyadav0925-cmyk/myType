import type { GraphicsQuality } from './components/SpaceEnvironment';

const GRAPHICS_QUALITY_KEY = 'mytype_graphics_quality_v1';
const AUDIO_PREFS_KEY = 'mytype_audio_prefs_v1';

export interface StoredAudioPrefs {
  soundEnabled: boolean;
  musicEnabled: boolean;
}

export function loadGraphicsQuality(): GraphicsQuality | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(GRAPHICS_QUALITY_KEY);
    return raw === 'high' || raw === 'low' ? raw : null;
  } catch {
    return null;
  }
}

export function saveGraphicsQuality(quality: GraphicsQuality): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GRAPHICS_QUALITY_KEY, quality);
  } catch {
    // Ignore storage quota/privacy errors
  }
}

export function loadAudioPrefs(): StoredAudioPrefs | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAudioPrefs>;
    if (typeof parsed.soundEnabled !== 'boolean' || typeof parsed.musicEnabled !== 'boolean') {
      return null;
    }
    return {
      soundEnabled: parsed.soundEnabled,
      musicEnabled: parsed.musicEnabled,
    };
  } catch {
    return null;
  }
}

export function saveAudioPrefs(prefs: StoredAudioPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota/privacy errors
  }
}
