import { lazy, Suspense } from 'react';
import { LoadingScreen } from '@/components/common';
import { usePageTitle } from '@/hooks';

const SurvivalArena = lazy(() => import('@/game/SurvivalArena'));

export default function PlayGamePage() {
  usePageTitle('Survival Protocol — 3D Combat');

  return (
    <main
      style={{
        position: 'fixed',
        inset: 0,
        width: '100vw',
        height: '100dvh',
        overflow: 'hidden',
        background: '#080B16',
      }}
      aria-label="myType Fullscreen Survival Combat"
    >
      <Suspense fallback={<LoadingScreen fullScreen message="Booting Survival Protocol…" />}>
        <SurvivalArena />
      </Suspense>
    </main>
  );
}
