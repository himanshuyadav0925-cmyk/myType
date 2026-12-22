import { useEffect, useState } from 'react';
import { Award, Lock } from 'lucide-react';
import { Alert } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { fetchAchievementsCatalog, fetchUserAchievements } from '@/services/supabase';
import type { Achievement } from '@/types';
import './Dashboard.css';

export default function AchievementsPage() {
  usePageTitle('Achievements');
  const { user } = useAuth();
  const [catalog, setCatalog] = useState<Achievement[]>([]);
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([fetchAchievementsCatalog(), fetchUserAchievements(user.id)]).then(
      ([catRes, userRes]) => {
        if (!active) return;
        if (catRes.error) setError(catRes.error);
        else if (userRes.error) setError(userRes.error);
        setCatalog(catRes.data ?? []);
        setUnlockedIds(new Set((userRes.data ?? []).map((ua) => ua.achievement_id)));
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, [user]);

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Achievements</h1>
          <p>Milestones unlocked through speed, precision, and fleet victories.</p>
        </div>
        <span className="badge badge-purple">
          {unlockedIds.size} / {catalog.length} UNLOCKED
        </span>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {loading ? (
        <div className="glass-card glass-card-pad">
          <p style={{ color: 'var(--text-subtle)' }}>Loading achievements catalog…</p>
        </div>
      ) : catalog.length === 0 ? (
        <div className="glass-card dash-empty">
          <Award size={30} style={{ color: 'var(--text-subtle)' }} />
          <strong style={{ color: 'var(--text-primary)' }}>No achievements seeded yet</strong>
          <p>
            Run <code className="mono">supabase/migrations/002_seed_achievements.sql</code> in your
            Supabase SQL Editor to populate the starter badge catalog.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
          {catalog.map((ach) => {
            const unlocked = unlockedIds.has(ach.id);
            return (
              <div
                key={ach.id}
                className="glass-card glass-card-pad"
                style={{
                  opacity: unlocked ? 1 : 0.72,
                  borderColor: unlocked ? 'rgba(0, 217, 255, 0.4)' : undefined,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span
                    className="icon-tile"
                    style={{
                      background: unlocked ? 'rgba(0, 217, 255, 0.16)' : 'rgba(148, 163, 184, 0.1)',
                      borderColor: unlocked ? 'rgba(0, 217, 255, 0.4)' : 'var(--border-subtle)',
                    }}
                  >
                    {unlocked ? <Award size={19} /> : <Lock size={17} style={{ color: 'var(--text-subtle)' }} />}
                  </span>
                  <span className={`badge ${unlocked ? 'badge-success' : 'badge-neutral'}`}>
                    +{ach.xp_reward} XP
                  </span>
                </div>
                <h2 style={{ fontSize: '1.08rem' }}>{ach.name}</h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{ach.description}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
