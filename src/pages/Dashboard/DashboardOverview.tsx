import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Crosshair,
  Gamepad2,
  Gauge,
  Rocket,
  Target,
  Timer,
} from 'lucide-react';
import { Button, Alert } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { fetchAllGameSessionsForStats, fetchGameSessions } from '@/services/supabase';
import type { GameSession } from '@/types';
import {
  computeStatsSummary,
  DAILY_MISSION_BLUEPRINTS,
  formatDuration,
  formatShortDate,
  GAME_MODE_LABELS,
  getLevelProgress,
} from '@/utils';
import './Dashboard.css';

export default function DashboardOverview() {
  usePageTitle('Dashboard');
  const navigate = useNavigate();
  const { user, profile } = useAuth();

  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [lifetimeSessions, setLifetimeSessions] = useState<GameSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setLoading(true);
    Promise.all([fetchGameSessions(user.id, 6), fetchAllGameSessionsForStats(user.id)]).then(
      ([recentRes, allRes]) => {
        if (!active) return;
        if (recentRes.error) setError(recentRes.error);
        else if (allRes.error) setError(allRes.error);
        setSessions(recentRes.data ?? []);
        setLifetimeSessions(allRes.data ?? recentRes.data ?? []);
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, [user]);

  const username =
    profile?.display_name ||
    profile?.username ||
    user?.user_metadata?.username ||
    user?.email?.split('@')[0] ||
    'Pilot';

  const level = profile?.level ?? 1;
  const xp = profile?.xp ?? 0;
  const xpProgress = getLevelProgress(xp, level);
  const stats = computeStatsSummary(lifetimeSessions);

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Welcome back, {username}</h1>
          <p>Command Deck Overview — monitor your rank, combat telemetry, and mission goals.</p>
        </div>
        <Button size="lg" leftIcon={<Rocket size={18} />} onClick={() => navigate('/dashboard/play')}>
          Play Now
        </Button>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      {/* Pilot Banner */}
      <section className="glass-card dash-hero-banner" aria-label="Pilot progression summary">
        <div className="dash-hero-profile">
          {profile?.avatar_url ? (
            <img src={profile.avatar_url} alt={username} className="dash-hero-avatar" />
          ) : (
            <div className="dash-hero-avatar" aria-hidden="true">
              {username.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.35rem' }}>{username}</h2>
              <span className="badge badge-blue">LEVEL {level}</span>
            </div>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginTop: 4 }}>
              @{profile?.username ?? username.toLowerCase().replace(/\s+/g, '_')}
            </p>
          </div>
        </div>

        <div style={{ flex: '1 1 260px', maxWidth: 420 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 8 }}>
            <span style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>XP Progression</span>
            <span className="mono" style={{ color: 'var(--accent-blue)' }}>
              {xpProgress.currentLevelXp} / {xpProgress.requiredXp} XP
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${Math.max(4, xpProgress.percent)}%` }} />
          </div>
          <div style={{ fontSize: '0.78rem', color: 'var(--text-subtle)', marginTop: 6 }}>
            {xp} total lifetime XP earned
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="dash-kpi-grid" aria-label="Key typing statistics">
        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Best WPM</span>
            <Gauge size={18} style={{ color: 'var(--accent-blue)' }} />
          </div>
          <div className="dash-kpi-value">{stats.bestWpm || '—'}</div>
          <div className="dash-kpi-sub">
            {stats.totalGamesPlayed ? `Avg ${stats.averageWpm} WPM` : 'No sorties logged yet'}
          </div>
        </div>

        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Typing Accuracy</span>
            <Target size={18} style={{ color: 'var(--accent-purple)' }} />
          </div>
          <div className="dash-kpi-value">
            {stats.totalGamesPlayed ? `${stats.averageAccuracy}%` : '—'}
          </div>
          <div className="dash-kpi-sub">
            {stats.totalGamesPlayed ? 'Across recorded sessions' : 'Awaiting first combat run'}
          </div>
        </div>

        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Games Played</span>
            <Gamepad2 size={18} style={{ color: 'var(--accent-blue)' }} />
          </div>
          <div className="dash-kpi-value">{stats.totalGamesPlayed}</div>
          <div className="dash-kpi-sub">
            {stats.totalTimeSeconds ? `${formatDuration(stats.totalTimeSeconds)} flight time` : 'Ready for launch'}
          </div>
        </div>

        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Enemies Destroyed</span>
            <Crosshair size={18} style={{ color: 'var(--accent-purple)' }} />
          </div>
          <div className="dash-kpi-value">{stats.totalEnemiesDestroyed}</div>
          <div className="dash-kpi-sub">Total confirmed eliminations</div>
        </div>
      </section>

      {/* Split Grid */}
      <div className="dash-split-grid">
        {/* Recent Matches */}
        <section className="glass-card glass-card-pad">
          <div className="dash-section-head">
            <h2>Recent Match History</h2>
            <Link to="/dashboard/statistics" style={{ fontSize: '0.84rem', color: 'var(--accent-blue)' }}>
              View full telemetry
            </Link>
          </div>

          {loading ? (
            <p style={{ color: 'var(--text-subtle)', fontSize: '0.9rem', padding: '20px 0' }}>
              Loading match history…
            </p>
          ) : sessions.length === 0 ? (
            <div className="dash-empty">
              <Timer size={28} style={{ color: 'var(--text-subtle)' }} />
              <strong style={{ color: 'var(--text-primary)' }}>No saved matches yet</strong>
              <p>
                Launch Survival Mode to record your first combat sortie and unlock live rankings.
              </p>
              <Button variant="secondary" size="sm" onClick={() => navigate('/dashboard/play')}>
                Play Survival Mode
              </Button>
            </div>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Mode</th>
                    <th>WPM</th>
                    <th>Accuracy</th>
                    <th>Score</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.slice(0, 6).map((session) => (
                    <tr key={session.id}>
                      <td>{GAME_MODE_LABELS[session.game_mode] ?? session.game_mode}</td>
                      <td className="mono" style={{ color: 'var(--accent-blue)' }}>
                        {session.wpm}
                      </td>
                      <td className="mono">{Number(session.accuracy).toFixed(1)}%</td>
                      <td className="mono">{session.score.toLocaleString()}</td>
                      <td>{formatShortDate(session.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Daily Missions */}
        <section className="glass-card glass-card-pad">
          <div className="dash-section-head">
            <h2>Daily Missions</h2>
            <span className="badge badge-neutral">UPCOMING</span>
          </div>
          <div className="dash-mission-list">
            {DAILY_MISSION_BLUEPRINTS.map((mission) => (
              <div key={mission.id} className="dash-mission-item">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                  <strong style={{ fontSize: '0.92rem' }}>{mission.title}</strong>
                  <span className="badge badge-purple">+{mission.xpReward} XP</span>
                </div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  {mission.description}
                </p>
                <div className="progress-track" style={{ height: 5 }}>
                  <div className="progress-fill" style={{ width: '0%' }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
