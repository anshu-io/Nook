import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  Bell,
  Ear,
  Headphones,
  Moon,
  Sun,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { HudPayload, Track } from '../../types';

interface HudOverlayProps {
  hud: HudPayload;
  volume: number;
  brightness: number;
  currentTrack: Track;
  onVolumeChange: (val: number) => void;
  onBrightnessChange: (val: number) => void;
}

// Every HUD is engineered to fit crisply inside the exact 154px real MacBook notch width.
export function HudOverlay({
  hud,
  volume,
  brightness,
  currentTrack,
  onVolumeChange,
  onBrightnessChange,
}: HudOverlayProps) {
  if (hud.kind === 'volume') {
    const VolumeIcon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;

    return (
      <div className="nook-content-enter flex h-full w-full items-center gap-2 px-2.5">
        <VolumeIcon className="h-3.5 w-3.5 shrink-0 text-white/90" />

        <div className="relative flex flex-1 items-center">
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-75 ease-out"
              style={{ width: `${volume}%` }}
            />
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            aria-label="Volume level"
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="notch-range absolute inset-x-0 top-1/2 h-5 w-full -translate-y-1/2 opacity-0"
          />
        </div>

        <span className="w-7 shrink-0 text-right font-mono text-[9.5px] font-medium tabular-nums text-white/85">
          {volume}%
        </span>
      </div>
    );
  }

  if (hud.kind === 'brightness') {
    return (
      <div className="nook-content-enter flex h-full w-full items-center gap-2 px-2.5">
        <Sun
          className="h-3.5 w-3.5 shrink-0 text-white/90 transition-transform duration-200"
          style={{ transform: `rotate(${(brightness / 100) * 60}deg)` }}
        />

        <div className="relative flex flex-1 items-center">
          <div className="h-[4px] w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-[width] duration-75 ease-out"
              style={{ width: `${brightness}%` }}
            />
          </div>
          <input
            type="range"
            min={20}
            max={100}
            value={brightness}
            aria-label="Display brightness"
            onChange={(e) => onBrightnessChange(Number(e.target.value))}
            className="notch-range absolute inset-x-0 top-1/2 h-5 w-full -translate-y-1/2 opacity-0"
          />
        </div>

        <span className="w-7 shrink-0 text-right font-mono text-[9.5px] font-medium tabular-nums text-white/85">
          {brightness}%
        </span>
      </div>
    );
  }

  if (hud.kind === 'charging' || hud.kind === 'low-battery') {
    const isCharging = hud.kind === 'charging' && Boolean(hud.active);
    const level = hud.value ?? 84;
    const isLow = hud.kind === 'low-battery' || (!isCharging && level <= 20);

    if (hud.kind === 'low-battery') {
      return (
        <div className="nook-content-enter flex h-full w-full items-center justify-between gap-1.5 px-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <BatteryLow className="h-3.5 w-3.5 shrink-0 text-rose-500 nook-low-pulse" />
            <span className="truncate text-[10px] font-semibold text-rose-400">Low Battery</span>
          </div>
          <span className="shrink-0 font-mono text-[9.5px] font-semibold tabular-nums text-rose-500">
            {level}%
          </span>
        </div>
      );
    }

    return (
      <div className="nook-content-enter flex h-full w-full items-center gap-2 px-2.5">
        {isCharging ? (
          <BatteryCharging className="h-3.5 w-3.5 shrink-0 text-emerald-400 nook-charge-glow" />
        ) : isLow ? (
          <BatteryLow className="h-3.5 w-3.5 shrink-0 text-rose-500 nook-low-pulse" />
        ) : (
          <BatteryFull className="h-3.5 w-3.5 shrink-0 text-white/85" />
        )}

        <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/18">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${level}%`,
              backgroundColor: isCharging ? '#34d399' : isLow ? '#f43f5e' : '#ffffff',
            }}
          />
        </div>

        <span
          className={`w-7 shrink-0 text-right font-mono text-[9.5px] font-medium tabular-nums ${
            isCharging ? 'text-emerald-400' : isLow ? 'text-rose-500' : 'text-white/90'
          }`}
        >
          {level}%
        </span>
      </div>
    );
  }

  if (hud.kind === 'focus') {
    const enabled = Boolean(hud.active);
    return (
      <div className="nook-content-enter flex h-full w-full items-center justify-between gap-2 px-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Moon
            className={`h-3.5 w-3.5 shrink-0 transition-all duration-300 ${
              enabled ? 'rotate-0 fill-indigo-400 text-indigo-300' : '-rotate-45 text-white/55'
            }`}
          />
          <span className="truncate text-[10.5px] font-medium text-white">DND</span>
        </div>
        <span
          className={`shrink-0 font-mono text-[9.5px] font-medium ${
            enabled ? 'text-indigo-300' : 'text-white/50'
          }`}
        >
          {enabled ? 'On' : 'Off'}
        </span>
      </div>
    );
  }

  if (hud.kind === 'headphones' || hud.kind === 'earphones' || hud.kind === 'earbuds') {
    const defaultLabel =
      hud.kind === 'earbuds'
        ? 'Earbuds'
        : hud.kind === 'earphones'
          ? 'Earphone'
          : 'Headset';
    const Icon = hud.kind === 'headphones' ? Headphones : Ear;

    return (
      <div className="nook-content-enter flex h-full w-full items-center justify-between gap-1.5 px-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Icon className="h-3.5 w-3.5 shrink-0 text-white/90 nook-icon-swap" />
          <span className="truncate text-[10.5px] font-medium text-white">
            {hud.label ?? defaultLabel}
          </span>
        </div>
        <span className="shrink-0 font-mono text-[9.5px] font-medium tabular-nums text-emerald-400">
          {hud.value ?? 92}%
        </span>
      </div>
    );
  }

  if (hud.kind === 'timer-done') {
    return (
      <div className="nook-content-enter flex h-full w-full items-center justify-between gap-1.5 px-2.5">
        <div className="flex min-w-0 items-center gap-1.5">
          <Bell className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="truncate text-[10.5px] font-medium text-white">Timer</span>
        </div>
        <span className="shrink-0 font-mono text-[9.5px] font-medium text-amber-300">Done</span>
      </div>
    );
  }

  return (
    <div className="nook-content-enter flex h-full w-full items-center justify-between gap-2 px-2.5">
      <div className="flex min-w-0 items-center gap-1.5">
        <img
          src={currentTrack.coverUrl}
          alt={currentTrack.title}
          referrerPolicy="no-referrer"
          className="h-5 w-5 shrink-0 rounded-[4px] object-cover"
        />
        <span className="truncate text-[10.5px] font-medium text-white">{currentTrack.title}</span>
      </div>
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: currentTrack.accent }}
      />
    </div>
  );
}
