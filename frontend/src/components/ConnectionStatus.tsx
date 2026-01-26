import { useEffect, useState } from 'react';

interface ConnectionStatus {
  backend: 'connected' | 'disconnected' | 'checking';
  eyeTracker: 'connected' | 'disconnected' | 'checking';
  backendUrl: string;
}

interface Props {
  showGazeDot?: boolean;
  onToggleGaze?: () => void;
}

export function ConnectionStatus({ showGazeDot, onToggleGaze }: Props) {
  const [status, setStatus] = useState<ConnectionStatus>({
    backend: 'checking',
    eyeTracker: 'checking',
    backendUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8002'
  });
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      const baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8002';
      console.log('[ConnectionStatus] VITE_API_BASE_URL:', import.meta.env.VITE_API_BASE_URL);
      console.log('[ConnectionStatus] Resolved baseUrl:', baseUrl);

      // Check backend health
      try {
        const healthRes = await fetch(`${baseUrl}/api/health`, {
          method: 'GET',
          signal: AbortSignal.timeout(10000)
        });
        const backendOk = healthRes.ok;

        // Check eye tracker status
        let eyeTrackerOk = false;
        try {
          const eyeRes = await fetch(`${baseUrl}/api/eye_tracker_status`, {
            method: 'GET',
            signal: AbortSignal.timeout(10000)
          });
          if (eyeRes.ok) {
            const data = await eyeRes.json();
            eyeTrackerOk = data.isConnected === true;
          }
        } catch {
          eyeTrackerOk = false;
        }

        setStatus({
          backend: backendOk ? 'connected' : 'disconnected',
          eyeTracker: eyeTrackerOk ? 'connected' : 'disconnected',
          backendUrl: baseUrl
        });
      } catch {
        setStatus(prev => ({
          ...prev,
          backend: 'disconnected',
          eyeTracker: 'disconnected'
        }));
      }
    };

    // Check immediately
    checkConnection();

    // Check every 10 seconds
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  const getStatusColor = (state: 'connected' | 'disconnected' | 'checking') => {
    switch (state) {
      case 'connected': return 'bg-green-500';
      case 'disconnected': return 'bg-red-500';
      case 'checking': return 'bg-yellow-500';
    }
  };

  const getStatusText = (state: 'connected' | 'disconnected' | 'checking') => {
    switch (state) {
      case 'connected': return '✓';
      case 'disconnected': return '✗';
      case 'checking': return '...';
    }
  };

  const allConnected = status.backend === 'connected' && status.eyeTracker === 'connected';
  const anyDisconnected = status.backend === 'disconnected' || status.eyeTracker === 'disconnected';

  return (
    <div className="fixed top-4 right-4 z-50 flex gap-2">
      {onToggleGaze && (
        <button
          onClick={onToggleGaze}
          className={`
            flex items-center justify-center w-10 h-10 rounded-lg shadow-lg
            transition-all duration-200 text-white
            ${showGazeDot ? 'bg-blue-600 hover:bg-blue-700' : 'bg-gray-400 hover:bg-gray-500'}
          `}
          title={showGazeDot ? "Hide Gaze" : "Show Gaze"}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            {showGazeDot ? (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            ) : (
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.542-7a10.05 10.05 0 011.575-3.088M7.2 7.2l9.6 9.6M2.5 2.5l19 19M9.88 9.88a3 3 0 104.24 4.24" />
            )}
          </svg>
        </button>
      )}

      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg
          transition-all duration-200 text-white text-sm font-medium
          ${allConnected ? 'bg-green-600 hover:bg-green-700' : ''}
          ${anyDisconnected ? 'bg-red-600 hover:bg-red-700 animate-pulse' : ''}
          ${status.backend === 'checking' ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
        `}
      >
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${getStatusColor(status.backend)}`} />
          <span className="text-xs">
            {allConnected ? 'Connected' : anyDisconnected ? 'Check Connection' : 'Checking...'}
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="absolute top-full right-0 mt-2 bg-white rounded-lg shadow-xl border border-gray-200 p-4 min-w-[280px]">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Backend</span>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(status.backend)}`} />
                <span className="text-sm font-mono text-gray-600">
                  {getStatusText(status.backend)} {status.backend}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Eye Tracker</span>
              <div className="flex items-center gap-2">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(status.eyeTracker)}`} />
                <span className="text-sm font-mono text-gray-600">
                  {getStatusText(status.eyeTracker)} {status.eyeTracker}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-200">
              <div className="text-xs text-gray-500 break-all">
                <span className="font-medium">URL:</span> {status.backendUrl}
              </div>
            </div>

            {anyDisconnected && (
              <div className="pt-2 border-t border-gray-200">
                <div className="text-xs text-red-600 space-y-1">
                  <p className="font-medium">Troubleshooting:</p>
                  {status.backend === 'disconnected' && (
                    <p>• Check backend is running on port 8002</p>
                  )}
                  {status.eyeTracker === 'disconnected' && (
                    <p>• Start the local bridge (scripts/gaze_bridge.py) and check Tobii USB connection</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
