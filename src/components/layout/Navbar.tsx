import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Play, X } from 'lucide-react';
import { BrandLogo } from '@/components/common';
import { Button } from '@/components/ui';
import { useAuth } from '@/contexts/AuthContext';
import './Navbar.css';

const NAV_LINKS = [
  { label: 'Gameplay', href: '/#preview' },
  { label: 'Features', href: '/#features' },
  { label: 'Tech Stack', href: '/#stack' },
  { label: 'About', href: '/#about' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`site-nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="container site-nav-inner">
        <Link to="/" aria-label="myType Home" onClick={() => setMobileOpen(false)}>
          <BrandLogo variant="monogram" size="sm" />
        </Link>

        <nav className="site-nav-links" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} className="site-nav-link">
              {item.label}
            </a>
          ))}
        </nav>

        <div className="site-nav-actions">
          {user ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/dashboard')}>
                Dashboard
              </Button>
              <Button
                size="sm"
                leftIcon={<Play size={14} />}
                onClick={() => navigate('/dashboard/play')}
              >
                Play Now
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>
                Sign In
              </Button>
              <Button
                size="sm"
                leftIcon={<Play size={14} />}
                onClick={() => navigate('/signup')}
              >
                Play Now
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          className="site-nav-toggle"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="site-nav-mobile" role="dialog" aria-label="Mobile navigation">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setMobileOpen(false)}>
              {item.label}
            </a>
          ))}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 10 }}>
            {user ? (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/dashboard');
                  }}
                >
                  Open Dashboard
                </Button>
                <Button
                  fullWidth
                  leftIcon={<Play size={15} />}
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/dashboard/play');
                  }}
                >
                  Play Now
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="secondary"
                  fullWidth
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/login');
                  }}
                >
                  Sign In
                </Button>
                <Button
                  fullWidth
                  leftIcon={<Play size={15} />}
                  onClick={() => {
                    setMobileOpen(false);
                    navigate('/signup');
                  }}
                >
                  Play Now
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
