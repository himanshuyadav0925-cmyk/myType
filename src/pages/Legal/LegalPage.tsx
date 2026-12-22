import { Link } from 'react-router-dom';
import { Footer, Navbar } from '@/components/layout';
import { usePageTitle } from '@/hooks';

interface LegalPageProps {
  kind: 'terms' | 'privacy';
}

export default function LegalPage({ kind }: LegalPageProps) {
  const isTerms = kind === 'terms';
  usePageTitle(isTerms ? 'Terms of Service' : 'Privacy Policy');

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar />
      <main style={{ flex: 1, paddingTop: 'calc(var(--nav-height) + 56px)', paddingBottom: 80 }}>
        <div className="container" style={{ maxWidth: 820 }}>
          <span className="section-eyebrow">{isTerms ? 'Terms' : 'Privacy'}</span>
          <h1 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.75rem)', marginBottom: 14 }}>
            {isTerms ? 'Terms of Service' : 'Privacy Policy'}
          </h1>
          <p style={{ color: 'var(--text-subtle)', marginBottom: 32, fontSize: '0.9rem' }}>
            myType Platform Foundation — Effective placeholder pending final production review.
          </p>

          <div className="glass-card glass-card-pad-lg" style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
            {isTerms ? (
              <>
                <section>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>1. Account Responsibility</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                    Players are responsible for keeping their login credentials secure and selecting appropriate usernames for public leaderboards.
                  </p>
                </section>
                <section>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>2. Fair Play & Telemetry</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                    Automated scripts, score manipulation, or exploiting authentication/API endpoints are prohibited once competitive gameplay launches.
                  </p>
                </section>
                <section>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>3. Service Evolution</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                    myType is currently in Phase 1 (platform foundation). 3D game modes, rankings, and missions will be rolled out progressively.
                  </p>
                </section>
              </>
            ) : (
              <>
                <section>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>1. Data We Store</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                    When Supabase is configured, myType stores authentication identifiers via Supabase Auth, plus profile metadata, settings, unlocked achievements, and future match telemetry. Passwords are never stored in plaintext.
                  </p>
                </section>
                <section>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>2. Access Controls</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                    Row Level Security restricts private profile records, settings, and match history strictly to the owning account. Public leaderboards expose only public gameplay metrics.
                  </p>
                </section>
                <section>
                  <h2 style={{ fontSize: '1.15rem', marginBottom: 8 }}>3. OAuth Providers</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
                    Signing in with Google delegates authentication to Google OAuth through Supabase Auth. Only basic profile metadata is requested.
                  </p>
                </section>
              </>
            )}

            <div style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <Link to="/signup" style={{ color: 'var(--accent-blue)', fontSize: '0.9rem' }}>
                ← Return to account registration
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
