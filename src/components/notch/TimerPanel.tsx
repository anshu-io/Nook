import { Pause, Play, RotateCcw } from 'lucide-react';

interface TimerPanelProps {
  remainingSec: number;
  totalSec: number;
  running: boolean;
  onToggle: () => void;
  onReset: () => void;
  onSelectPreset: (seconds: number) => void;
}

const TICK_COUNT = 30; // 1 tick = 2 minutes up to 60m for razor-clean spacing

export function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function TimerPanel({
  remainingSec,
  totalSec,
  running,
  onToggle,
  onReset,
  onSelectPreset,
}: TimerPanelProps) {
  const radius = 31;
  const circumference = 2 * Math.PI * radius;
  const progress = totalSec > 0 ? remainingSec / totalSec : 0;
  const dashOffset = circumference * (1 - Math.max(0, Math.min(1, progress)));

  const minutesValue = Math.max(1, Math.min(60, Math.round(totalSec / 60)));
  const activeTickPos = ((minutesValue - 1) / 59) * (TICK_COUNT - 1);

  return (
    <div className="nook-content-enter flex items-center justify-between gap-4 px-1 py-0.5">
      {/* Compact radial countdown ring */}
      <div
        className={`relative flex h-[76px] w-[76px] shrink-0 items-center justify-center transition-all duration-300 ${
          running ? 'nook-timer-running scale-[1.03]' : ''
        }`}
      >
        <svg className="h-full w-full -rotate-90" viewBox="0 0 76 76" aria-hidden="true">
          <circle
            cx="38"
            cy="38"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="4.5"
          />
          <circle
            cx="38"
            cy="38"
            r={radius}
            fill="none"
            stroke={running ? '#f59e0b' : '#ffffff'}
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-[stroke-dashoffset,stroke] duration-500 ease-out"
          />
        </svg>
        <span className="absolute font-mono text-[15.5px] font-medium tracking-tight tabular-nums text-white">
          {formatTimer(remainingSec)}
        </span>
      </div>

      {/* Vertical-line iPhone-style tick ruler slider + controls */}
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-[12.5px] font-semibold text-white">Timer</p>
          <span className="font-mono text-[11px] font-medium tabular-nums text-amber-300">
            {minutesValue}m
          </span>
        </div>

        {/* Vertical tick dial slider */}
        <div className="flex flex-col gap-1">
          <div className="relative flex h-8 items-center justify-between px-0.5">
            {Array.from({ length: TICK_COUNT }).map((_, idx) => {
              const distance = Math.abs(idx - activeTickPos);
              const isMajor = idx % 5 === 0 || idx === TICK_COUNT - 1;
              const isActive = distance < 0.55;
              const isPast = idx < activeTickPos;

              // Subtle vertical wave around active needle like iOS precision tick ruler
              const baseH = isMajor ? 18 : 11;
              const boost = Math.max(0, 1 - distance / 3.5) * 10;
              const tickHeight = Math.round(isActive ? 28 : Math.min(24, baseH + boost));

              const bg = isActive
                ? '#ffffff'
                : isPast
                  ? distance < 2.2
                    ? '#fbbf24'
                    : 'rgba(245, 158, 11, 0.72)'
                  : isMajor
                    ? 'rgba(255, 255, 255, 0.34)'
                    : 'rgba(255, 255, 255, 0.16)';

              return (
                <span
                  key={idx}
                  aria-hidden="true"
                  className="rounded-full transition-[height,background-color,width] duration-180 ease-[cubic-bezier(0.28,1.32,0.44,1)]"
                  style={{
                    width: isActive ? '2.5px' : '1.5px',
                    height: `${tickHeight}px`,
                    backgroundColor: bg,
                  }}
                />
              );
            })}

            {/* Full-area invisible accessible range input driving the vertical tick dial */}
            <input
              type="range"
              min={1}
              max={60}
              step={1}
              value={minutesValue}
              aria-label="Set timer duration in minutes"
              onChange={(e) => onSelectPreset(Number(e.target.value) * 60)}
              className="notch-range absolute inset-0 h-full w-full opacity-0"
            />
          </div>

          <div className="flex items-center justify-between font-mono text-[9.5px] tabular-nums text-white/35">
            <span>1m</span>
            <span>30m</span>
            <span>60m</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggle}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-[9px] bg-amber-500 px-3 py-1 text-[11.5px] font-semibold text-black transition-all duration-200 hover:bg-amber-400 active:scale-95"
          >
            {running ? (
              <Pause key="tpause" className="h-3 w-3 fill-current nook-icon-swap" />
            ) : (
              <Play key="tplay" className="h-3 w-3 fill-current nook-icon-swap" />
            )}
            <span>{running ? 'Pause' : remainingSec === 0 ? 'Restart' : 'Start'}</span>
          </button>
          <button
            type="button"
            onClick={onReset}
            aria-label="Reset timer"
            className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-white/[0.09] text-white/70 transition-all duration-200 hover:-rotate-45 hover:bg-white/[0.16] hover:text-white active:scale-90"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>
      </div>
    </div>
  );
}
