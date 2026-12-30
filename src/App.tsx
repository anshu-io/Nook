/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState, DragEvent } from 'react';
import { ArrowDownToLine, FileText, Folder, X } from 'lucide-react';
import { Dock } from './components/Dock';
import { MenuBar } from './components/MenuBar';
import { NotchHousing } from './components/NotchHousing';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsPopover } from './components/SettingsPopover';
import {
  DEFAULT_SETTINGS,
  INITIAL_EVENTS,
  STATIC_BACKDROP_URL,
  TRACKS,
} from './data/presets';
import {
  BatteryState,
  CalendarEvent,
  HudKind,
  HudPayload,
  NotchSettings,
  NotchTab,
  ShelfFile,
} from './types';
import { audioEngine } from './utils/audioEngine';
import { detectOS, resolvePlatform } from './utils/platform';

const SETTINGS_KEY = 'alcove_settings_v1';
const EVENTS_KEY = 'alcove_events_v1';
const FAVORITES_KEY = 'alcove_favorites_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface FsEntry {
  isFile: boolean;
  isDirectory: boolean;
  name: string;
  file?: (cb: (f: File) => void) => void;
  createReader?: () => { readEntries: (cb: (entries: FsEntry[]) => void) => void };
}

async function readFolderEntry(entry: FsEntry): Promise<File[]> {
  if (entry.isFile && entry.file) {
    return new Promise((resolve) => entry.file!((f) => resolve([f])));
  }
  if (entry.isDirectory && entry.createReader) {
    const reader = entry.createReader();
    const collected: File[] = [];
    const readBatch = (): Promise<FsEntry[]> =>
      new Promise((resolve) => reader.readEntries((res) => resolve(res)));
    let batch = await readBatch();
    while (batch.length > 0) {
      for (const child of batch) {
        const sub = await readFolderEntry(child);
        collected.push(...sub);
      }
      batch = await readBatch();
    }
    return collected;
  }
  return [];
}

