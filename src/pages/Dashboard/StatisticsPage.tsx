import { useEffect, useState } from 'react';
import { BarChart3, Clock, Crosshair, Gauge, Target } from 'lucide-react';
import { Alert } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { fetchAllGameSessionsForStats, fetchGameSessions } from '@/services/supabase';
import type { GameSession } from '@/types';
import { computeStatsSummary, formatDuration, formatShortDate, GAME_MODE_LABELS } from '@/utils';
import './Dashboard.css';

export default function StatisticsPage() {
  usePageTitle('Statistics');
  const { user } = useAuth();
  const [sessions, setSessions] = useState<GameSession[]>([]);
  const [lifetimeSessions, setLifetimeSessions] = useState<GameSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    Promise.all([fetchGameSessions(user.id, 50), fetchAllGameSessionsForStats(user.id)]).then(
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

  const stats = computeStatsSummary(lifetimeSessions);

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Statistics & Telemetry</h1>
          <p>Aggregated directly from your private <code className="mono">game_sessions</code> history.</p>
        </div>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <section className="dash-kpi-grid">
        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Average WPM</span>
            <Gauge size={18} style={{ color: 'var(--accent-blue)' }} />
          </div>
          <div className="dash-kpi-value">{stats.averageWpm || '—'}</div>
          <div className="dash-kpi-sub">Peak: {stats.bestWpm || '—'} WPM</div>
        </div>
        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Avg Accuracy</span>
            <Target size={18} style={{ color: 'var(--accent-purple)' }} />
          </div>
          <div className="dash-kpi-value">
            {stats.totalGamesPlayed ? `${stats.averageAccuracy}%` : '—'}
          </div>
          <div className="dash-kpi-sub">Mean precision score</div>
        </div>
        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Total Score</span>
            <Crosshair size={18} style={{ color: 'var(--accent-blue)' }} />
          </div>
          <div className="dash-kpi-value">{stats.totalScore.toLocaleString()}</div>
          <div className="dash-kpi-sub">{stats.totalEnemiesDestroyed} hostiles cleared</div>
        </div>
        <div className="glass-card dash-kpi-card">
          <div className="dash-kpi-top">
            <span>Flight Time</span>
            <Clock size={18} style={{ color: 'var(--accent-purple)' }} />
          </div>
          <div className="dash-kpi-value">{formatDuration(stats.totalTimeSeconds)}</div>
          <div className="dash-kpi-sub">{stats.totalGamesPlayed} recorded sessions</div>
        </div>
      </section>

      <section className="glass-card glass-card-pad">
        <div className="dash-section-head">
          <h2>Session History</h2>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-subtle)', padding: '20px 0' }}>Loading session logs…</p>
        ) : sessions.length === 0 ? (
          <div className="dash-empty">
            <BarChart3 size={30} style={{ color: 'var(--text-subtle)' }} />
            <strong style={{ color: 'var(--text-primary)' }}>No telemetry recorded yet</strong>
            <p>
              Complete your first sortie in Survival Mode to populate your WPM, accuracy, and
              combat session history.
            </p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Mode</th>
                  <th>WPM</th>
                  <th>Accuracy</th>
                  <th>Enemies</th>
                  <th>Duration</th>
                  <th>Score</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => (
                  <tr key={s.id}>
                    <td>{GAME_MODE_LABELS[s.game_mode] ?? s.game_mode}</td>
                    <td className="mono" style={{ color: 'var(--accent-blue)' }}>{s.wpm}</td>
                    <td className="mono">{Number(s.accuracy).toFixed(1)}%</td>
                    <td className="mono">{s.enemies_destroyed}</td>
                    <td className="mono">{formatDuration(s.duration_seconds)}</td>
                    <td className="mono">{s.score.toLocaleString()}</td>
                    <td>{formatShortDate(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
