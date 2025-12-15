import { useState, useEffect, useCallback, useRef } from 'react';
import { TextDisplay, TextDisplayHandle } from './components/TextDisplay';
import { EvidencePanel } from './components/EvidencePanel';
import { Header } from './components/Header';
import { GazeCursor, GazeCursorHandle } from './components/GazeCursor';
import { ConnectionStatus } from './components/ConnectionStatus';
import { generateText, verifySpan, VerifySpanResponse, getConfig, getEyeTrackerStatus, createSession, endSession, postGazeEvents, GazeEventIn } from './api/client';
import { gazeClient, GazeData } from './lib/gazeClient';

const TOPICS = [
    "Science and Technology",
    "Health and Wellness",
    "Social and Community Issues",
    "History and Culture",
    "Personal Development and Relationships"
];

function AppVerification() {
    const [text, setText] = useState<string>("");
    const [selectedTopic, setSelectedTopic] = useState<string>(TOPICS[0]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isTracking, setIsTracking] = useState(false);
    const [sessionId, setSessionId] = useState<number | null>(null);
    const [eyeTrackerConnected, setEyeTrackerConnected] = useState(false);
    const [eyeTrackerInfo, setEyeTrackerInfo] = useState<string>("");
    const [activeSpanId, setActiveSpanId] = useState<string | null>(null);
    const [dwellTimeMs, setDwellTimeMs] = useState(2000);
    const [verifiedSpans, setVerifiedSpans] = useState<Record<string, VerifySpanResponse>>({});

    const [selectedSpanText, setSelectedSpanText] = useState<string | null>(null);
    const [verificationResult, setVerificationResult] = useState<VerifySpanResponse | null>(null);
    const [isVerifying, setIsVerifying] = useState(false);

    const gazeCursorRef = useRef<GazeCursorHandle>(null);
    const textDisplayRef = useRef<TextDisplayHandle>(null);
    const currentSpanRef = useRef<{ id: string | null; text: string | null }>({ id: null, text: null });
    const batchRef = useRef<GazeEventIn[]>([]);
    const flushingRef = useRef<boolean>(false);

    const stabilization = useRef<{ candidateSpanId: string | null; firstSeen: number }>({
        candidateSpanId: null,
        firstSeen: 0
    });

    const gazeState = useRef<{ spanId: string | null; startTime: number; verified: boolean }>({
        spanId: null,
        startTime: 0,
        verified: false
    });

    useEffect(() => {
        gazeClient.connect();

        const unsubscribe = gazeClient.subscribe((data: GazeData) => {
            if (!isTracking) return;

            const screenX = data.x * window.screen.width;
            const screenY = data.y * window.screen.height;
            const browserUIHeight = window.outerHeight - window.innerHeight;
            const clientX = screenX - window.screenX;
            const clientY = screenY - window.screenY - browserUIHeight;

            if (gazeCursorRef.current) {
                gazeCursorRef.current.setPosition(clientX, clientY);
            }

            if (textDisplayRef.current) {
                textDisplayRef.current.checkGaze(clientX, clientY);
            }

            if (sessionId !== null) {
                batchRef.current.push({
                    timestamp: data.timestamp,
                    x: data.x,
                    y: data.y,
                    screen_x: clientX,
                    screen_y: clientY,
                    span_id: currentSpanRef.current.id ?? undefined,
                    span_text: currentSpanRef.current.text ?? undefined,
                });
            }
        });

        return () => {
            unsubscribe();
            gazeClient.disconnect();
        };
    }, [isTracking, sessionId]);

    useEffect(() => {
        getConfig().then(config => {
            setDwellTimeMs(config.verificationDwellTimeMs);
        }).catch(err => {
            console.error("Failed to load config", err);
        });
    }, []);

    const checkEyeTrackerStatus = useCallback(async () => {
        try {
            const status = await getEyeTrackerStatus();
            setEyeTrackerConnected(status.isConnected);
            setEyeTrackerInfo(status.deviceInfo || status.error || "");
            return status.isConnected;
        } catch (err) {
            console.error("Failed to check eye tracker status", err);
            setEyeTrackerConnected(false);
            setEyeTrackerInfo("Failed to check status");
            return false;
        }
    }, []);

    const handleToggleTracking = useCallback(async () => {
        if (!isTracking) {
            const isConnected = await checkEyeTrackerStatus();
            if (!isConnected) {
                alert("No eye tracker detected. Please connect an eye tracker device and try again.");
                return;
            }
            try {
                const session = await createSession({
                    session_metadata: { topic: selectedTopic, startedFrom: 'frontend-verification' }
                });
                setSessionId(session.id);
                setIsTracking(true);
            } catch (e) {
                console.error('Failed to create session', e);
                alert('Failed to start tracking session. Check backend logs.');
            }
        } else {
            setIsTracking(false);
            if (sessionId !== null) {
                try {
                    await endSession(sessionId, 'Stopped from frontend');
                } catch (e) {
                    console.error('Failed to end session', e);
                } finally {
                    setSessionId(null);
                }
            }
        }
    }, [isTracking, checkEyeTrackerStatus, selectedTopic, sessionId]);

    const handleGenerateText = async () => {
        setIsGenerating(true);
        try {
            const res = await generateText(selectedTopic);
            setText(res.text);
            setVerificationResult(null);
            setVerifiedSpans({});
        } catch (e) {
            console.error(e);
            alert("Failed to generate text");
        } finally {
            setIsGenerating(false);
        }
    };

    const triggerVerification = useCallback(async (spanId: string, spanText: string, dwellTime?: number) => {
        if (isVerifying) return;
        setSelectedSpanText(spanText);
        setIsVerifying(true);
        try {
            const res = await verifySpan(
                spanText, 
                text, 
                spanId, 
                dwellTime ? 'dwell' : 'manual',
                dwellTime
            );
            setVerificationResult(res);
            setVerifiedSpans(prev => ({
                ...prev,
                [spanId]: res
            }));
        } catch (e) {
            console.error(e);
        } finally {
            setIsVerifying(false);
        }
    }, [text, isVerifying]);

    const handleSpanGaze = useCallback((spanId: string | null, spanText: string | null, timestamp: number) => {
        if (!isTracking) return;

        const currentSpanId = gazeState.current.spanId;

        if (spanId !== currentSpanId) {
            if (stabilization.current.candidateSpanId === spanId) {
                if (timestamp - stabilization.current.firstSeen > 150) {
                    if (spanId === null) {
                        gazeState.current = { spanId: null, startTime: 0, verified: false };
                        setActiveSpanId(null);
                        currentSpanRef.current = { id: null, text: null };
                    } else {
                        gazeState.current = { spanId, startTime: timestamp, verified: false };
                        setActiveSpanId(spanId);
                        currentSpanRef.current = { id: spanId, text: spanText };
                    }
                    stabilization.current = { candidateSpanId: null, firstSeen: 0 };
                }
            } else {
                stabilization.current = { candidateSpanId: spanId, firstSeen: timestamp };
            }
        } else {
            stabilization.current = { candidateSpanId: null, firstSeen: 0 };

            if (currentSpanId !== null) {
                const elapsed = timestamp - gazeState.current.startTime;
                if (!gazeState.current.verified && (elapsed >= dwellTimeMs)) {
                    gazeState.current.verified = true;
                    if (spanText) {
                        triggerVerification(currentSpanId, spanText, elapsed);
                    }
                }
            }
        }
    }, [isTracking, triggerVerification, dwellTimeMs]);

    useEffect(() => {
        const interval = setInterval(async () => {
            if (!isTracking || sessionId === null) return;
            if (flushingRef.current) return;
            if (batchRef.current.length === 0) return;

            const toSend = batchRef.current;
            batchRef.current = [];
            flushingRef.current = true;
            try {
                await postGazeEvents(sessionId, toSend);
            } catch (e) {
                batchRef.current.unshift(...toSend);
                console.error('Failed to post gaze events', e);
            } finally {
                flushingRef.current = false;
            }
        }, 1000);

        return () => clearInterval(interval);
    }, [isTracking, sessionId]);

    const handleSpanClick = (spanId: string, spanText: string) => {
        if (verifiedSpans[spanId]) {
            setSelectedSpanText(spanText);
            setVerificationResult(verifiedSpans[spanId]);
        }
    };

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900 selection:bg-blue-100 selection:text-blue-900">
            <Header
                isTracking={isTracking}
                isGenerating={isGenerating}
                onGenerate={handleGenerateText}
                onToggleTracking={handleToggleTracking}
                topics={TOPICS}
                selectedTopic={selectedTopic}
                onTopicChange={setSelectedTopic}
                eyeTrackerConnected={eyeTrackerConnected}
                eyeTrackerInfo={eyeTrackerInfo}
            />

            <main className="flex-1 flex overflow-hidden">
                <div className="flex-1 overflow-y-auto p-4 sm:p-8 lg:p-12 flex justify-center bg-slate-50/50">
                    <div className="w-full max-w-3xl animate-in fade-in slide-in-from-bottom-4 duration-700">
                        {text ? (
                            <TextDisplay
                                ref={textDisplayRef}
                                text={text}
                                verifiedSpans={verifiedSpans}
                                activeSpanId={activeSpanId}
                                onSpanGaze={handleSpanGaze}
                                onSpanClick={handleSpanClick}
                            />
                        ) : (
                            <div className="h-96 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4">
                                    <span className="text-3xl">✨</span>
                                </div>
                                <p className="text-lg font-medium text-slate-500">Ready to generate</p>
                                <p className="text-sm text-slate-400 mt-1">Click "Generate Text" to start the session.</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="w-96 bg-white border-l border-slate-200 shadow-2xl shadow-slate-200/50 z-20">
                    <EvidencePanel
                        selectedSpanText={selectedSpanText}
                        verificationResult={verificationResult}
                        isLoading={isVerifying}
                    />
                </div>
            </main>

            {isTracking && (
                <GazeCursor ref={gazeCursorRef} />
            )}
            <ConnectionStatus />
        </div>
    );
}

export default AppVerification;
