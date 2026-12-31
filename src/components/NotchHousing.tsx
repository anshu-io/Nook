import { useEffect, useRef, useState, DragEvent } from 'react';
import {
  BatteryCharging,
  BatteryLow,
  Calendar,
  ChevronUp,
  FolderOpen,
  Music,
  Settings,
  Timer,
} from 'lucide-react';
import {
  BatteryState,
  CalendarEvent,
  HudPayload,
  NotchSettings,
  NotchTab,
  ShelfFile,
  Track,
} from '../types';
import { getMusicSourceMeta } from '../data/presets';
import { CalendarPanel } from './notch/CalendarPanel';
import { HudOverlay } from './notch/HudOverlay';
import { MusicPanel } from './notch/MusicPanel';
import { ShelfPanel } from './notch/ShelfPanel';
import { formatTimer, TimerPanel } from './notch/TimerPanel';
import { Waveform } from './notch/Waveform';

interface NotchHousingProps {
  expanded: boolean;
  activeTab: NotchTab;
  hud: HudPayload | null;
  settings: NotchSettings;
  settingsOpen: boolean;
  track: Track;
  isPlaying: boolean;
  progressSec: number;
  isFavorite: boolean;
  isShuffle: boolean;
  isRepeat: boolean;
  events: CalendarEvent[];
  timerRemaining: number;
  timerTotal: number;
  timerRunning: boolean;
  shelfFiles: ShelfFile[];
  volume: number;
  brightness: number;
  battery: BatteryState;
  focusMode: boolean;
  onExpand: (tab?: NotchTab) => void;
  onCollapse: () => void;
  onSelectTab: (tab: NotchTab) => void;
  onOpenSettings: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleFavorite: () => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onToggleEventDone: (id: string) => void;
  onAddEvent: (title: string, time: string, dateKey: string) => void;
  onDeleteEvent: (id: string) => void;
  onTimerToggle: () => void;
  onTimerReset: () => void;
  onTimerPreset: (seconds: number) => void;
  onAddShelfFiles: (list: FileList | null) => void;
  onDropDataTransfer: (dt: DataTransfer) => void;
  onRemoveShelfFile: (id: string) => void;
  onClearShelf: () => void;
  onChangeShareApp: (app: string) => void;
  onAddCustomShareApp: (app: string) => void;
  onVolumeChange: (val: number) => void;
  onBrightnessChange: (val: number) => void;
  onHudHoverChange: (hovered: boolean) => void;
}

const TAB_ITEMS: { id: NotchTab; label: string; icon: typeof Music }[] = [
  { id: 'music', label: 'Music', icon: Music },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'timer', label: 'Timer', icon: Timer },
  { id: 'shelf', label: 'Shelf', icon: FolderOpen },
];

