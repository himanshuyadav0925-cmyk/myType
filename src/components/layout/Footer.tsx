import { Link } from 'react-router-dom';
import { BrandLogo } from '@/components/common';
import { BRAND } from '@/utils';
import './Footer.css';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer-grid">
          <div className="site-footer-brand">
            <Link to="/" aria-label="myType Home">
              <BrandLogo variant="monogram" size="sm" />
            </Link>
            <p>
              A browser-based 3D space typing shooter turning accuracy, rhythm, and speed into
              orbital firepower.
            </p>
            <div className="site-footer-tagline">{BRAND.tagline}</div>
          </div>

          <div className="site-footer-col">
            <h4>Game</h4>
            <ul>
              <li><a href="/#preview">Gameplay Preview</a></li>
              <li><a href="/#features">Core Features</a></li>
              <li><a href="/#stack">Tech Stack</a></li>
              <li><a href="/#about">About myType</a></li>
            </ul>
          </div>

          <div className="site-footer-col">
            <h4>Pilot Hub</h4>
            <ul>
              <li><Link to="/signup">Create Account</Link></li>
              <li><Link to="/login">Pilot Sign In</Link></li>
              <li><Link to="/dashboard">Dashboard</Link></li>
              <li><Link to="/dashboard/leaderboard">Leaderboard</Link></li>
            </ul>
          </div>

          <div className="site-footer-col">
            <h4>Legal</h4>
            <ul>
              <li><Link to="/terms">Terms of Service</Link></li>
              <li><Link to="/privacy">Privacy Policy</Link></li>
              <li><Link to="/forgot-password">Account Recovery</Link></li>
            </ul>
          </div>
        </div>

        <div className="site-footer-bottom">
          <span>© {year} myType. All rights reserved.</span>
          <span className="mono" style={{ fontSize: '0.75rem', letterSpacing: '0.08em' }}>
            SURVIVAL MODE LIVE // 3D ENGINE
          </span>
        </div>
      </div>
    </footer>
  );
}
