import { useEffect, useRef, useState } from 'react';

/**
 * 끝나는 시각(ms, Date.now() 기준)까지 남은 초(올림)를 돌려줘요. 끝나면 onDone을 한 번 불러요.
 * until이 null이면 0. 예: 30초 잠금이 2.3초 지났으면 28.
 */
export function useCountdown(until: number | null, onDone?: () => void): number {
  const [, setTick] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (until == null) return;
    const id = setInterval(() => {
      setTick(t => t + 1);
      if (Date.now() >= until) { clearInterval(id); done.current?.(); }
    }, 200);
    return () => clearInterval(id);
  }, [until]);
  return until == null ? 0 : Math.max(0, Math.ceil((until - Date.now()) / 1000));
}