export function NotchHousing(props: NotchHousingProps) {
  const {
    expanded,
    activeTab,
    hud,
    settings,
    settingsOpen,
    track,
    isPlaying,
    timerRemaining,
    timerRunning,
    battery,
    onExpand,
    onCollapse,
    onSelectTab,
    onOpenSettings,
    onDropDataTransfer,
    onHudHoverChange,
  } = props;

  const [isHovered, setIsHovered] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const hoverTimerRef = useRef<number | null>(null);
  const resizeTimerRef = useRef<number | null>(null);
  const lastWinSizeRef = useRef<{ w: number; h: number; modal: boolean }>({
    w: 190,
    h: 38,
    modal: false,
  });

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
      if (resizeTimerRef.current) window.clearTimeout(resizeTimerRef.current);
    };
  }, []);

  const isLowBattery = !battery.charging && battery.level <= 20;
  const activeMusicAccent = getMusicSourceMeta(settings.musicSource, track.accent).accent;

  const showCompactActivity =
    settings.showCompactActivity &&
    !expanded &&
    !hud &&
    (isPlaying || timerRunning || battery.charging || isLowBattery);

  const isExpandedOrHud = expanded || Boolean(hud);
  const earSize = expanded ? 18 : 10;
  const bottomRadius = expanded ? 26 : hud ? 16 : 12;

  // Compact idle & compact hover; ALL HUDs match exact 154px real notch width below top 28px band
  let width = 154;
  let height = 28;

  if (expanded) {
    width = activeTab === 'music' ? 464 : activeTab === 'calendar' ? 488 : activeTab === 'shelf' ? 430 : 404;
    height =
      activeTab === 'music' ? 168 : activeTab === 'calendar' ? 228 : activeTab === 'timer' ? 152 : 196;
  } else if (hud) {
    width = 154;
    height = 70;
  } else if (showCompactActivity) {
    width = isHovered ? 240 : 232;
    height = isHovered ? 31 : 30;
  } else if (isHovered) {
    // Ultra-compact hover nudge around the real notch
    width = 166;
    height = 30;
  }

  const springClass = isExpandedOrHud
    ? settings.springStyle === 'snappy'
      ? 'nook-island-open-fast'
      : 'nook-island-open'
    : settings.springStyle === 'snappy'
      ? 'nook-island-close-fast'
      : 'nook-island-close';

  // Sync Electron frameless window size to match the active notch / HUD / Settings footprint
  // Grow immediately so opening springs never clip; shrink after close animation settles
  useEffect(() => {
    const api = window.nookDesktop;
    if (!api?.isElectron || !api.setWindowSize) return;

    if (resizeTimerRef.current) {
      window.clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = null;
    }

    const modal = settingsOpen;
    const shadowPadX = expanded ? 36 : 16;
    const shadowPadY = expanded ? 32 : hud ? 18 : 10;

    const targetW = modal ? 416 : width + earSize * 2 + shadowPadX;
    const targetH = modal ? 560 : height + shadowPadY;

    const prev = lastWinSizeRef.current;
    const growing = targetW > prev.w || targetH > prev.h || modal !== prev.modal;

    const applySize = () => {
      lastWinSizeRef.current = { w: targetW, h: targetH, modal };
      api.setWindowSize(targetW, targetH, modal);
    };

    if (growing) {
      applySize();
    } else {
      const delay = settings.springStyle === 'snappy' ? 280 : 400;
      resizeTimerRef.current = window.setTimeout(() => {
        resizeTimerRef.current = null;
        applySize();
      }, delay);
    }
  }, [width, height, earSize, expanded, hud, settingsOpen, settings.springStyle]);

  const earClass = isExpandedOrHud ? 'nook-ear-open' : 'nook-ear-close';

  const handleMouseEnter = () => {
    if (hud) onHudHoverChange(true);
    if (hoverTimerRef.current) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      hoverTimerRef.current = null;
      setIsHovered(true);
      if (settings.expandOnHover && !expanded && !hud) {
        onExpand();
      }
    }, 300);
  };

  const handleMouseLeave = () => {
    if (hoverTimerRef.current) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setIsHovered(false);
    if (hud) onHudHoverChange(false);
    if (settings.expandOnHover && expanded && !isDraggingOver) {
      onCollapse();
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    // Ignore drags that originated inside the shelf itself so dragging out doesn't re-open on top
    const types = Array.from(e.dataTransfer?.types ?? []);
    if (types.includes('application/x-nook-shelf-id')) return;

    if (!isDraggingOver) {
      setIsDraggingOver(true);
      onExpand('shelf');
    }
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setIsDraggingOver(false);
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    if (e.dataTransfer) {
      onDropDataTransfer(e.dataTransfer);
      onExpand('shelf');
    }
  };

  const handleNotchClick = () => {
    if (!expanded) {
      onExpand();
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center">
      <div
        role="region"
        aria-label="Nook Notch Workspace"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={handleNotchClick}
        className={`pointer-events-auto relative bg-black text-white ${springClass} ${
          expanded ? 'cursor-default' : 'cursor-pointer active:scale-[0.97]'
        }`}
        style={{
          width: `min(${width}px, calc(100vw - ${earSize * 2 + 8}px))`,
          height: expanded ? `min(${height}px, calc(100vh - 16px))` : `${height}px`,
          transformOrigin: 'top center',
          borderBottomLeftRadius: `${bottomRadius}px`,
          borderBottomRightRadius: `${bottomRadius}px`,
          boxShadow: expanded
            ? '0 22px 58px rgba(0,0,0,0.72), 0 0 0 1px rgba(255,255,255,0.08)'
            : hud
              ? '0 14px 32px rgba(0,0,0,0.58), 0 0 0 1px rgba(255,255,255,0.07)'
              : isHovered
                ? '0 6px 18px rgba(0,0,0,0.45), 0 0 0 1px rgba(255,255,255,0.09)'
                : '0 3px 12px rgba(0,0,0,0.28)',
        }}
      >
        {/* Smoothly molded concave top-bezel ears */}
        <svg
          viewBox="0 0 20 20"
          className={`pointer-events-none absolute top-0 ${earClass}`}
          style={{
            width: `${earSize}px`,
            height: `${earSize}px`,
            left: `-${earSize - 1}px`,
          }}
          aria-hidden="true"
        >
          <path d="M 20 0 L 0 0 A 20 20 0 0 1 20 20 Z" fill="#000000" />
        </svg>

        <svg
          viewBox="0 0 20 20"
          className={`pointer-events-none absolute top-0 ${earClass}`}
          style={{
            width: `${earSize}px`,
            height: `${earSize}px`,
            right: `-${earSize - 1}px`,
          }}
          aria-hidden="true"
        >
          <path d="M 0 0 L 20 0 A 20 20 0 0 0 0 20 Z" fill="#000000" />
        </svg>

        {/* Hardware camera lens glint centered in real top 28px notch bezel */}
        {settings.showCameraLens && (
          <span
            aria-hidden="true"
            className="nook-layer pointer-events-none absolute left-1/2 top-[9px] -translate-x-1/2"
          >
            <span className="flex h-[9px] w-[9px] items-center justify-center rounded-full bg-[#111318] ring-1 ring-white/[0.06]">
              <span className="h-[3.5px] w-[3.5px] rounded-full bg-[#1a2436] shadow-[inset_0_0_2px_rgba(120,165,255,0.65)]" />
            </span>
          </span>
        )}

        {/* Always-mounted compact live activity layer */}
        <div
          className="nook-layer pointer-events-none absolute inset-0 flex items-center justify-between px-2.5"
          style={{
            opacity: showCompactActivity ? 1 : 0,
            filter: showCompactActivity ? 'blur(0px)' : 'blur(4px)',
            transform: showCompactActivity ? 'scale(1)' : 'scale(0.9)',
          }}
        >
          <div className="flex items-center gap-1.5">
            {isPlaying ? (
              <img
                src={track.coverUrl}
                alt={track.title}
                referrerPolicy="no-referrer"
                className="h-[17px] w-[17px] rounded-[4px] object-cover"
              />
            ) : timerRunning ? (
              <span className="h-2 w-2 rounded-full bg-amber-400" />
            ) : isLowBattery ? (
              <BatteryLow className="h-3.5 w-3.5 text-rose-500 nook-low-pulse" />
            ) : (
              <BatteryCharging className="h-3.5 w-3.5 text-emerald-400 nook-charge-glow" />
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {isPlaying ? (
              <Waveform active={showCompactActivity && isPlaying} color={activeMusicAccent} size="compact" />
            ) : timerRunning ? (
              <span className="font-mono text-[10.5px] font-medium tabular-nums text-amber-300">
                {formatTimer(timerRemaining)}
              </span>
            ) : (
              <span
                className={`font-mono text-[10.5px] font-medium tabular-nums ${
                  isLowBattery ? 'text-rose-500' : 'text-emerald-400'
                }`}
              >
                {battery.level}%
              </span>
            )}
          </div>
        </div>

        {/* All HUD overlays sit strictly BELOW the real 28px notch band at exact 154px width */}
        {!expanded && hud && (
          <div key={hud.id} className="absolute inset-x-0 bottom-0 top-[28px] flex items-center">
            <HudOverlay
              hud={hud}
              volume={props.volume}
              brightness={props.brightness}
              currentTrack={track}
              onVolumeChange={props.onVolumeChange}
              onBrightnessChange={props.onBrightnessChange}
            />
          </div>
        )}

        {/* Expanded Nook workspace */}
        {expanded && (
          <div
            className="flex h-full w-full flex-col justify-between px-3.5 pb-3 pt-[8px]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header tab bar flanking the physical camera lens */}
            <div className="flex items-center justify-between pb-2">
              <div className="flex items-center gap-0.5">
                {TAB_ITEMS.slice(0, 2).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                        active
                          ? 'bg-white/15 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                          : 'text-white/50 hover:bg-white/[0.08] hover:text-white/85'
                      }`}
                    >
                      <Icon className="h-2.5 w-2.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-0.5">
                {TAB_ITEMS.slice(2, 4).map((item) => {
                  const Icon = item.icon;
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-all duration-200 active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/35 ${
                        active
                          ? 'bg-white/15 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]'
                          : 'text-white/50 hover:bg-white/[0.08] hover:text-white/85'
                      }`}
                    >
                      <Icon className="h-2.5 w-2.5" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={onOpenSettings}
                  aria-label="Open notch settings"
                  className="ml-0.5 flex h-5 w-5 items-center justify-center rounded-full text-white/45 transition-all duration-200 hover:rotate-45 hover:bg-white/10 hover:text-white active:scale-90"
                >
                  <Settings className="h-2.5 w-2.5" />
                </button>
                <button
                  type="button"
                  onClick={onCollapse}
                  aria-label="Collapse notch"
                  className="flex h-5 w-5 items-center justify-center rounded-full text-white/45 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/10 hover:text-white active:scale-90"
                >
                  <ChevronUp className="h-3 w-3" />
                </button>
              </div>
            </div>

            {/* Active view content */}
            <div key={activeTab} className="notch-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              {activeTab === 'music' && (
                <MusicPanel
                  track={track}
                  musicSource={settings.musicSource}
                  isPlaying={props.isPlaying}
                  progressSec={props.progressSec}
                  isFavorite={props.isFavorite}
                  isShuffle={props.isShuffle}
                  isRepeat={props.isRepeat}
                  onTogglePlay={props.onTogglePlay}
                  onPrev={props.onPrev}
                  onNext={props.onNext}
                  onSeek={props.onSeek}
                  onToggleFavorite={props.onToggleFavorite}
                  onToggleShuffle={props.onToggleShuffle}
                  onToggleRepeat={props.onToggleRepeat}
                />
              )}
              {activeTab === 'calendar' && (
                <CalendarPanel
                  events={props.events}
                  onToggleDone={props.onToggleEventDone}
                  onAddEvent={props.onAddEvent}
                  onDeleteEvent={props.onDeleteEvent}
                />
              )}
              {activeTab === 'timer' && (
                <TimerPanel
                  remainingSec={props.timerRemaining}
                  totalSec={props.timerTotal}
                  running={props.timerRunning}
                  onToggle={props.onTimerToggle}
                  onReset={props.onTimerReset}
                  onSelectPreset={props.onTimerPreset}
                />
              )}
              {activeTab === 'shelf' && (
                <ShelfPanel
                  files={props.shelfFiles}
                  isDraggingOver={isDraggingOver}
                  shareApp={settings.shareApp}
                  customShareApps={settings.customShareApps}
                  onAddFiles={props.onAddShelfFiles}
                  onRemoveFile={props.onRemoveShelfFile}
                  onClearAll={props.onClearShelf}
                  onChangeShareApp={props.onChangeShareApp}
                  onAddCustomShareApp={props.onAddCustomShareApp}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
