import { useEffect, useState } from 'react';
import { Music, Save, Volume2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { fetchUserSettings, upsertUserSettings } from '@/services/supabase';
import { saveAudioPrefs } from '@/game/preferences';
import type { PreferredTheme } from '@/types';
import '../Dashboard/Dashboard.css';

const THEMES: { id: PreferredTheme; label: string; desc: string }[] = [
  { id: 'nebula_dark', label: 'Nebula Dark', desc: 'Signature deep navy with purple and electric blue accents.' },
  { id: 'cyan_pulse', label: 'Cyan Pulse', desc: 'Higher emphasis on electric blue tactical highlights.' },
  { id: 'void_minimal', label: 'Void Minimal', desc: 'Ultra-clean dark cockpit with reduced glow intensity.' },
];

export default function SettingsPage() {
  usePageTitle('Settings');
  const { user } = useAuth();

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [preferredTheme, setPreferredTheme] = useState<PreferredTheme>('nebula_dark');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetchUserSettings(user.id).then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setLoadFailed(true);
        setMessage({ type: 'error', text: `Could not load saved preferences: ${error}` });
      } else if (data) {
        setSoundEnabled(data.sound_enabled);
        setMusicEnabled(data.music_enabled);
        setPreferredTheme(data.preferred_theme);
        saveAudioPrefs({ soundEnabled: data.sound_enabled, musicEnabled: data.music_enabled });
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  const handleSave = async () => {
    if (!user) return;
    setMessage(null);
    setSaving(true);
    const { error } = await upsertUserSettings(user.id, {
      sound_enabled: soundEnabled,
      music_enabled: musicEnabled,
      preferred_theme: preferredTheme,
    });
    setSaving(false);

    if (error) {
      setMessage({ type: 'error', text: error });
      return;
    }

    saveAudioPrefs({ soundEnabled, musicEnabled });
    setMessage({ type: 'success', text: 'Preferences saved to your account.' });
  };

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Settings</h1>
          <p>Configure audio and visual preferences stored in your <code className="mono">user_settings</code> record.</p>
        </div>
      </div>

      {message && <Alert variant={message.type}>{message.text}</Alert>}

      <section className="glass-card glass-card-pad">
        <div className="dash-section-head">
          <h2>Audio Controls</h2>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-subtle)' }}>Loading preferences…</p>
        ) : (
          <>
            <div className="dash-toggle-row">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="icon-tile">
                  <Volume2 size={18} />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.94rem' }}>Sound Effects</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Laser fire, keystroke lock ticks, and explosion cues.
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={soundEnabled}
                aria-label="Toggle sound effects"
                className={`switch-btn ${soundEnabled ? 'on' : ''}`}
                onClick={() => setSoundEnabled((prev) => !prev)}
              >
                <span className="switch-thumb" />
              </button>
            </div>

            <div className="dash-toggle-row">
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="icon-tile icon-tile-blue">
                  <Music size={18} />
                </span>
                <div>
                  <strong style={{ display: 'block', fontSize: '0.94rem' }}>Ambient Music</strong>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                    Synthwave orbital soundtrack during hangar and combat sessions.
                  </span>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={musicEnabled}
                aria-label="Toggle ambient music"
                className={`switch-btn ${musicEnabled ? 'on' : ''}`}
                onClick={() => setMusicEnabled((prev) => !prev)}
              >
                <span className="switch-thumb" />
              </button>
            </div>
          </>
        )}
      </section>

      <section className="glass-card glass-card-pad">
        <div className="dash-section-head">
          <h2>Preferred Theme</h2>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 22 }}>
          {THEMES.map((theme) => {
            const active = preferredTheme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => setPreferredTheme(theme.id)}
                className="glass-card glass-card-pad"
                style={{
                  textAlign: 'left',
                  padding: 18,
                  borderColor: active ? 'var(--accent-blue)' : 'var(--border-subtle)',
                  background: active ? 'rgba(0, 217, 255, 0.08)' : 'rgba(8, 11, 22, 0.58)',
                }}
              >
                <strong style={{ display: 'block', marginBottom: 6, color: active ? '#FFFFFF' : 'var(--text-secondary)' }}>
                  {theme.label}
                </strong>
                <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {theme.desc}
                </span>
              </button>
            );
          })}
        </div>

        <Button
          leftIcon={<Save size={16} />}
          loading={saving}
          disabled={loading || loadFailed}
          onClick={handleSave}
        >
          Save Preferences
        </Button>
      </section>
    </div>
  );
}
