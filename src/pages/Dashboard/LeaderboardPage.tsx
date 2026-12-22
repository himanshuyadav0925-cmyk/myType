import { useEffect, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Alert } from '@/components/ui';
import { usePageTitle } from '@/hooks';
import { fetchPublicLeaderboard } from '@/services/supabase';
import type { LeaderboardEntry } from '@/types';
import './Dashboard.css';

export default function LeaderboardPage() {
  usePageTitle('Leaderboard');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublicLeaderboard(25).then(({ data, error: fetchErr }) => {
      if (!active) return;
      if (fetchErr) setError(fetchErr);
      setEntries(data ?? []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Global Leaderboard</h1>
          <p>Public standings powered by the <code className="mono">public_leaderboard</code> PostgreSQL view.</p>
        </div>
        <span className="badge badge-blue">LIVE VIEW</span>
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <section className="glass-card glass-card-pad">
        {loading ? (
          <p style={{ color: 'var(--text-subtle)', padding: '20px 0' }}>Loading standings…</p>
        ) : entries.length === 0 ? (
          <div className="dash-empty">
            <Trophy size={30} style={{ color: 'var(--text-subtle)' }} />
            <strong style={{ color: 'var(--text-primary)' }}>Leaderboard is ready for its first pilots</strong>
            <p>
              Only verified public session statistics appear here. Once matches are recorded in
              Supabase, rankings will update automatically.
            </p>
          </div>
        ) : (
          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Pilot</th>
                  <th>Level</th>
                  <th>Best WPM</th>
                  <th>Avg Accuracy</th>
                  <th>Enemies</th>
                  <th>Total Score</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry, idx) => (
                  <tr key={entry.user_id}>
                    <td className="mono" style={{ fontWeight: 700, color: idx < 3 ? 'var(--accent-blue)' : 'var(--text-muted)' }}>
                      #{idx + 1}
                    </td>
                    <td>
                      <strong style={{ color: 'var(--text-primary)' }}>
                        {entry.display_name || entry.username}
                      </strong>
                    </td>
                    <td className="mono">LVL {entry.level}</td>
                    <td className="mono" style={{ color: 'var(--accent-blue)' }}>{Math.round(entry.best_wpm)}</td>
                    <td className="mono">{Number(entry.avg_accuracy).toFixed(1)}%</td>
                    <td className="mono">{entry.total_enemies_destroyed}</td>
                    <td className="mono">{entry.total_score.toLocaleString()}</td>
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
