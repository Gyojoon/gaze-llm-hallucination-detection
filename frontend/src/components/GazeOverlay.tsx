import React, { useEffect } from 'react';
import { useMockGaze } from '../hooks/useMockGaze';
import { useGazeWebSocket } from '../hooks/useGazeWebSocket';
import { experimentConfig } from '../config';
import { recordGazePoint } from '../api/experiment';

interface Props {
  enabled: boolean;
  containerRef?: React.RefObject<HTMLDivElement>;
}

export const GazeOverlay: React.FC<Props> = ({ enabled }) => {
  const realGazeData = useGazeWebSocket(enabled);
  const mockGazeData = useMockGaze(enabled);
  const useReal = enabled && !!experimentConfig.gaze.websocketUrl && !experimentConfig.gaze.useMock;
  const gaze = useReal ? realGazeData : mockGazeData;

  // Record gaze points to buffer when enabled
  useEffect(() => {
    if (enabled && gaze) {
      // Convert viewport pixels to normalized 0-1 coordinates
      const xNorm = gaze.x / window.innerWidth;
      const yNorm = gaze.y / window.innerHeight;
      recordGazePoint(xNorm, yNorm, gaze.t);
    }
  }, [enabled, gaze]);

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {enabled && gaze && (
        <div
          style={{ left: gaze.x - 8, top: gaze.y - 8 }}
          className="absolute w-4 h-4 rounded-full bg-pink-500/80 ring-2 ring-pink-300 shadow-md"
        />
      )}
    </div>
  );
};

