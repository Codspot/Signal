import { useEffect, useState } from 'react';

function msUntilNextMidnight(): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(24, 0, 0, 0);
  return next.getTime() - now.getTime();
}

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Returns a live "HH:MM:SS" string counting down to local midnight, when the
 * daily case refreshes.
 */
export function useDailyCountdown(): string {
  const [label, setLabel] = useState(() => format(msUntilNextMidnight()));

  useEffect(() => {
    const id = setInterval(() => setLabel(format(msUntilNextMidnight())), 1000);
    return () => clearInterval(id);
  }, []);

  return label;
}
