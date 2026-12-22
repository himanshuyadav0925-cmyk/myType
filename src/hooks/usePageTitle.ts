import { useEffect } from 'react';

export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = title ? `${title} | myType` : 'myType — Type Fast. Aim Smart. Conquer Space.';
  }, [title]);
}