export default function App() {
  const [settings, setSettings] = useState<NotchSettings>(() => {
    const saved = loadJson<Partial<NotchSettings> | null>(SETTINGS_KEY, null);
    const defaultShare = detectOS() === 'windows' ? 'Quick Share' : 'AirDrop';
    return {
      ...DEFAULT_SETTINGS,
      shareApp: defaultShare,
      ...(saved ?? {}),
    };
  });
  const [events, setEvents] = useState<CalendarEvent[]>(() =>
    loadJson<CalendarEvent[]>(EVENTS_KEY, INITIAL_EVENTS)
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson<string[]>(FAVORITES_KEY, ['solstice'])
  );

  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<NotchTab>('music');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Media player state
  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressSec, setProgressSec] = useState(42);
  const [isShuffle, setIsShuffle] = useState(false);
  const [isRepeat, setIsRepeat] = useState(false);

  // System controls / HUD state
  const [volume, setVolume] = useState(68);
  const [brightness, setBrightness] = useState(92);
  const [battery, setBattery] = useState<BatteryState>({ level: 84, charging: false });
  const [focusMode, setFocusMode] = useState(false);
  const [hud, setHud] = useState<HudPayload | null>(null);
  const [hudHovered, setHudHovered] = useState(false);

  // Timer state
  const [timerTotal, setTimerTotal] = useState(25 * 60);
  const [timerRemaining, setTimerRemaining] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Shelf & moved Desktop items state
  const [shelfFiles, setShelfFiles] = useState<ShelfFile[]>([]);
  const [desktopItems, setDesktopItems] = useState<ShelfFile[]>([]);
  const shelfFilesRef = useRef<ShelfFile[]>([]);
  const desktopItemsRef = useRef<ShelfFile[]>([]);
  shelfFilesRef.current = shelfFiles;
  desktopItemsRef.current = desktopItems;

  const hudCounterRef = useRef(0);
  const hudTimeoutRef = useRef<number | null>(null);
  const lowBatteryWarnedRef = useRef(false);
  const [backdropFailed, setBackdropFailed] = useState(false);

  const currentTrack = TRACKS[trackIndex];
  const resolvedPlatform = resolvePlatform(settings.platformMode);

  useEffect(() => {
    document.documentElement.dataset.platform = resolvedPlatform;
  }, [resolvedPlatform]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
    } catch {}
  }, [events]);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
    } catch {}
  }, [favorites]);

  useEffect(() => {
    return () => {
      shelfFilesRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url));
      desktopItemsRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url));
      audioEngine.stopPad(true);
    };
  }, []);

  const showHud = useCallback((kind: HudKind, extra?: Partial<HudPayload>) => {
    hudCounterRef.current += 1;
    const payload: HudPayload = { id: hudCounterRef.current, kind, ...extra };
    setExpanded(false);
    setHud(payload);
  }, []);

  useEffect(() => {
    if (hudTimeoutRef.current) {
      window.clearTimeout(hudTimeoutRef.current);
      hudTimeoutRef.current = null;
    }
    if (!hud || hudHovered) return;
    hudTimeoutRef.current = window.setTimeout(() => {
      setHud(null);
    }, 2600);
    return () => {
      if (hudTimeoutRef.current) window.clearTimeout(hudTimeoutRef.current);
    };
  }, [hud, hudHovered]);

  // Listen to real device battery when supported by the browser
  useEffect(() => {
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (type: string, listener: () => void) => void;
        removeEventListener: (type: string, listener: () => void) => void;
      }>;
    };
    if (typeof nav.getBattery !== 'function') return;

    let batteryObj: {
      level: number;
      charging: boolean;
      addEventListener: (type: string, listener: () => void) => void;
      removeEventListener: (type: string, listener: () => void) => void;
    } | null = null;

    const sync = () => {
      if (!batteryObj) return;
      setBattery({
        level: Math.round(batteryObj.level * 100),
        charging: batteryObj.charging,
      });
    };

    nav
      .getBattery()
      .then((b) => {
        batteryObj = b;
        sync();
        b.addEventListener('levelchange', sync);
        b.addEventListener('chargingchange', sync);
      })
      .catch(() => {});

    return () => {
      if (batteryObj) {
        batteryObj.removeEventListener('levelchange', sync);
        batteryObj.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  // Automatically send low-battery alert message once when reaching <= 20% unplugged
  useEffect(() => {
    const isLow = !battery.charging && battery.level <= 20;
    if (isLow && !lowBatteryWarnedRef.current) {
      lowBatteryWarnedRef.current = true;
      if (settings.enableUiChimes) audioEngine.playChime('timer');
      showHud('low-battery', { value: battery.level });
    } else if (!isLow) {
      lowBatteryWarnedRef.current = false;
    }
  }, [battery.level, battery.charging, settings.enableUiChimes, showHud]);

  useEffect(() => {
    audioEngine.setVolume(volume / 100);
  }, [volume]);

  useEffect(() => {
    if (isPlaying && settings.enableAmbientAudio) {
      audioEngine.startPad(currentTrack.chordHz);
    } else {
      audioEngine.stopPad();
    }
  }, [isPlaying, currentTrack, settings.enableAmbientAudio]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setProgressSec((prev) => {
        if (prev + 1 >= currentTrack.durationSec) {
          if (isRepeat) return 0;
          setTrackIndex((idx) => {
            if (isShuffle && TRACKS.length > 1) {
              let next = idx;
              while (next === idx) next = Math.floor(Math.random() * TRACKS.length);
              return next;
            }
            return (idx + 1) % TRACKS.length;
          });
          return 0;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrack.durationSec, isRepeat, isShuffle]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemaining((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          if (settings.enableUiChimes) audioEngine.playChime('timer');
          showHud('timer-done');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, settings.enableUiChimes, showHud]);

  const handleExpand = useCallback((tab?: NotchTab) => {
    setHud(null);
    if (tab) setActiveTab(tab);
    setExpanded(true);
  }, []);

  const handleCollapse = useCallback(() => {
    setExpanded(false);
  }, []);

  const handleSelectDockTab = useCallback(
    (tab: NotchTab) => {
      if (expanded && activeTab === tab) {
        setExpanded(false);
      } else {
        setHud(null);
        setActiveTab(tab);
        setExpanded(true);
      }
    },
    [expanded, activeTab]
  );

  const handleVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    setVolume(clamped);
    audioEngine.setVolume(clamped / 100);
  }, []);

  const handleBrightnessChange = useCallback((val: number) => {
    setBrightness(Math.max(20, Math.min(100, val)));
  }, []);

  const handleToggleBatteryCharging = useCallback(() => {
    setBattery((prev) => {
      const next = { ...prev, charging: !prev.charging };
      if (settings.enableUiChimes && next.charging) {
        audioEngine.playChime('charge');
      }
      showHud('charging', { active: next.charging, value: next.level });
      return next;
    });
  }, [settings.enableUiChimes, showHud]);

  const handleSimulateLowBattery = useCallback(() => {
    setBattery((prev) => {
      if (!prev.charging && prev.level <= 20) {
        showHud('charging', { active: false, value: 84 });
        return { level: 84, charging: false };
      }
      // Reset flag so the <=20% effect fires the red low-battery alert message cleanly
      lowBatteryWarnedRef.current = false;
      return { level: 20, charging: false };
    });
  }, [showHud]);

  const handleToggleFocusMode = useCallback(() => {
    setFocusMode((prev) => {
      const next = !prev;
      showHud('focus', { active: next });
      return next;
    });
  }, [showHud]);

  const handleTriggerHud = useCallback(
    (
      kind: 'volume' | 'brightness' | 'charging' | 'focus' | 'headphones' | 'earphones' | 'earbuds'
    ) => {
      if (kind === 'charging') {
        handleToggleBatteryCharging();
        return;
      }
      if (kind === 'focus') {
        handleToggleFocusMode();
        return;
      }
      if (kind === 'headphones' || kind === 'earphones' || kind === 'earbuds') {
        if (settings.enableUiChimes) audioEngine.playChime('connect');
        const value = kind === 'earbuds' ? 88 : kind === 'earphones' ? 100 : 92;
        const sublabel = kind === 'earphones' ? 'Line Out' : 'Connected';
        showHud(kind, { value, sublabel });
        return;
      }
      showHud(kind, { value: kind === 'volume' ? volume : brightness });
    },
    [
      handleToggleBatteryCharging,
      handleToggleFocusMode,
      settings.enableUiChimes,
      showHud,
      volume,
      brightness,
    ]
  );

  const handlePrevTrack = useCallback(() => {
    if (progressSec > 4) {
      setProgressSec(0);
      return;
    }
    setTrackIndex((idx) => (idx - 1 + TRACKS.length) % TRACKS.length);
    setProgressSec(0);
  }, [progressSec]);

  const handleNextTrack = useCallback(() => {
    setTrackIndex((idx) => {
      if (isShuffle && TRACKS.length > 1) {
        let next = idx;
        while (next === idx) next = Math.floor(Math.random() * TRACKS.length);
        return next;
      }
      return (idx + 1) % TRACKS.length;
    });
    setProgressSec(0);
  }, [isShuffle]);

  const handleToggleFavorite = useCallback(() => {
    setFavorites((prev) =>
      prev.includes(currentTrack.id)
        ? prev.filter((id) => id !== currentTrack.id)
        : [...prev, currentTrack.id]
    );
  }, [currentTrack.id]);

  const handleToggleEventDone = useCallback((id: string) => {
    setEvents((prev) => prev.map((ev) => (ev.id === id ? { ...ev, done: !ev.done } : ev)));
  }, []);

  const handleAddEvent = useCallback((title: string, time: string, dateKey: string) => {
    const palette = ['#38bdf8', '#f59e0b', '#34d399', '#a78bfa'];
    const accent = palette[Math.floor(Math.random() * palette.length)];
    setEvents((prev) => [
      ...prev,
      {
        id: `ev-${Date.now()}`,
        title,
        time,
        durationLabel: '30m',
        location: 'Scheduled',
        accent,
        dateKey,
      },
    ]);
  }, []);

  const handleDeleteEvent = useCallback((id: string) => {
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
  }, []);

  const handleTimerToggle = useCallback(() => {
    if (timerRemaining === 0) {
      setTimerRemaining(timerTotal);
      setTimerRunning(true);
      return;
    }
    setTimerRunning((r) => !r);
  }, [timerRemaining, timerTotal]);

  const handleTimerReset = useCallback(() => {
    setTimerRunning(false);
    setTimerRemaining(timerTotal);
  }, [timerTotal]);

  const handleTimerPreset = useCallback((seconds: number) => {
    setTimerRunning(false);
    setTimerTotal(seconds);
    setTimerRemaining(seconds);
  }, []);

  const handleAddShelfFiles = useCallback((list: FileList | null) => {
    if (!list || list.length === 0) return;
    const added: ShelfFile[] = Array.from(list).map((file, idx) => ({
      id: `f-${Date.now()}-${idx}`,
      name: file.name.split(/[\\/]/).pop() || file.name,
      size: file.size,
      type: file.type || 'application/octet-stream',
      url: URL.createObjectURL(file),
      addedAt: Date.now(),
      isFolder: false,
      itemCount: 1,
      rawFiles: [file],
    }));
    setShelfFiles((prev) => [...added, ...prev].slice(0, 14));
  }, []);

  // Handles drops onto the notch: both real files/folders from OS AND desktop icons moved back to Shelf
  const handleDropDataTransfer = useCallback(async (dt: DataTransfer) => {
    const desktopId = dt.getData('application/x-nook-desktop-id');
    if (desktopId) {
      const target = desktopItemsRef.current.find((i) => i.id === desktopId);
      if (target) {
        setDesktopItems((prev) => prev.filter((i) => i.id !== desktopId));
        setShelfFiles((prev) => [{ ...target, desktopPos: undefined }, ...prev].slice(0, 14));
      }
      return;
    }

    const items = Array.from(dt.items ?? []);
    if (items.length > 0 && typeof items[0].webkitGetAsEntry === 'function') {
      const added: ShelfFile[] = [];
      for (const item of items) {
        const entry = item.webkitGetAsEntry() as unknown as FsEntry | null;
        if (!entry) continue;
        if (entry.isDirectory) {
          const folderFiles = await readFolderEntry(entry);
          added.push({
            id: `dir-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: entry.name,
            size: folderFiles.reduce((s, f) => s + f.size, 0),
            type: 'folder',
            url: '',
            addedAt: Date.now(),
            isFolder: true,
            itemCount: folderFiles.length,
            rawFiles: folderFiles,
          });
        } else if (entry.isFile && entry.file) {
          const f = await new Promise<File>((res) => entry.file!((file) => res(file)));
          added.push({
            id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: f.name,
            size: f.size,
            type: f.type,
            url: URL.createObjectURL(f),
            addedAt: Date.now(),
            isFolder: false,
            itemCount: 1,
            rawFiles: [f],
          });
        }
      }
      if (added.length > 0) {
        setShelfFiles((prev) => [...added, ...prev].slice(0, 14));
        return;
      }
    }

    if (dt.files?.length) {
      handleAddShelfFiles(dt.files);
    }
  }, [handleAddShelfFiles]);

  const handleRemoveShelfFile = useCallback((id: string) => {
    setShelfFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((f) => f.id !== id);
    });
  }, []);

  const handleClearShelf = useCallback(() => {
    setShelfFiles((prev) => {
      prev.forEach((f) => f.url && URL.revokeObjectURL(f.url));
      return [];
    });
  }, []);

  // Desktop drop zone: moves dragged Shelf item out of the Shelf onto the Desktop canvas
  const handleDesktopDragOver = (e: DragEvent<HTMLDivElement>) => {
    const types = Array.from(e.dataTransfer?.types ?? []);
    if (
      types.includes('application/x-nook-shelf-id') ||
      types.includes('application/x-nook-desktop-id')
    ) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    }
  };

  const handleDesktopDrop = (e: DragEvent<HTMLDivElement>) => {
    const shelfId = e.dataTransfer?.getData('application/x-nook-shelf-id');
    const desktopId = e.dataTransfer?.getData('application/x-nook-desktop-id');

    const clampedX = Math.max(48, Math.min(window.innerWidth - 56, e.clientX));
    const clampedY = Math.max(92, Math.min(window.innerHeight - 120, e.clientY));

    if (shelfId) {
      e.preventDefault();
      const target = shelfFilesRef.current.find((f) => f.id === shelfId);
      if (target) {
        setShelfFiles((prev) => prev.filter((f) => f.id !== shelfId));
        setDesktopItems((prev) => [...prev, { ...target, desktopPos: { x: clampedX, y: clampedY } }]);
      }
      return;
    }

    if (desktopId) {
      e.preventDefault();
      setDesktopItems((prev) =>
        prev.map((item) =>
          item.id === desktopId ? { ...item, desktopPos: { x: clampedX, y: clampedY } } : item
        )
      );
    }
  };

  const handleRemoveDesktopItem = useCallback((id: string) => {
    setDesktopItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.url) URL.revokeObjectURL(target.url);
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#0c0e14]"
      onDragOver={handleDesktopDragOver}
      onDrop={handleDesktopDrop}
      onClick={() => {
        if (expanded) setExpanded(false);
      }}
    >
      {/* Static desktop backdrop responding to Brightness HUD */}
      <div
        className="pointer-events-none fixed inset-0 z-0 transition-[filter] duration-150 ease-out"
        style={{ filter: `brightness(${brightness / 100})` }}
      >
        {!backdropFailed ? (
          <img
            src={STATIC_BACKDROP_URL}
            alt="Desktop background"
            referrerPolicy="no-referrer"
            onError={() => setBackdropFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-slate-800 via-slate-900 to-black" />
        )}
      </div>

      {/* Moved files & folders dropped onto the desktop from the Shelf */}
      {desktopItems.map((item) => (
        <div
          key={item.id}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('application/x-nook-desktop-id', item.id);
            e.dataTransfer.setData('text/plain', item.name);
          }}
          onClick={(e) => e.stopPropagation()}
          style={{
            left: `${item.desktopPos?.x ?? 120}px`,
            top: `${item.desktopPos?.y ?? 140}px`,
          }}
          className="nook-desktop-enter group fixed z-20 flex w-[82px] -translate-x-1/2 -translate-y-1/2 cursor-grab flex-col items-center gap-1 rounded-[12px] p-1.5 transition-all duration-200 hover:scale-105 hover:bg-white/10 active:cursor-grabbing active:scale-95"
          title="Drag back onto the notch to store again"
        >
          <div
            className={`relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-[12px] shadow-[0_8px_20px_rgba(0,0,0,0.4)] backdrop-blur-md ${
              item.isFolder ? 'bg-sky-500/30 text-sky-200' : 'bg-white/15 text-white'
            }`}
          >
            {item.isFolder ? (
              <Folder className="h-6 w-6 fill-sky-400/40" />
            ) : item.type.startsWith('image/') && item.url ? (
              <img
                src={item.url}
                alt={item.name}
                draggable={false}
                className="h-full w-full object-cover"
              />
            ) : (
              <FileText className="h-6 w-6 text-white/90" />
            )}

            <button
              type="button"
              onClick={() => handleRemoveDesktopItem(item.id)}
              aria-label={`Delete ${item.name}`}
              className="absolute right-0.5 top-0.5 rounded-full bg-black/75 p-0.5 text-white/75 opacity-0 transition-opacity hover:text-rose-400 group-hover:opacity-100"
            >
              <X className="h-2.5 w-2.5" />
            </button>
            {!item.isFolder && item.url && (
              <a
                href={item.url}
                download={item.name}
                aria-label={`Download ${item.name}`}
                className="absolute bottom-0.5 right-0.5 rounded-full bg-black/75 p-0.5 text-white/75 opacity-0 transition-opacity hover:text-white group-hover:opacity-100"
              >
                <ArrowDownToLine className="h-2.5 w-2.5" />
              </a>
            )}
          </div>
          <span className="max-w-full truncate rounded px-1 text-center text-[10.5px] font-medium text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
            {item.name}
          </span>
        </div>
      ))}

      {/* Top Menu Bar (adapts for Mac & Windows) */}
      <MenuBar
        battery={battery}
        focusMode={focusMode}
        volume={volume}
        resolvedPlatform={resolvedPlatform}
        onToggleExpanded={handleExpand}
        onTriggerHud={handleTriggerHud}
        onToggleBatteryCharging={handleToggleBatteryCharging}
        onSimulateLowBattery={handleSimulateLowBattery}
        onToggleFocusMode={handleToggleFocusMode}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Centerpiece Nook MacBook Notch */}
      <NotchHousing
        expanded={expanded}
        activeTab={activeTab}
        hud={hud}
        settings={settings}
        track={currentTrack}
        isPlaying={isPlaying}
        progressSec={progressSec}
        isFavorite={favorites.includes(currentTrack.id)}
        isShuffle={isShuffle}
        isRepeat={isRepeat}
        events={events}
        timerRemaining={timerRemaining}
        timerTotal={timerTotal}
        timerRunning={timerRunning}
        shelfFiles={shelfFiles}
        volume={volume}
        brightness={brightness}
        battery={battery}
        focusMode={focusMode}
        onExpand={handleExpand}
        onCollapse={handleCollapse}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setSettingsOpen(true)}
        onTogglePlay={() => setIsPlaying((p) => !p)}
        onPrev={handlePrevTrack}
        onNext={handleNextTrack}
        onSeek={setProgressSec}
        onToggleFavorite={handleToggleFavorite}
        onToggleShuffle={() => setIsShuffle((s) => !s)}
        onToggleRepeat={() => setIsRepeat((r) => !r)}
        onToggleEventDone={handleToggleEventDone}
        onAddEvent={handleAddEvent}
        onDeleteEvent={handleDeleteEvent}
        onTimerToggle={handleTimerToggle}
        onTimerReset={handleTimerReset}
        onTimerPreset={handleTimerPreset}
        onAddShelfFiles={handleAddShelfFiles}
        onDropDataTransfer={handleDropDataTransfer}
        onRemoveShelfFile={handleRemoveShelfFile}
        onClearShelf={handleClearShelf}
        onChangeShareApp={(shareApp) => setSettings((prev) => ({ ...prev, shareApp }))}
        onAddCustomShareApp={(app) =>
          setSettings((prev) => ({
            ...prev,
            shareApp: app,
            customShareApps: prev.customShareApps.includes(app)
              ? prev.customShareApps
              : [...prev.customShareApps, app],
          }))
        }
        onVolumeChange={handleVolumeChange}
        onBrightnessChange={handleBrightnessChange}
        onHudHoverChange={setHudHovered}
      />

      {/* Frosted bottom Dock / Taskbar */}
      <Dock
        expanded={expanded}
        activeTab={activeTab}
        focusMode={focusMode}
        charging={battery.charging}
        resolvedPlatform={resolvedPlatform}
        onSelectTab={handleSelectDockTab}
        onTriggerHud={handleTriggerHud}
        onToggleSettings={() => setSettingsOpen((o) => !o)}
      />

      {/* Offline status indicator */}
      <OfflineIndicator />

      {/* Settings Dialog */}
      <SettingsPopover
        open={settingsOpen}
        settings={settings}
        resolvedPlatform={resolvedPlatform}
        onClose={() => setSettingsOpen(false)}
        onUpdate={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
      />
    </div>
  );
}
