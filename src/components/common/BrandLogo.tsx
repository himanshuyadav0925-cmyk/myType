interface BrandLogoProps {
  variant?: 'monogram' | 'concept01';
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP = {
  sm: 32,
  md: 40,
  lg: 56,
};

export function BrandLogo({
  variant = 'monogram',
  showWordmark = true,
  size = 'md',
}: BrandLogoProps) {
  const px = SIZE_MAP[size];

  if (variant === 'concept01') {
    return (
      <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <img
          src="/branding/mytype-concept01.svg"
          alt="myType Concept 01 Emblem"
          width={px * 3.1}
          height={px * 1.95}
          style={{ filter: 'drop-shadow(0 0 24px rgba(0, 217, 255, 0.28))' }}
        />
        {showWordmark && (
          <span
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: size === 'lg' ? '1.8rem' : '1.25rem',
              fontWeight: 700,
              letterSpacing: '0.06em',
            }}
          >
            <span style={{ color: '#F5F7FF' }}>my</span>
            <span className="gradient-text">Type</span>
          </span>
        )}
      </div>
    );
  }

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 11 }}>
      <img
        src="/branding/mytype-monogram.svg"
        alt="myType monogram"
        width={px}
        height={px}
        style={{ filter: 'drop-shadow(0 0 12px rgba(115, 87, 255, 0.35))' }}
      />
      {showWordmark && (
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: size === 'sm' ? '1.1rem' : size === 'lg' ? '1.55rem' : '1.28rem',
            fontWeight: 700,
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          <span style={{ color: '#F5F7FF' }}>my</span>
          <span
            style={{
              background: 'linear-gradient(90deg, #8B75FF 0%, #00D9FF 100%)',
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Type
          </span>
        </span>
      )}
    </span>
  );
}
