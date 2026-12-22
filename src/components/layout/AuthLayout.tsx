import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo, StarfieldCanvas } from '@/components/common';
import { BRAND } from '@/utils';
import './AuthLayout.css';

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <aside className="auth-visual" aria-label="myType brand showcase">
        <StarfieldCanvas density={65} />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <Link to="/" aria-label="myType Home">
            <BrandLogo variant="monogram" size="sm" />
          </Link>
        </div>

        <div className="auth-visual-center">
          <BrandLogo variant="concept01" size="lg" showWordmark={false} />
          <h2>{BRAND.headline}</h2>
          <p>{BRAND.subheadline}</p>
          <span className="badge badge-blue">{BRAND.tagline}</span>
        </div>

        <div className="auth-visual-meta">
          <span>ORBITAL AUTH GATEWAY</span>
          <span>TLS + RLS SECURED</span>
        </div>
      </aside>

      <main className="auth-panel">
        <Link to="/" className="auth-top-link">
          <ArrowLeft size={16} />
          Back to home
        </Link>

        <div className="auth-card glass-card">
          <div className="auth-mobile-brand">
            <Link to="/" aria-label="myType Home">
              <BrandLogo variant="monogram" size="sm" />
            </Link>
          </div>

          <div className="auth-header">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          {children}

          {footer && <div className="auth-footer-text">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
