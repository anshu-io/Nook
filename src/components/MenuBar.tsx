import { useEffect, useRef, useState } from 'react';
import {
  BatteryCharging,
  BatteryFull,
  BatteryLow,
  Moon,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  Wifi,
} from 'lucide-react';
import { BatteryState, NotchTab } from '../types';
import { ResolvedPlatform } from '../utils/platform';
import { APP_RELEASE_VERSION, DownloadMenuButtons } from './PWAInstallButton';

interface MenuBarProps {
  battery: BatteryState;
  focusMode: boolean;
  volume: number;
  resolvedPlatform: ResolvedPlatform;
  onToggleExpanded: (tab?: NotchTab) => void;
  onTriggerHud: (
    kind: 'volume' | 'brightness' | 'charging' | 'focus' | 'headphones' | 'earphones' | 'earbuds'
  ) => void;
  onToggleBatteryCharging: () => void;
  onSimulateLowBattery: () => void;
  onToggleFocusMode: () => void;
  onOpenSettings: () => void;
}

type OpenMenu = 'nook' | 'view' | 'triggers' | null;

export function MenuBar({
  battery,
  focusMode,
  volume,
  resolvedPlatform,
  onToggleExpanded,
  onTriggerHud,
  onToggleBatteryCharging,
  onSimulateLowBattery,
  onToggleFocusMode,
  onOpenSettings,
}: MenuBarProps) {
  const [clock, setClock] = useState('');
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const isWin = resolvedPlatform === 'windows';

  useEffect(() => {
    const update = () => {
      const now = new Date();
      const dateStr = now.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
      const timeStr = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      });
      setClock(`${dateStr}  ${timeStr}`);
    };
    update();
    const id = window.setInterval(update, 15000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.('[data-nook-download-dialog="true"]')) return;
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [openMenu]);

  const menuPanelClass = `nook-menu-enter absolute left-0 top-[26px] z-50 min-w-[190px] border border-white/15 bg-[#18191e]/92 p-1.5 text-[12px] text-white/90 shadow-[0_16px_40px_rgba(0,0,0,0.45)] backdrop-blur-2xl ${
    isWin ? 'rounded-[8px]' : 'rounded-[11px]'
  }`;
  const menuItemClass =
    'flex w-full items-center justify-between rounded-[6px] px-2.5 py-1.5 text-left transition-all duration-150 hover:translate-x-[1px] hover:bg-sky-500 hover:text-white active:scale-[0.98]';

  return (
    <header
      ref={barRef}
      className={`fixed inset-x-0 top-0 z-40 flex h-[28px] items-center justify-between border-b border-white/[0.08] px-3.5 text-white/95 backdrop-blur-xl drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)] transition-colors duration-300 ${
        isWin ? 'bg-[#12141a]/55' : 'bg-black/22'
      }`}
    >
      {/* Left menu items */}
      <div className="flex items-center gap-0.5 text-[12px] font-medium">
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'nook' ? null : 'nook'))}
          aria-label="Nook menu"
          className={`flex h-5 items-center rounded-[5px] px-1.5 transition-colors hover:bg-white/15 ${
            openMenu === 'nook' ? 'bg-white/20' : ''
          }`}
        >
          <svg width="13" height="10" viewBox="0 0 14 11" fill="currentColor" aria-hidden="true">
            <path d="M0 0h14v2.2a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V0zm3.5 6.4h7a1.5 1.5 0 0 1 0 3h-7a1.5 1.5 0 0 1 0-3z" />
          </svg>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'nook' ? null : 'nook'))}
            className={`h-5 rounded-[5px] px-2 font-semibold whitespace-nowrap shrink-0 transition-colors hover:bg-white/15 ${
              openMenu === 'nook' ? 'bg-white/20' : ''
            }`}
          >
            Nook
          </button>
          {openMenu === 'nook' && (
            <div className={menuPanelClass}>
              <div className="flex items-center justify-between px-2.5 py-1 text-[10px] font-medium text-white/45">
                <span>Nook Release</span>
                <span className="font-mono text-white/65">{APP_RELEASE_VERSION}</span>
              </div>
              <div className="my-1 h-px bg-white/10" />
              <button
                type="button"
                onClick={() => {
                  onOpenSettings();
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Settings…</span>
              </button>
              <div className="my-1 h-px bg-white/10" />
              <DownloadMenuButtons onAction={() => setOpenMenu(null)} />
              <div className="my-1 h-px bg-white/10" />
              <button
                type="button"
                onClick={() => {
                  onToggleExpanded('music');
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Expand Notch</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'view' ? null : 'view'))}
            className={`h-5 rounded-[5px] px-2 whitespace-nowrap shrink-0 transition-colors hover:bg-white/15 ${
              openMenu === 'view' ? 'bg-white/20' : ''
            }`}
          >
            View
          </button>
          {openMenu === 'view' && (
            <div className={menuPanelClass}>
              {(['music', 'calendar', 'timer', 'shelf'] as NotchTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    onToggleExpanded(tab);
                    setOpenMenu(null);
                  }}
                  className={menuItemClass}
                >
                  <span className="capitalize">{tab}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'triggers' ? null : 'triggers'))}
            className={`h-5 rounded-[5px] px-2 whitespace-nowrap shrink-0 transition-colors hover:bg-white/15 ${
              openMenu === 'triggers' ? 'bg-white/20' : ''
            }`}
          >
            HUDs
          </button>
          {openMenu === 'triggers' && (
            <div className={menuPanelClass}>
              <button
                type="button"
                onClick={() => {
                  onTriggerHud('volume');
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Volume</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTriggerHud('brightness');
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Brightness</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleBatteryCharging();
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Toggle Charging</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSimulateLowBattery();
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>{battery.level <= 20 && !battery.charging ? 'Restore Battery (84%)' : 'Simulate 20% Battery'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleFocusMode();
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Do Not Disturb</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTriggerHud('headphones');
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Headphones Connected</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTriggerHud('earbuds');
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Earbuds Connected</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onTriggerHud('earphones');
                  setOpenMenu(null);
                }}
                className={menuItemClass}
              >
                <span>Earphones Connected</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right system icons */}
      <div className="flex items-center gap-0.5 text-[11.5px] font-medium">
        {focusMode && (
          <button
            type="button"
            onClick={onToggleFocusMode}
            title="Do Not Disturb is On"
            aria-label="Toggle Do Not Disturb"
            className="flex h-5 w-5 items-center justify-center rounded-[5px] transition-colors hover:bg-white/15"
          >
            <Moon className="h-3 w-3 fill-current" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onTriggerHud('volume')}
          title="Show volume HUD"
          aria-label="Show volume HUD"
          className="flex h-5 w-5 items-center justify-center rounded-[5px] transition-colors hover:bg-white/15"
        >
          {volume === 0 ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
        </button>

        <button
          type="button"
          onClick={onToggleBatteryCharging}
          title="Toggle charging HUD"
          aria-label="Toggle charging state"
          className={`flex h-5 items-center gap-1 rounded-[5px] px-1.5 font-mono text-[11px] tabular-nums transition-colors hover:bg-white/15 ${
            !battery.charging && battery.level <= 20 ? 'text-rose-500' : ''
          }`}
        >
          <span className="hidden sm:inline">{battery.level}%</span>
          {battery.charging ? (
            <BatteryCharging className="h-3.5 w-3.5 text-emerald-400 nook-charge-glow" />
          ) : battery.level <= 20 ? (
            <BatteryLow className="h-3.5 w-3.5 text-rose-500 nook-low-pulse" />
          ) : (
            <BatteryFull className="h-3.5 w-3.5" />
          )}
        </button>

        <span className="hidden h-5 w-5 items-center justify-center sm:flex" aria-hidden="true">
          <Wifi className="h-3 w-3" />
        </span>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Notch settings"
          aria-label="Open settings"
          className="flex h-5 w-5 items-center justify-center rounded-[5px] transition-colors hover:bg-white/15"
        >
          <SlidersHorizontal className="h-3 w-3" />
        </button>

        <span className="ml-1 hidden whitespace-nowrap font-mono text-[11px] tabular-nums md:inline">
          {clock}
        </span>
      </div>
    </header>
  );
}
