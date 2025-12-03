import { useEffect, useRef, useState } from 'react';
import { experimentConfig } from '../config';

export interface GazePoint {
  x: number; // viewport px
  y: number; // viewport px
  t: number; // timestamp ms
}

// Expects backend to send { x: number, y: number, timestamp: number } with x,y normalized 0..1
export function useGazeWebSocket(enabled: boolean) {
  const [point, setPoint] = useState<GazePoint | null>(null);
  const wsRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    if (!enabled || !experimentConfig.gaze.websocketUrl) return;

    const url = experimentConfig.gaze.websocketUrl;
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      // connected
    };
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data);
        const xNorm = Number(data.x);
        const yNorm = Number(data.y);
        const timestamp = Number(data.timestamp) ?? Date.now();
        if (!isFinite(xNorm) || !isFinite(yNorm)) return;

        // Map normalized coords to client viewport
        const clientX = xNorm * window.innerWidth;
        const clientY = yNorm * window.innerHeight;
        setPoint({ x: clientX, y: clientY, t: timestamp });
      } catch {
        // ignore
      }
    };
    ws.onerror = () => {
      // ignore for now
    };
    ws.onclose = () => {
      wsRef.current = null;
    };

    return () => {
      ws.close();
    };
  }, [enabled]);

  return point;
}
