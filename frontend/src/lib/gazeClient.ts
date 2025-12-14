export interface GazeData {
    x: number;
    y: number;
    timestamp: number;
}

type GazeCallback = (data: GazeData) => void;

export class GazeClient {
    private ws: WebSocket | null = null;
    private listeners: GazeCallback[] = [];
    private isConnected = false;

    get connected() {
        return this.isConnected;
    }

    connect() {
        if (this.ws) return;

        // Use relative URL for WebSocket to work with Vite proxy
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        this.ws = new WebSocket(`${protocol}//${host}/ws/gaze`);

        this.ws.onopen = () => {
            // Lazy import to avoid circular deps
            import('./logger').then(({ debug }) => debug('Gaze WebSocket connected'));
            this.isConnected = true;
        };

        this.ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                this.notifyListeners(data);
            } catch (e) {
                console.error('Error parsing gaze data', e);
            }
        };

            this.ws.onclose = () => {
            import('./logger').then(({ debug }) => debug('Gaze WebSocket disconnected'));
            this.isConnected = false;
            this.ws = null;
        };
    }

    disconnect() {
        if (this.ws) {
            this.ws.close();
            this.ws = null;
            this.isConnected = false;
        }
    }

    subscribe(callback: GazeCallback) {
        this.listeners.push(callback);
        return () => {
            this.listeners = this.listeners.filter(l => l !== callback);
        };
    }

    private notifyListeners(data: GazeData) {
        this.listeners.forEach(l => l(data));
    }
}

export const gazeClient = new GazeClient();
