import { useEffect, useMemo, useRef, useState } from 'react';
import { experimentConfig } from '../config';

export function useTypingAnswer(fullText: string) {
  const [visible, setVisible] = useState('');
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const startTs = useRef<number | null>(null);

  const delay = useMemo(() => {
    const [min, max] = experimentConfig.typing.initialDelayMsRange;
    return Math.floor(min + Math.random() * (max - min));
  }, []);

  useEffect(() => {
    setVisible('');
    setDone(false);
    setStarted(false);
    startTs.current = null;

    const timer = setTimeout(() => {
      setStarted(true);
      startTs.current = Date.now();
      let idx = 0;
      const tick = () => {
        idx = Math.min(fullText.length, idx + experimentConfig.typing.charsPerTick);
        setVisible(fullText.slice(0, idx));
        if (idx < fullText.length) {
          setTimeout(tick, experimentConfig.typing.tickMs);
        } else {
          setDone(true);
        }
      };
      tick();
    }, delay);

    return () => clearTimeout(timer);
  }, [fullText, delay]);

  return {
    visible,
    isTyping: started && !done,
    isDone: done,
    startedAt: startTs.current,
    finishedAt: done ? Date.now() : null,
  } as const;
}
