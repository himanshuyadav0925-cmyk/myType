import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Rocket,
  Settings,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { BrandLogo } from '@/components/common';
import { useAuth } from '@/contexts/AuthContext';
import './DashboardLayout.css';

const SIDEBAR_ITEMS = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, end: true },
  { label: 'Play Game', to: '/dashboard/play', icon: Rocket, end: false },
  { label: 'Game Modes', to: '/dashboard/modes', icon: Gamepad2, end: false },
  { label: 'Leaderboard', to: '/dashboard/leaderboard', icon: Trophy, end: false },
  { label: 'Achievements', to: '/dashboard/achievements', icon: Award, end: false },
  { label: 'Statistics', to: '/dashboard/statistics', icon: BarChart3, end: false },
  { label: 'Profile', to: '/dashboard/profile', icon: User, end: false },
  { label: 'Settings', to: '/dashboard/settings', icon: Settings, end: false },
];

export function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();

  const displayName =
    profile?.display_name ||
    profile?.username ||
    user?.user_metadata?.username ||
    user?.email?.split('@')[0] ||
    'Pilot';

  const initials = displayName.slice(0, 2).toUpperCase();
  const level = profile?.level ?? 1;

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="dash-shell">
      <div
        className={`dash-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`dash-sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Dashboard navigation">
        <div className="dash-sidebar-head">
          <Link to="/" aria-label="myType Home">
            <BrandLogo variant="monogram" size="sm" />
          </Link>
          <button
            type="button"
            className="dash-close-btn"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="dash-nav">
          {SIDEBAR_ITEMS.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `dash-nav-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="dash-sidebar-foot">
          <button type="button" className="dash-logout-btn" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className="dash-main">
        <header className="dash-topbar">
          <div className="dash-topbar-left">
            <button
              type="button"
              className="dash-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={19} />
            </button>
            <span className="badge badge-purple">PILOT COMMAND</span>
          </div>

          <Link to="/dashboard/profile" className="dash-pilot-chip">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={displayName} className="dash-avatar" />
            ) : (
              <span className="dash-avatar" aria-hidden="true">
                {initials}
              </span>
            )}
            <div style={{ lineHeight: 1.2 }}>
              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{displayName}</div>
              <div className="mono" style={{ fontSize: '0.7rem', color: 'var(--accent-blue)' }}>
                LVL {level}
              </div>
            </div>
          </Link>
        </header>

        <main className="dash-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
