import axios from 'axios';

const api = axios.create({
    baseURL: '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

export interface GenerateTextResponse {
    text: string;
}

export interface SpanUncertainty {
    spanId: string;
    uncertaintyScore: number;
    reason?: string;
}

export interface ProcessGazeResponse {
    uncertainSpans: SpanUncertainty[];
}

export interface RetrievedSource {
    title: string;
    url: string;
    snippet: string;
    score: number;
}

export interface VerifySpanResponse {
    verdict: string;
    explanation?: string;
    searchEntryPoint?: string;
    sources: RetrievedSource[];
}

export const generateText = async (prompt?: string) => {
    const response = await api.post<GenerateTextResponse>('/generate_text', { prompt });
    return response.data;
};

export interface GazeEvent {
    spanId: string;
    timestamp: number;
    rawX: number;
    rawY: number;
}

export const processGaze = async (events: GazeEvent[]) => {
    const response = await api.post<ProcessGazeResponse>('/process_gaze', { events });
    return response.data;
};

export const verifySpan = async (spanText: string, context: string) => {
    const response = await api.post<VerifySpanResponse>('/verify_span', { spanText, context });
    return response.data;
};

export interface AppConfig {
    verificationDwellTimeMs: number;
}

export const getConfig = async () => {
    const response = await api.get<AppConfig>('/config');
    return response.data;
};

export interface EyeTrackerStatusResponse {
    isConnected: boolean;
    deviceInfo?: string;
    error?: string;
}

export const getEyeTrackerStatus = async () => {
    const response = await api.get<EyeTrackerStatusResponse>('/eye_tracker_status');
    return response.data;
};
