import { useImperativeHandle, useRef, forwardRef } from 'react';

export interface GazeCursorHandle {
    setPosition: (x: number, y: number) => void;
}

export const GazeCursor = forwardRef<GazeCursorHandle>((_, ref) => {
    const cursorRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(ref, () => ({
        setPosition: (x: number, y: number) => {
            if (cursorRef.current) {
                cursorRef.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
            }
        }
    }));

    return (
        <div
            ref={cursorRef}
            className="fixed pointer-events-none z-[100] transition-transform duration-75 ease-out will-change-transform"
            style={{
                top: 0,
                left: 0,
                // Initial position off-screen or hidden
                transform: 'translate(-100px, -100px)'
            }}
        >
            {/* Core cursor */}
            <div className="relative">
                <div className="w-8 h-8 rounded-full border-2 border-red-500/80 bg-red-500/20 backdrop-blur-[1px] shadow-[0_0_20px_rgba(239,68,68,0.4)]" />
                <div className="absolute top-1/2 left-1/2 w-2 h-2 bg-red-500 rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-sm" />

                {/* Pulsing ring */}
                <div className="absolute top-1/2 left-1/2 w-12 h-12 rounded-full border border-red-500/30 transform -translate-x-1/2 -translate-y-1/2 animate-pulse" />
            </div>
        </div>
    );
});

GazeCursor.displayName = 'GazeCursor';
