import { useEffect, useState } from 'react';
import {
  Heart,
  Music2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { getMusicSourceMeta } from '../../data/presets';
import { MusicSource, Track } from '../../types';
import { Waveform } from './Waveform';

interface MusicPanelProps {
  track: Track;
  musicSource: MusicSource;
  isPlaying: boolean;
  progressSec: number;
  isFavorite: boolean;
  isShuffle: boolean;
  isRepeat: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleFavorite: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
}

function formatTime(sec: number): string {
  const clamped = Math.max(0, Math.floor(sec));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function MusicPanel({
  track,
  musicSource,
  isPlaying,
  progressSec,
  isFavorite,
  isShuffle,
  isRepeat,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleFavorite,
  onToggleShuffle,
  onToggleRepeat,
}: MusicPanelProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const sourceMeta = getMusicSourceMeta(musicSource, track.accent);
  const accent = sourceMeta.accent;

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const ratio = track.durationSec > 0 ? (progressSec / track.durationSec) * 100 : 0;
  const remaining = Math.max(0, track.durationSec - progressSec);

  const rawHours = now.getHours();
  const displayHour = (rawHours % 12 || 12).toString();
  const displayMin = now.getMinutes().toString().padStart(2, '0');
  const ampm = rawHours >= 12 ? 'PM' : 'AM';
  const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
  const dateLabel = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <div className="nook-content-enter flex h-full items-stretch gap-3 px-0.5">
      {/* Left: Music controls with smooth continuous hairline slider */}
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <div key={track.id} className="nook-month-enter flex items-center gap-2.5">
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[8px] bg-white/10 shadow-[0_6px_14px_rgba(0,0,0,0.5)]">
            {!imgFailed ? (
              <img
                src={track.coverUrl}
                alt={`${track.title} album cover`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className={`h-full w-full object-cover transition-transform duration-500 ${
                  isPlaying ? 'nook-art-playing' : ''
                }`}
              />
            ) : (
              <div
                className="flex h-full w-full items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${accent}55, #111)` }}
              >
                <Music2 className="h-4 w-4 text-white/75" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold leading-tight tracking-[-0.01em] text-white">
              {track.title}
            </p>
            <p className="mt-0.5 truncate text-[10.5px] text-white/55">
              {track.artist}
              {sourceMeta.showSourceSuffix && (
                <>
                  <span className="mx-1 text-white/28" aria-hidden="true">·</span>
                  <span style={{ color: accent }}>{sourceMeta.label}</span>
                </>
              )}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onToggleFavorite}
              aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
              className="flex h-6 w-6 items-center justify-center rounded-full text-white/50 transition-all duration-200 hover:bg-white/10 hover:text-white active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
            >
              <Heart
                key={isFavorite ? 'fav' : 'unfav'}
                className={`h-3.5 w-3.5 transition-colors duration-200 ${
                  isFavorite ? 'nook-check-pop' : ''
                }`}
                style={isFavorite ? { fill: accent, color: accent } : undefined}
              />
            </button>
            <Waveform active={isPlaying} color={accent} size="normal" />
          </div>
        </div>

        {/* Continuous smooth hairline progress slider */}
        <div className="flex items-center gap-2">
          <span className="w-7 font-mono text-[10px] tabular-nums text-white/45">
            {formatTime(progressSec)}
          </span>
          <div className="relative flex flex-1 items-center">
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/15">
              <div
                className="h-full rounded-full transition-[width] duration-150 ease-linear"
                style={{ width: `${ratio}%`, backgroundColor: accent }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={track.durationSec}
              step={1}
              value={Math.floor(progressSec)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="notch-range absolute inset-x-0 top-1/2 h-5 w-full -translate-y-1/2 opacity-0 hover:opacity-100 focus:opacity-100"
            />
          </div>
          <span className="w-8 text-right font-mono text-[10px] tabular-nums text-white/45">
            -{formatTime(remaining)}
          </span>
        </div>

        {/* Playback controls */}
        <div className="flex items-center justify-center gap-3.5">
          <button
            type="button"
            onClick={onToggleShuffle}
            aria-label="Toggle shuffle"
            aria-pressed={isShuffle}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
              isShuffle ? 'text-white' : 'text-white/42 hover:text-white/80'
            }`}
          >
            <Shuffle className="h-3 w-3" style={isShuffle ? { color: accent } : undefined} />
          </button>

          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous track"
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <SkipBack className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-black transition-all duration-200 hover:scale-108 hover:shadow-[0_4px_14px_rgba(255,255,255,0.28)] active:scale-92 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          >
            {isPlaying ? (
              <Pause key="pause" className="h-3.5 w-3.5 fill-current nook-icon-swap" />
            ) : (
              <Play key="play" className="h-3.5 w-3.5 translate-x-[0.5px] fill-current nook-icon-swap" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="flex h-7 w-7 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <SkipForward className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleRepeat}
            aria-label="Toggle repeat"
            aria-pressed={isRepeat}
            className={`flex h-6 w-6 items-center justify-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
              isRepeat ? 'text-white' : 'text-white/42 hover:text-white/80'
            }`}
          >
            <Repeat className="h-3 w-3" style={isRepeat ? { color: accent } : undefined} />
          </button>
        </div>
      </div>

      {/* Subtle hairline divider */}
      <span className="my-1 w-px shrink-0 bg-white/[0.09]" aria-hidden="true" />

      {/* Right: Matching Date & Time module */}
      <div className="flex w-[84px] shrink-0 flex-col items-center justify-center rounded-[12px] bg-white/[0.04] px-2 py-1.5 text-center sm:w-[92px]">
        <span
          className="text-[10px] font-medium tracking-[0.02em]"
          style={{ color: accent }}
        >
          {weekday}
        </span>
        <div className="mt-0.5 flex items-baseline justify-center font-mono text-[22px] font-medium leading-none tracking-tight tabular-nums text-white">
          <span>{displayHour}</span>
          <span className="mx-[0.5px] nook-colon-pulse">:</span>
          <span>{displayMin}</span>
        </div>
        <span className="mt-1 font-mono text-[9.5px] tabular-nums text-white/45">
          {ampm}
        </span>
        <span className="mt-2 h-px w-6 bg-white/12" aria-hidden="true" />
        <span className="mt-1.5 whitespace-nowrap text-[10px] font-medium text-white/62">
          {dateLabel}
        </span>
      </div>
    </div>
  );
}
