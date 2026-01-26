import React from 'react';

interface Props {
    text: string;
    prefix: string;
}

export const TrackedText: React.FC<Props> = ({ text, prefix }) => {
    return (
        <>
            {text.split('\n').map((p, i) => (
                <p key={i} className="mb-4 text-[20px] leading-relaxed">
                    {p.split(' ').map((word, wIndex) => (
                        <React.Fragment key={wIndex}>
                            {/* Simplified ID format: {prefix}-w{wIndex}-{word} */}
                            <span data-word-id={`${prefix}-w${wIndex}-${word}`}>{word}</span>
                            {' '}
                        </React.Fragment>
                    ))}
                </p>
            ))}
        </>
    );
};
