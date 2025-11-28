import React from 'react';
import { VerifySpanResponse } from '../api/client';
import { AlertTriangle, CheckCircle, HelpCircle, ExternalLink } from 'lucide-react';

interface EvidencePanelProps {
    selectedSpanText: string | null;
    verificationResult: VerifySpanResponse | null;
    isLoading: boolean;
}

export const EvidencePanel: React.FC<EvidencePanelProps> = ({
    selectedSpanText,
    verificationResult,
    isLoading
}) => {
    if (!selectedSpanText) {
        return (
            <div className="h-full flex items-center justify-center text-slate-400 p-4 text-center">
                <p>Select a text segment to view evidence.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-white border-l border-slate-200 p-6 overflow-y-auto">
            <div className="flex items-center gap-2 mb-6">
                <div className="w-1 h-6 bg-blue-600 rounded-full" />
                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Verification</h3>
            </div>

            <div className="mb-8">
                <h4 className="text-xs font-semibold text-slate-400 mb-3 uppercase tracking-wide">Selected Text</h4>
                <div className="relative group">
                    <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg opacity-20 group-hover:opacity-40 transition duration-200 blur"></div>
                    <p className="relative text-sm text-slate-700 italic bg-white p-4 rounded-lg border border-slate-100 shadow-sm leading-relaxed">
                        "{selectedSpanText}"
                    </p>
                </div>
            </div>

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-12 space-y-4">
                    <div className="relative">
                        <div className="w-12 h-12 border-4 border-blue-100 rounded-full animate-spin border-t-blue-600"></div>
                        <div className="absolute inset-0 flex items-center justify-center">
                            <div className="w-2 h-2 bg-blue-600 rounded-full"></div>
                        </div>
                    </div>
                    <p className="text-sm text-slate-500 font-medium animate-pulse">Verifying content...</p>
                </div>
            ) : verificationResult ? (
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    {/* Verdict Card */}
                    <div className={`p-5 rounded-xl border-2 shadow-sm transition-all ${verificationResult.verdict === 'Contradicted' ? 'bg-red-50/50 border-red-100 shadow-red-100' :
                        verificationResult.verdict === 'Supported' ? 'bg-emerald-50/50 border-emerald-100 shadow-emerald-100' :
                            'bg-amber-50/50 border-amber-100 shadow-amber-100'
                        }`}>
                        <div className="flex items-center gap-3 mb-4">
                            <div className={`p-2 rounded-lg ${verificationResult.verdict === 'Contradicted' ? 'bg-red-100 text-red-600' :
                                verificationResult.verdict === 'Supported' ? 'bg-emerald-100 text-emerald-600' :
                                    'bg-amber-100 text-amber-600'
                                }`}>
                                {verificationResult.verdict === 'Contradicted' ? (
                                    <AlertTriangle className="w-5 h-5" />
                                ) : verificationResult.verdict === 'Supported' ? (
                                    <CheckCircle className="w-5 h-5" />
                                ) : (
                                    <HelpCircle className="w-5 h-5" />
                                )}
                            </div>
                            <div>
                                <h4 className={`font-bold text-lg leading-none ${verificationResult.verdict === 'Contradicted' ? 'text-red-900' :
                                    verificationResult.verdict === 'Supported' ? 'text-emerald-900' :
                                        'text-amber-900'
                                    }`}>
                                    {verificationResult.verdict}
                                </h4>
                            </div>
                        </div>

                        {verificationResult.explanation && (
                            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm text-slate-700 leading-relaxed">
                                {verificationResult.explanation}
                            </div>
                        )}

                    </div>

                    {/* Sources */}
                    <div>
                        <div className="flex items-center justify-between mb-4">
                            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Verified Sources</h4>

                        </div>
                        <div className="space-y-3">
                            {verificationResult.sources.map((source, idx) => (
                                <a
                                    key={idx}
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block group bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200"
                                >
                                    <div className="flex items-start justify-between gap-2 mb-2">
                                        <h5 className="text-sm font-semibold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-1">
                                            {source.title}
                                        </h5>
                                        <ExternalLink className="w-3 h-3 text-slate-400 group-hover:text-blue-500 flex-shrink-0 mt-1" />
                                    </div>
                                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed group-hover:text-slate-600">
                                        {source.snippet}
                                    </p>
                                </a>
                            ))}
                            {verificationResult.sources.length === 0 && (
                                <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                                    <p className="text-sm text-slate-500">No sources found for this claim.</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Search Entry Point (Google Search Suggestions) */}
                    {verificationResult.searchEntryPoint && (
                        <div
                            className="search-entry-point mt-6"
                            dangerouslySetInnerHTML={{ __html: verificationResult.searchEntryPoint }}
                        />
                    )}
                </div>
            ) : null}
        </div>
    );
};
