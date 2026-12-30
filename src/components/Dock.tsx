import { useRef } from 'react';
import {
  BatteryCharging,
  Calendar,
  FolderOpen,
  Headphones,
  Moon,
  Music,
  Settings,
  Sun,
  Timer,
  Volume2,
} from 'lucide-react';
import { NotchTab } from '../types';
import { ResolvedPlatform } from '../utils/platform';

interface DockProps {
  expanded: boolean;
  activeTab: NotchTab;
  focusMode: boolean;
  charging: boolean;
  resolvedPlatform: ResolvedPlatform;
  onSelectTab: (tab: NotchTab) => void;
  onTriggerHud: (
    kind: 'volume' | 'brightness' | 'charging' | 'focus' | 'headphones' | 'earphones' | 'earbuds'
  ) => void;
  onToggleSettings: () => void;
}

const AUDIO_CYCLE: Array<'headphones' | 'earbuds' | 'earphones'> = [
  'headphones',
  'earbuds',
  'earphones',
];

export function Dock({
  expanded,
  activeTab,
  focusMode,
  charging,
  resolvedPlatform,
  onSelectTab,
  onTriggerHud,
  onToggleSettings,
}: DockProps) {
  const audioIdxRef = useRef(0);
  const isWin = resolvedPlatform === 'windows';

  const dockItems = [
    {
      id: 'music',
      label: 'Music',
      icon: Music,
      bg: 'from-rose-500 to-amber-500',
      active: expanded && activeTab === 'music',
      onClick: () => onSelectTab('music'),
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: Calendar,
      bg: 'from-sky-500 to-blue-600',
      active: expanded && activeTab === 'calendar',
      onClick: () => onSelectTab('calendar'),
    },
    {
      id: 'timer',
      label: 'Timer',
      icon: Timer,
      bg: 'from-amber-400 to-orange-600',
      active: expanded && activeTab === 'timer',
      onClick: () => onSelectTab('timer'),
    },
    {
      id: 'shelf',
      label: 'Shelf',
      icon: FolderOpen,
      bg: 'from-slate-500 to-slate-700',
      active: expanded && activeTab === 'shelf',
      onClick: () => onSelectTab('shelf'),
    },
  ];

  const hudItems = [
    {
      id: 'hud-vol',
      label: 'Volume HUD',
      icon: Volume2,
      active: false,
      onClick: () => onTriggerHud('volume'),
    },
    {
      id: 'hud-bright',
      label: 'Brightness HUD',
      icon: Sun,
      active: false,
      onClick: () => onTriggerHud('brightness'),
    },
    {
      id: 'hud-charge',
      label: 'Charging HUD',
      icon: BatteryCharging,
      active: charging,
      onClick: () => onTriggerHud('charging'),
    },
    {
      id: 'hud-focus',
      label: 'Focus Mode',
      icon: Moon,
      active: focusMode,
      onClick: () => onTriggerHud('focus'),
    },
    {
      id: 'hud-airpods',
      label: 'Headphones / Earbuds / Earphones',
      icon: Headphones,
      active: false,
      onClick: () => {
        const next = AUDIO_CYCLE[audioIdxRef.current % AUDIO_CYCLE.length];
        audioIdxRef.current += 1;
        onTriggerHud(next);
      },
    },
  ];

  const dockIconAnim =
    'transition-[transform,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.28,1.32,0.44,1)] group-hover:-translate-y-2 group-hover:scale-112 group-hover:shadow-[0_12px_24px_rgba(0,0,0,0.45)] group-active:scale-92';

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-40 flex justify-center px-3 ${
        isWin ? 'bottom-3' : 'bottom-4'
      }`}
    >
      <nav
        aria-label={isWin ? 'Nook Taskbar' : 'Nook Dock'}
        className={`nook-dock-enter pointer-events-auto flex items-center gap-1.5 border border-white/18 px-2.5 shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur-2xl transition-all duration-300 ${
          isWin ? 'rounded-[12px] bg-[#14161e]/68 py-1.5' : 'rounded-[22px] bg-black/38 py-2'
        }`}
      >
        {dockItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              title={item.label}
              className="group relative flex flex-col items-center focus-visible:outline-none"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center bg-gradient-to-br text-white shadow-[0_6px_14px_rgba(0,0,0,0.32)] ${
                  isWin ? 'rounded-[8px]' : 'rounded-[12px]'
                } ${dockIconAnim} ${item.bg}`}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span
                className={`mt-1 rounded-full bg-white transition-all duration-300 ease-[cubic-bezier(0.28,1.32,0.44,1)] ${
                  isWin ? 'h-[3px] w-3.5' : 'h-1 w-1'
                } ${item.active ? 'scale-100 opacity-90' : 'scale-0 opacity-0'}`}
              />
            </button>
          );
        })}

        <span className="mx-1 h-8 w-px bg-white/16" aria-hidden="true" />

        {hudItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-label={item.label}
              title={item.label}
              className="group relative flex flex-col items-center focus-visible:outline-none"
            >
              <span
                className={`flex h-10 w-10 items-center justify-center border ${
                  isWin ? 'rounded-[8px]' : 'rounded-[12px]'
                } ${dockIconAnim} ${
                  item.active
                    ? 'border-white/30 bg-white/22 text-white'
                    : 'border-white/12 bg-white/10 text-white/85 hover:bg-white/18'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </span>
              <span className={`mt-1 rounded-full opacity-0 ${isWin ? 'h-[3px] w-3.5' : 'h-1 w-1'}`} />
            </button>
          );
        })}

        <span className="mx-1 h-8 w-px bg-white/16" aria-hidden="true" />

        <button
          type="button"
          onClick={onToggleSettings}
          aria-label="Settings"
          title="Settings"
          className="group flex flex-col items-center focus-visible:outline-none"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center border border-white/12 bg-white/10 text-white/85 hover:bg-white/18 ${
              isWin ? 'rounded-[8px]' : 'rounded-[12px]'
            } ${dockIconAnim}`}
          >
            <Settings className="h-[18px] w-[18px]" />
          </span>
          <span className={`mt-1 rounded-full opacity-0 ${isWin ? 'h-[3px] w-3.5' : 'h-1 w-1'}`} />
        </button>
      </nav>
    </div>
  );
}
