import { useEffect, useRef, useState } from 'react';
import { experimentConfig } from '../config';

export function useTypingAnswer(fullText: string) {
  const [visible, setVisible] = useState('');
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);
  const delayRef = useRef<number | null>(null);
  const fullTextRef = useRef(fullText);

  // Reset state when fullText changes
  useEffect(() => {
    fullTextRef.current = fullText;
    // Reset all state for new text
    Promise.resolve().then(() => {
      setVisible('');
      setDone(false);
      setStarted(false);
      setStartedAt(null);
      setFinishedAt(null);
      delayRef.current = null;
    });
  }, [fullText]);

  useEffect(() => {
    // Only initialize if we haven't started yet and have text to render
    if (started || done || !fullTextRef.current) return;

    // Compute delay once per fullText
    if (delayRef.current === null) {
      const [min, max] = experimentConfig.typing.initialDelayMsRange;
      const random = Math.random();
      delayRef.current = Math.floor(min + random * (max - min));
    }
    const delay = delayRef.current;

    const timer = setTimeout(() => {
      setStarted(true);
      setStartedAt(Date.now());
      let idx = 0;
      const tick = () => {
        idx = Math.min(fullTextRef.current.length, idx + experimentConfig.typing.charsPerTick);
        setVisible(fullTextRef.current.slice(0, idx));
        if (idx < fullTextRef.current.length) {
          setTimeout(tick, experimentConfig.typing.tickMs);
        } else {
          setFinishedAt(Date.now());
          setDone(true);
        }
      };
      // Ensure no characters render during the initial delay; first tick happens after an extra tick interval.
      setTimeout(tick, experimentConfig.typing.tickMs);
    }, delay);

    return () => {
      clearTimeout(timer);
      // Reset for next fullText
      delayRef.current = null;
    };
  }, [fullText, started, done]);

  return {
    visible,
    isTyping: started && !done,
    isDone: done,
    startedAt,
    finishedAt,
  } as const;
}
