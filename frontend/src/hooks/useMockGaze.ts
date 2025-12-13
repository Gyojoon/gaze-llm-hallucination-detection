import { useEffect, useRef, useState } from 'react';
import { experimentConfig } from '../config';

export interface GazePoint {
  x: number; // viewport px
  y: number; // viewport px
  t: number; // timestamp ms
}

export function useMockGaze(enabled: boolean) {
  const [point, setPoint] = useState<GazePoint | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || !experimentConfig.gaze.useMock) return;

    const t0 = performance.now();
    const centerX = window.innerWidth / 2;
    const centerY = window.innerHeight / 3;

    const loop = (t: number) => {
      const dt = (t - t0) / 1000;
      const r = 120; // radius
      const x = centerX + r * Math.cos(dt * 0.7);
      const y = centerY + r * Math.sin(dt * 0.9);
      setPoint({ x, y, t: t });
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [enabled]);

  return point;
}
