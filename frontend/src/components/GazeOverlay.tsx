import React, { useEffect } from 'react';
import { useMockGaze } from '../hooks/useMockGaze';
import { useGazeWebSocket } from '../hooks/useGazeWebSocket';
import { experimentConfig } from '../config';
import { recordGazePoint } from '../api/experiment';

interface Props {
  enabled: boolean;
  containerRef?: React.RefObject<HTMLDivElement>;
  showGazeDot?: boolean;
}

export const GazeOverlay: React.FC<Props> = ({ enabled, showGazeDot }) => {
  const shouldFetch = enabled || !!showGazeDot;
  const realGazeData = useGazeWebSocket(shouldFetch);
  const mockGazeData = useMockGaze(shouldFetch);
  const useReal = shouldFetch && !!experimentConfig.gaze.websocketUrl && !experimentConfig.gaze.useMock;
  const gaze = useReal ? realGazeData : mockGazeData;

  const [debugInfo, setDebugInfo] = React.useState<{ targetId?: string; wordText?: string } | null>(null);

  // Record gaze points to buffer when enabled
  useEffect(() => {
    if (!gaze) return;

    // Hit testing: Check for element under gaze
    let targetId: string | undefined;
    let wordText: string | undefined;

    // We always perform hit testing if we have gaze data, 
    // because we might need it for recording OR debugging.
    const element = document.elementFromPoint(gaze.x, gaze.y);
    if (element) {
      const wordElement = element.closest('[data-word-id]');
      if (wordElement) {
        targetId = wordElement.getAttribute('data-word-id') || undefined;
        wordText = wordElement.textContent || undefined;
      }
    }

    // Update debug state if visualization is enabled
    if (showGazeDot) {
      setDebugInfo({ targetId, wordText });
    }

    // Record data if experiment recording is enabled
    if (enabled) {
      const xNorm = gaze.x / window.innerWidth;
      const yNorm = gaze.y / window.innerHeight;
      recordGazePoint(xNorm, yNorm, gaze.t, targetId);
    }
  }, [enabled, gaze, showGazeDot]);

  if (!showGazeDot || !gaze) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50">
      {/* Red Dot Cursor */}
      <div
        className="absolute w-4 h-4 bg-red-500 rounded-full opacity-70 transform -translate-x-1/2 -translate-y-1/2 shadow-sm border border-white"
        style={{
          left: gaze.x,
          top: gaze.y,
          transition: 'left 0.05s linear, top 0.05s linear'
        }}
      />

      {/* Debug Info Box */}
      <GazeDebugDisplay
        x={gaze.x}
        y={gaze.y}
        targetId={debugInfo?.targetId}
        wordText={debugInfo?.wordText}
      />
    </div>
  );
};

// Sub-component for the debug display
const GazeDebugDisplay: React.FC<{ x: number; y: number; targetId?: string; wordText?: string }> = ({
  x, y, targetId, wordText
}) => (
  <div className="fixed bottom-4 left-4 bg-black/80 text-white p-3 rounded-lg text-xs font-mono z-50 shadow-lg backdrop-blur-sm border border-white/10">
    <div className="flex gap-4 mb-1">
      <span className="text-gray-400">X: <span className="text-white">{Math.round(x)}</span></span>
      <span className="text-gray-400">Y: <span className="text-white">{Math.round(y)}</span></span>
    </div>
    {targetId && (
      <div className="border-t border-white/20 pt-1 mt-1">
        <div className="flex flex-col gap-0.5">
          <span className="text-green-400 font-semibold">ID: {targetId}</span>
          {wordText && (
            <span className="text-yellow-300 truncate max-w-[200px]">
              "{wordText}"
            </span>
          )}
        </div>
      </div>
    )}
  </div>
);

