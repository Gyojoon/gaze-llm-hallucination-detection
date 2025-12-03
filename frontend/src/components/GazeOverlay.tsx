import React from 'react';
import { useMockGaze } from '../hooks/useMockGaze';
import { useGazeWebSocket } from '../hooks/useGazeWebSocket';
import { experimentConfig } from '../config';

interface Props {
  enabled: boolean;
  containerRef?: React.RefObject<HTMLDivElement>;
}

export const GazeOverlay: React.FC<Props> = ({ enabled }) => {
  const useReal = enabled && !!experimentConfig.gaze.websocketUrl && !experimentConfig.gaze.useMock;
  const gaze = useReal ? useGazeWebSocket(enabled) : useMockGaze(enabled);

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
