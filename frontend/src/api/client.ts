import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL
        ? `${import.meta.env.VITE_API_BASE_URL}/api`
        : '/api',
    headers: {
        'Content-Type': 'application/json',
    },
});

console.log('API Base URL:', api.defaults.baseURL);

export interface GenerateTextResponse {
    text: string;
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

export const verifySpan = async (
    spanText: string,
    context: string,
    spanId?: string,
    triggeredBy: string = 'manual',
    dwellTimeMs?: number
) => {
    const response = await api.post<VerifySpanResponse>('/verify_span', {
        spanText,
        context,
        spanId,
        triggeredBy,
        dwellTimeMs
    });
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

// Session management
export interface SessionCreateRequest {
    participant_id?: string;
    session_metadata?: Record<string, unknown>;
}

export interface SessionResponse {
    id: number;
    session_id: string;
    participant_id?: string;
    start_time: string;
    end_time?: string;
    eye_tracker_model?: string;
    eye_tracker_serial?: string;
}

export const createSession = async (payload: SessionCreateRequest = {}) => {
    const response = await api.post<SessionResponse>('/sessions', payload);
    return response.data;
};

export const endSession = async (sessionId: number, notes?: string) => {
    const response = await api.post(`/sessions/${sessionId}/end`, { notes });
    return response.data as { message: string };
};

// Session data export
export interface TextGeneration {
    id: number;
    timestamp: string;
    prompt: string;
    generated_text: string;
    model_name?: string;
    is_active: boolean;
}

export interface SessionStatistics {
    session_id: number;
    session_uuid: string;
    start_time: string;
    end_time?: string;
    gaze_events: number;
    verifications: number;
    spans_tracked: number;
    verdict_breakdown: Record<string, number>;
    average_dwell_time_ms: number;
    uncertain_spans: number;
}

export const getTextGenerations = async (sessionId: number) => {
    const response = await api.get<TextGeneration[]>(`/sessions/${sessionId}/text_generations`);
    return response.data;
};

export const getSessionStatistics = async (sessionId: number) => {
    const response = await api.get<SessionStatistics>(`/sessions/${sessionId}/statistics`);
    return response.data;
};

export const getAllSessions = async () => {
    const response = await api.get<SessionResponse[]>('/sessions');
    return response.data;
};

// Gaze ingestion
export interface GazeEventIn {
    timestamp: number;
    x: number;
    y: number;
    screen_x?: number;
    screen_y?: number;
    left_validity?: boolean;
    right_validity?: boolean;
    span_id?: string;
    span_text?: string;
}

export const postGazeEvents = async (sessionId: number, events: GazeEventIn[]) => {
    if (!events.length) return { saved: 0 } as { saved: number };
    const response = await api.post<{ saved: number }>(`/sessions/${sessionId}/gaze_events`, { events });
    return response.data;
};
