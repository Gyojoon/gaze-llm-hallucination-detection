export const experimentConfig = {
  totalTrials: 24,
  typing: {
    initialDelayMsRange: [300, 800] as [number, number],
    charsPerTick: 3,
    tickMs: 30,
  },
  gaze: {
    useMock: false, // set to false to use real WebSocket
    websocketUrl: import.meta.env.VITE_GAZE_WS_URL
      || (import.meta.env.VITE_API_BASE_URL
        ? `${import.meta.env.VITE_API_BASE_URL.replace(/^http/, 'ws')}/ws/gaze`
        : 'ws://localhost:8002/ws/gaze'),
    smoothing: 0.2,
  },
};

export type ExperimentConfig = typeof experimentConfig;
