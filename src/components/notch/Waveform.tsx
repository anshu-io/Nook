import { useEffect, useState } from 'react';

interface WaveformProps {
  active: boolean;
  color?: string;
  size?: 'compact' | 'normal';
}

const FRAME_PATTERNS = [
  [2, 4, 3, 5, 2],
  [3, 5, 2, 4, 3],
  [4, 3, 5, 2, 4],
  [2, 5, 4, 3, 1],
  [5, 2, 3, 5, 3],
  [3, 4, 5, 2, 2],
];

export function Waveform({ active, color = '#ffffff', size = 'compact' }: WaveformProps) {
  const rows = size === 'compact' ? 4 : 5;
  const cols = size === 'compact' ? 4 : 5;
  const cellClass = size === 'compact' ? 'h-[2px] w-[2px]' : 'h-[2.5px] w-[2.5px]';
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setFrame((f) => (f + 1) % FRAME_PATTERNS.length);
    }, 170);
    return () => window.clearInterval(id);
  }, [active]);

  const pattern = FRAME_PATTERNS[frame];

  return (
    <div
      className="flex items-end gap-[2px]"
      aria-hidden="true"
    >
      {Array.from({ length: cols }).map((_, colIdx) => {
        const rawLevel = active ? pattern[colIdx % pattern.length] : 1;
        const level = Math.min(rows, Math.max(1, Math.round((rawLevel / 5) * rows)));
        return (
          <div key={colIdx} className="flex flex-col-reverse gap-[1.5px]">
            {Array.from({ length: rows }).map((__, rowIdx) => {
              const lit = rowIdx < level;
              return (
                <span
                  key={rowIdx}
                  className={`block ${cellClass} px-bar-cell rounded-[0.5px]`}
                  style={{
                    backgroundColor: lit ? color : 'rgba(255,255,255,0.14)',
                    opacity: lit ? (active ? 1 : 0.45) : 1,
                  }}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
