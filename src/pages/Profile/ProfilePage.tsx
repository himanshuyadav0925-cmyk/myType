import { useEffect, useState, type FormEvent } from 'react';
import { Image, Save, User } from 'lucide-react';
import { Alert, Button, Input } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import { usePageTitle } from '@/hooks';
import { updateProfile } from '@/services/supabase';
import { formatShortDate, validateUsername } from '@/utils';
import '../Dashboard/Dashboard.css';

export default function ProfilePage() {
  usePageTitle('Profile');
  const { user, profile, refreshProfile } = useAuth();

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setUsername(profile?.username ?? '');
    setDisplayName(profile?.display_name ?? '');
    setAvatarUrl(profile?.avatar_url ?? '');
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setMessage(null);

    const userErr = validateUsername(username);
    if (userErr) {
      setMessage({ type: 'error', text: userErr });
      return;
    }

    setSaving(true);
    const { error } = await updateProfile(user.id, {
      username: username.trim(),
      display_name: displayName.trim() || null,
      avatar_url: avatarUrl.trim() || null,
    });
    setSaving(false);

    if (error) {
      setMessage({ type: 'error', text: error });
      return;
    }

    await refreshProfile();
    setMessage({ type: 'success', text: 'Profile updated successfully.' });
  };

  const initials = (displayName || username || user?.email || 'P').slice(0, 2).toUpperCase();

  return (
    <div className="dash-page">
      <div className="dash-page-header">
        <div>
          <h1>Pilot Profile</h1>
          <p>Manage your callsign, display name, and public avatar.</p>
        </div>
      </div>

      <div className="dash-split-grid">
        <section className="glass-card glass-card-pad">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {message && <Alert variant={message.type}>{message.text}</Alert>}

            <form onSubmit={handleSubmit} className="auth-form">
              <Input
                id="profile-username"
                label="Username"
                leftIcon={<User size={17} />}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                hint="Unique callsign displayed on leaderboards."
                required
              />
              <Input
                id="profile-display-name"
                label="Display name"
                placeholder="Commander Nova"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
              <Input
                id="profile-avatar-url"
                label="Avatar URL"
                placeholder="https://…"
                leftIcon={<Image size={17} />}
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                hint="Optional direct HTTPS image URL."
              />
              <div>
                <Button type="submit" leftIcon={<Save size={16} />} loading={saving}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </section>

        <section className="glass-card glass-card-pad" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
          {avatarUrl ? (
            <img src={avatarUrl} alt="Pilot avatar preview" className="dash-hero-avatar" style={{ width: 92, height: 92 }} />
          ) : (
            <div className="dash-hero-avatar" style={{ width: 92, height: 92, fontSize: '2rem' }}>
              {initials}
            </div>
          )}
          <div>
            <h2 style={{ fontSize: '1.3rem' }}>{displayName || username || 'Pilot'}</h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{user?.email}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <span className="badge badge-blue">LVL {profile?.level ?? 1}</span>
            <span className="badge badge-purple">{profile?.xp ?? 0} XP</span>
          </div>
          <div style={{ width: '100%', paddingTop: 16, marginTop: 8, borderTop: '1px solid var(--border-subtle)', fontSize: '0.83rem', color: 'var(--text-subtle)' }}>
            Member since {profile?.created_at ? formatShortDate(profile.created_at) : '—'}
          </div>
        </section>
      </div>
    </div>
  );
}
