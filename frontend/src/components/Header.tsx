import React from 'react';
import { Play, Square, RefreshCw, AlertCircle } from 'lucide-react';

interface HeaderProps {
    isTracking: boolean;
    isGenerating: boolean;
    onGenerate: () => void;
    onToggleTracking: () => void;
    topics: string[];
    selectedTopic: string;
    onTopicChange: (topic: string) => void;
    eyeTrackerConnected: boolean;
    eyeTrackerInfo?: string;
}

export const Header: React.FC<HeaderProps> = ({
    isTracking,
    isGenerating,
    onGenerate,
    onToggleTracking,
    topics,
    selectedTopic,
    onTopicChange,
    eyeTrackerConnected,
    eyeTrackerInfo
}) => {
    return (
        <header className="sticky top-0 z-40 w-full backdrop-blur-lg bg-white/80 border-b border-slate-200/60 supports-[backdrop-filter]:bg-white/60">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex h-16 items-center justify-between">
                    <div className="flex items-center gap-3">
                        <img src="/tum_logo.png" alt="TUM Logo" className="h-10 w-auto mr-2" />
                        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-700 tracking-tight">
                            Gaze-Based LLM Hallucination Detection
                        </h1>
                    </div>

                    <div className="flex items-center gap-4">
                        <select
                            className="px-3 py-2 border rounded-lg text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                            value={selectedTopic}
                            onChange={e => onTopicChange(e.target.value)}
                            disabled={isGenerating}
                        >
                            {topics.map(topic => (
                                <option key={topic} value={topic}>{topic}</option>
                            ))}
                        </select>
                        {isTracking && eyeTrackerConnected && (
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border bg-emerald-50 text-emerald-700 border-emerald-200" title={eyeTrackerInfo}>
                                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                Eye Tracker Connected
                            </div>
                        )}
                        {isTracking && !eyeTrackerConnected && (
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border bg-amber-50 text-amber-700 border-amber-200">
                                <AlertCircle className="w-3 h-3" />
                                No Eye Tracker Detected
                            </div>
                        )}

                        <button
                            onClick={onGenerate}
                            disabled={isGenerating}
                            className="group flex items-center gap-2 px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg font-medium transition-all shadow-sm hover:shadow disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isGenerating ? (
                                <RefreshCw className="w-4 h-4 animate-spin text-blue-600" />
                            ) : (
                                <RefreshCw className="w-4 h-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                            )}
                            Generate Text
                        </button>

                        <button
                            onClick={onToggleTracking}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all shadow-md hover:shadow-lg active:scale-95 ${isTracking
                                ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20'
                                : 'bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20'
                                }`}
                        >
                            {isTracking ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                            {isTracking ? 'Stop Tracking' : 'Start Tracking'}
                        </button>
                    </div>
                </div>
            </div>
        </header>
    );
};
