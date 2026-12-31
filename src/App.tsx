/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { NotchHousing } from './components/NotchHousing';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsPopover } from './components/SettingsPopover';
import {
  DEFAULT_SETTINGS,
  INITIAL_EVENTS,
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
  const isElectron = typeof window !== 'undefined' && Boolean(window.nookDesktop?.isElectron);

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
  const [focusMode] = useState(false);
  const [hud, setHud] = useState<HudPayload | null>(null);
  const [hudHovered, setHudHovered] = useState(false);

  // Timer state
  const [timerTotal, setTimerTotal] = useState(25 * 60);
  const [timerRemaining, setTimerRemaining] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Shelf state (real OS desktop replaces the simulated in-app desktop area)
  const [shelfFiles, setShelfFiles] = useState<ShelfFile[]>([]);
  const shelfFilesRef = useRef<ShelfFile[]>([]);
  shelfFilesRef.current = shelfFiles;

  const hudCounterRef = useRef(0);
  const hudTimeoutRef = useRef<number | null>(null);
  const lowBatteryWarnedRef = useRef(false);

  const currentTrack = TRACKS[trackIndex];
  const resolvedPlatform = resolvePlatform(settings.platformMode);

  useEffect(() => {
    document.documentElement.dataset.platform = resolvedPlatform;
  }, [resolvedPlatform]);

  useEffect(() => {
    if (isElectron) {
      document.documentElement.dataset.electron = 'true';
    } else {
      delete document.documentElement.dataset.electron;
    }
  }, [isElectron]);

  // Listen to Electron tray "Settings…" action
  useEffect(() => {
    if (!window.nookDesktop?.onOpenSettings) return;
    return window.nookDesktop.onOpenSettings(() => {
      setExpanded(false);
      setHud(null);
      setSettingsOpen(true);
    });
  }, []);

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

  // Listen to real device battery when supported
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

  const handleVolumeChange = useCallback((val: number) => {
    const clamped = Math.max(0, Math.min(100, val));
    setVolume(clamped);
    audioEngine.setVolume(clamped / 100);
  }, []);

  const handleBrightnessChange = useCallback((val: number) => {
    setBrightness(Math.max(20, Math.min(100, val)));
  }, []);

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

  // Handles drops of real OS files & folders onto the notch shelf
  const handleDropDataTransfer = useCallback(
    async (dt: DataTransfer) => {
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
              name: f.name.split(/[\\/]/).pop() || f.name,
              size: f.size,
              type: f.type || 'application/octet-stream',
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
    },
    [handleAddShelfFiles]
  );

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

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-transparent"
      onClick={() => {
        if (expanded) setExpanded(false);
      }}
    >
      {/* Subtle brightness dimming veil in web preview only (Electron keeps full transparency) */}
      {!isElectron && (
        <div
          className="pointer-events-none fixed inset-0 z-0 bg-black transition-opacity duration-150 ease-out"
          style={{ opacity: Math.max(0, Math.min(0.7, ((100 - brightness) / 100) * 0.75)) }}
        />
      )}

      {/* Centerpiece Nook Notch */}
      <NotchHousing
        expanded={expanded}
        activeTab={activeTab}
        hud={hud}
        settings={settings}
        settingsOpen={settingsOpen}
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
        onOpenSettings={() => {
          setExpanded(false);
          setSettingsOpen(true);
        }}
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

      {/* Offline status indicator (web mode only) */}
      {!isElectron && <OfflineIndicator />}

      {/* Settings Dialog */}
      <SettingsPopover
        open={settingsOpen}
        settings={settings}
        resolvedPlatform={resolvedPlatform}
        isElectron={isElectron}
        onClose={() => setSettingsOpen(false)}
        onUpdate={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
      />
    </div>
  );
}
