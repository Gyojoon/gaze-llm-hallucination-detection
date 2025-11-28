import { useMemo, useRef, useImperativeHandle, forwardRef } from 'react';
import { cn } from '../lib/utils';
import { VerifySpanResponse } from '../api/client';

interface TextDisplayProps {
    text: string;
    verifiedSpans: Record<string, VerifySpanResponse>;
    activeSpanId: string | null;
    onSpanGaze: (spanId: string | null, text: string | null, timestamp: number, x: number, y: number) => void;
    onSpanClick: (spanId: string, text: string) => void;
}

export interface TextDisplayHandle {
    checkGaze: (x: number, y: number) => void;
}

export const TextDisplay = forwardRef<TextDisplayHandle, TextDisplayProps>(({
    text,
    verifiedSpans,
    activeSpanId,
    onSpanGaze,
    onSpanClick
}, ref) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const spanRefs = useRef<Map<string, HTMLSpanElement>>(new Map());

    // Split text into sentences for granularity
    const spans = useMemo(() => {
        if (!text) return [];
        // Simple split by sentence endings, keeping the delimiter
        const matches = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [];
        return matches.map((s, i) => ({
            id: `span-${i}`,
            text: s.trim()
        }));
    }, [text]);

    // Expose checkGaze method to parent
    useImperativeHandle(ref, () => ({
        checkGaze: (x: number, y: number) => {
            if (!containerRef.current) return;

            // Find which span is under the gaze
            let foundSpanId: string | null = null;

            for (const [id, el] of spanRefs.current) {
                const rect = el.getBoundingClientRect();
                if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
                    foundSpanId = id;
                    break;
                }
            }

            if (foundSpanId) {
                const span = spans.find(s => s.id === foundSpanId);
                if (span) {
                    onSpanGaze(foundSpanId, span.text, Date.now(), x, y);
                }
            } else {
                // Notify when gaze leaves any span
                onSpanGaze(null, null, Date.now(), x, y);
            }
        }
    }), [onSpanGaze, spans]);

    return (
        <div ref={containerRef} className="prose prose-lg max-w-none p-8 sm:p-12 bg-white rounded-2xl shadow-xl shadow-slate-200/50 leading-loose border border-slate-100">
            {spans.map((span) => {
                const verification = verifiedSpans[span.id];

                let bgClass = "bg-slate-100"; // Default: Light Grey (Not checked yet)

                if (verification) {
                    if (verification.verdict === 'Contradicted') {
                        bgClass = "bg-red-100"; // Checked and disputed
                    } else if (verification.verdict === 'Supported') {
                        bgClass = "bg-green-100"; // Checked and confirmed
                    } else {
                        bgClass = "bg-amber-100"; // Unclear/Mixed
                    }
                }

                const isActive = activeSpanId === span.id;

                return (
                    <span
                        key={span.id}
                        id={span.id}
                        ref={el => {
                            if (el) spanRefs.current.set(span.id, el);
                            else spanRefs.current.delete(span.id);
                        }}
                        onClick={() => onSpanClick(span.id, span.text)}
                        className={cn(
                            "transition-all duration-200 cursor-pointer px-1.5 py-0.5 rounded-md mx-0.5 relative group",
                            bgClass,
                            isActive ? "ring-2 ring-blue-400 ring-offset-1" : "hover:ring-2 hover:ring-blue-200 hover:ring-offset-1"
                        )}
                    >
                        {span.text}{' '}

                    </span>
                );
            })}
        </div>
    );
});

TextDisplay.displayName = 'TextDisplay';
