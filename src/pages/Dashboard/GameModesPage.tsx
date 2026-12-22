import { useNavigate } from 'react-router-dom';
import { Check, Rocket } from 'lucide-react';
import { Button } from '@/components/ui';
import { usePageTitle } from '@/hooks';
import { GAME_MODES } from '@/utils';
import './Dashboard.css';

export default function GameModesPage() {
  usePageTitle('Game Modes');
  const navigate = useNavigate();

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Game Modes</h1>
          <p>Explore the four combat formats designed for myType’s 3D typing engine.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        {GAME_MODES.map((mode) => (
          <article key={mode.id} className="glass-card glass-card-interactive glass-card-pad" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className={`badge badge-${mode.accent}`}>{mode.difficulty}</span>
              <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>
                {mode.durationLabel}
              </span>
            </div>
            <h2 style={{ fontSize: '1.3rem' }}>{mode.title}</h2>
            <p style={{ fontSize: '0.88rem', color: 'var(--accent-blue)', fontWeight: 500 }}>
              {mode.tagline}
            </p>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.65 }}>
              {mode.description}
            </p>
            <ul style={{ listStyle: 'none', margin: 0, padding: '14px 0 0', borderTop: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {mode.features.map((feat) => (
                <li key={feat} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <Check size={14} style={{ color: 'var(--accent-blue)' }} />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <div style={{ marginTop: 'auto', paddingTop: 8 }}>
              <Button
                variant={mode.id === 'survival' ? 'primary' : 'secondary'}
                fullWidth
                leftIcon={<Rocket size={16} />}
                onClick={() => navigate('/dashboard/play')}
              >
                {mode.id === 'survival' ? 'Play Survival' : 'Coming Soon · Play Survival'}
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
