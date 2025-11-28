import { useState, useEffect, useCallback, useRef } from 'react';
import { TextDisplay, TextDisplayHandle } from './components/TextDisplay';
import { EvidencePanel } from './components/EvidencePanel';
import { Header } from './components/Header';
import { GazeCursor, GazeCursorHandle } from './components/GazeCursor';
import { generateText, verifySpan, VerifySpanResponse, GazeEvent, getConfig, getEyeTrackerStatus } from './api/client';
import { gazeClient, GazeData } from './lib/gazeClient';

const TOPICS = [
    "Science and Technology",
    "Health and Wellness",
    "Social and Community Issues",
    "History and Culture",
    "Personal Development and Relationships"
];

function App() {
    const [text, setText] = useState<string>("");
    const [selectedTopic, setSelectedTopic] = useState<string>(TOPICS[0]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isTracking, setIsTracking] = useState(false);
    const [eyeTrackerConnected, setEyeTrackerConnected] = useState(false);
    const [eyeTrackerInfo, setEyeTrackerInfo] = useState<string>("");
    // Removed currentGaze state to prevent re-renders
    const [activeSpanId, setActiveSpanId] = useState<string | null>(null);
    const [dwellTimeMs, setDwellTimeMs] = useState(2000); // Default fallback

    const [verifiedSpans, setVerifiedSpans] = useState<Record<string, VerifySpanResponse>>({});

    // Verification state
    const [selectedSpanText, setSelectedSpanText] = useState<string | null>(null);
    const [verificationResult, setVerificationResult] = useState<VerifySpanResponse | null>(null);
    const [isVerifying, setIsVerifying] = useState(false);

    // Refs for imperative updates
    const gazeCursorRef = useRef<GazeCursorHandle>(null);
    const textDisplayRef = useRef<TextDisplayHandle>(null);

    // Stabilization state
    const stabilization = useRef<{ candidateSpanId: string | null; firstSeen: number }>({
        candidateSpanId: null,
        firstSeen: 0
    });

    // Gaze buffering
    const gazeBuffer = useRef<GazeEvent[]>([]);
    const gazeState = useRef<{ spanId: string | null; startTime: number; verified: boolean }>({
        spanId: null,
        startTime: 0,
        verified: false
    });

    // Connect to gaze stream
    useEffect(() => {
        gazeClient.connect();

        const unsubscribe = gazeClient.subscribe((data: GazeData) => {
            if (!isTracking) return;

            // Map normalized coordinates (0-1) to screen pixels
            const screenX = data.x * window.screen.width;
            const screenY = data.y * window.screen.height;

            // Map screen pixels to client (viewport) pixels
            // We subtract the window position from the screen position
            const clientX = screenX - window.screenX;

            // For Y, we also need to account for the browser UI (tabs, address bar)
            // window.outerHeight - window.innerHeight gives us the total UI height + borders
            // This is an approximation, but better than assuming fullscreen
            const browserUIHeight = window.outerHeight - window.innerHeight;
            const clientY = screenY - window.screenY - browserUIHeight;

            // Update cursor position directly without re-render
            if (gazeCursorRef.current) {
                gazeCursorRef.current.setPosition(clientX, clientY);
            }

            // Check for span intersection directly
            if (textDisplayRef.current) {
                textDisplayRef.current.checkGaze(clientX, clientY);
            }
        });

        return () => {
            unsubscribe();
            gazeClient.disconnect();
        };
    }, [isTracking]);

    // Fetch config
    useEffect(() => {
        getConfig().then(config => {
            setDwellTimeMs(config.verificationDwellTimeMs);
        }).catch(err => {
            console.error("Failed to load config", err);
        });
    }, []);

    // Check eye tracker status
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

    // Handle toggle tracking with eye tracker validation
    const handleToggleTracking = useCallback(async () => {
        if (!isTracking) {
            // Before starting tracking, check if eye tracker is connected
            const isConnected = await checkEyeTrackerStatus();
            if (!isConnected) {
                alert("No eye tracker detected. Please connect an eye tracker device and try again.");
                return;
            }
        }
        setIsTracking(!isTracking);
    }, [isTracking, checkEyeTrackerStatus]);

    // Periodic processing
    useEffect(() => {
        if (!isTracking) return;

        const interval = setInterval(async () => {
            if (gazeBuffer.current.length > 0) {
                // Clear buffer periodically if we were processing it
                // But since we removed uncertainty processing, maybe we don't need to do anything?
                // Or maybe we still want to clear it to avoid memory leaks if we were accumulating?
                // Actually, gazeBuffer is pushed to in handleSpanGaze.
                // If we don't process it, it will grow indefinitely?
                // handleSpanGaze pushes to gazeBuffer.
                // If we remove processGaze, we should probably stop pushing to buffer or clear it.
                gazeBuffer.current = [];
            }
        }, 2000); // Process every 2 seconds

        return () => clearInterval(interval);
    }, [isTracking]);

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

    const triggerVerification = useCallback(async (spanId: string, spanText: string) => {
        if (isVerifying) return;
        setSelectedSpanText(spanText);
        setIsVerifying(true);
        try {
            const res = await verifySpan(spanText, text);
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

    const handleSpanGaze = useCallback((spanId: string | null, spanText: string | null, timestamp: number, x: number, y: number) => {
        if (!isTracking) return;

        const currentSpanId = gazeState.current.spanId;

        // Stabilization logic
        if (spanId !== currentSpanId) {
            // We are looking at something new (or null)
            if (stabilization.current.candidateSpanId === spanId) {
                // We have been looking at this candidate for a while?
                if (timestamp - stabilization.current.firstSeen > 150) {
                    // Confirmed switch!
                    // If switching to null (lost gaze), reset state
                    if (spanId === null) {
                        gazeState.current = {
                            spanId: null,
                            startTime: 0,
                            verified: false
                        };
                        setActiveSpanId(null);
                    } else {
                        // Switching to a new span
                        gazeState.current = {
                            spanId,
                            startTime: timestamp,
                            verified: false
                        };
                        setActiveSpanId(spanId);
                    }
                    // Reset stabilization
                    stabilization.current = { candidateSpanId: null, firstSeen: 0 };
                }
            } else {
                // Start tracking new candidate
                stabilization.current = { candidateSpanId: spanId, firstSeen: timestamp };
            }
        } else {
            // We are looking at the current span (stable)
            stabilization.current = { candidateSpanId: null, firstSeen: 0 };

            // Process dwell time if we are on a valid span
            if (currentSpanId !== null) {
                const elapsed = timestamp - gazeState.current.startTime;
                if (!gazeState.current.verified && (elapsed >= dwellTimeMs)) {
                    gazeState.current.verified = true;
                    // Note: spanText might be null if we are processing a "stable" hit 
                    // but the current event passed null (unlikely if spanId matches, but possible if logic changes).
                    // Actually, if spanId matches currentSpanId, spanText should be valid for that span.
                    // But handleSpanGaze args come from the event.
                    if (spanText) {
                        triggerVerification(currentSpanId, spanText);
                    }
                }
            }
        }

        gazeBuffer.current.push({
            spanId: spanId || "unknown", // Fallback for buffer
            timestamp,
            rawX: x,
            rawY: y
        });
    }, [isTracking, triggerVerification, dwellTimeMs]);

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

            {/* Main Content */}
            <main className="flex-1 flex overflow-hidden">
                {/* Text Area */}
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

                {/* Sidebar */}
                <div className="w-96 bg-white border-l border-slate-200 shadow-2xl shadow-slate-200/50 z-20">
                    <EvidencePanel
                        selectedSpanText={selectedSpanText}
                        verificationResult={verificationResult}
                        isLoading={isVerifying}
                    />
                </div>
            </main>
            {/* Gaze Cursor */}
            {isTracking && (
                <GazeCursor ref={gazeCursorRef} />
            )}
        </div>
    );
}

export default App;
