import { useEffect } from 'react';
import { useForgeStore } from '@/store/useForgeStore';

/** Applies the reduced-motion preference from settings to the document. */
export function useMotionSetting() {
  const reducedMotion = useForgeStore((s) => s.settings.reducedMotion);
  useEffect(() => {
    const root = document.documentElement;
    if (reducedMotion === 'on') root.dataset.motion = 'off';
    else delete root.dataset.motion;
  }, [reducedMotion]);
  return reducedMotion;
}
