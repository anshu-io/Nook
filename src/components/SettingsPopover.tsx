import { X } from 'lucide-react';
import { MusicSource, NotchSettings, PlatformMode } from '../types';
import { MUSIC_SOURCES, PLATFORM_MODES } from '../data/presets';
import { getPlatformLabel, ResolvedPlatform } from '../utils/platform';

interface SettingsPopoverProps {
  open: boolean;
  settings: NotchSettings;
  resolvedPlatform: ResolvedPlatform;
  isElectron?: boolean;
  onClose: () => void;
  onUpdate: (patch: Partial<NotchSettings>) => void;
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className="flex w-full items-center justify-between gap-4 rounded-[10px] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06]"
    >
      <div className="min-w-0">
        <p className="text-[12.5px] font-medium text-white">{label}</p>
        <p className="text-[11px] text-white/48">{description}</p>
      </div>
      <span
        className={`relative h-[20px] w-[34px] shrink-0 rounded-full transition-colors duration-250 ${
          checked ? 'bg-sky-500' : 'bg-white/18'
        }`}
      >
        <span
          className={`absolute top-[2px] h-[16px] w-[16px] rounded-full bg-white shadow transition-transform duration-300 ease-[cubic-bezier(0.28,1.32,0.44,1)] ${
            checked ? 'translate-x-[16px]' : 'translate-x-[2px]'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsPopover({
  open,
  settings,
  resolvedPlatform,
  isElectron = false,
  onClose,
  onUpdate,
}: SettingsPopoverProps) {
  if (!open) return null;

  const isWin = resolvedPlatform === 'windows';

  return (
    <div
      className={`nook-backdrop-enter fixed inset-0 z-50 flex justify-center p-3 ${
        isElectron
          ? 'items-start bg-transparent pt-9'
          : 'items-center bg-black/28 backdrop-blur-[2px]'
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="Nook Settings"
        onClick={(e) => e.stopPropagation()}
        className={`nook-modal-enter notch-scroll max-h-[calc(100vh-48px)] w-full max-w-[368px] overflow-y-auto border border-white/15 bg-[#121318]/94 p-4 text-white shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-2xl ${
          isWin ? 'rounded-[12px]' : 'rounded-[20px]'
        }`}
      >
        <div className="mb-3 flex items-center justify-between px-1">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[15px] font-semibold tracking-tight text-white">Nook Settings</h2>
              <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-white/65">
                v1.0
              </span>
            </div>
            <p className="text-[11.5px] text-white/45">
              Optimized for {getPlatformLabel(resolvedPlatform)} · Windows &amp; Mac ready
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-white/18 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Platform style selector */}
        <div className="mb-2.5 px-1">
          <p className="mb-1.5 text-[11.5px] font-medium text-white/65">Platform style</p>
          <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-white/[0.08] p-1">
            {PLATFORM_MODES.map((mode) => {
              const active = settings.platformMode === mode.id;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => onUpdate({ platformMode: mode.id as PlatformMode })}
                  className={`rounded-[7px] px-2 py-1.5 text-[11px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-white text-black shadow-sm'
                      : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Music source selector */}
        <div className="mb-2.5 px-1">
          <p className="mb-1.5 text-[11.5px] font-medium text-white/65">Music source</p>
          <div className="grid grid-cols-3 gap-1 rounded-[10px] bg-white/[0.08] p-1">
            {MUSIC_SOURCES.map((src) => {
              const active = settings.musicSource === src.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => onUpdate({ musicSource: src.id as MusicSource })}
                  className={`rounded-[7px] px-2 py-1.5 text-[11px] font-medium whitespace-nowrap transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-white text-black shadow-sm'
                      : 'text-white/65 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  {src.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="my-2 h-px bg-white/10" />

        {/* Toggles */}
        <div className="flex flex-col gap-0.5">
          <ToggleRow
            label="Expand on hover"
            description="Open notch when pointer rests on it"
            checked={settings.expandOnHover}
            onChange={(v) => onUpdate({ expandOnHover: v })}
          />
          <ToggleRow
            label="Compact live activity"
            description="Show pixel bar, timer, or battery wings"
            checked={settings.showCompactActivity}
            onChange={(v) => onUpdate({ showCompactActivity: v })}
          />
          <ToggleRow
            label="Camera lens detail"
            description="Subtle bezel lens glint at center"
            checked={settings.showCameraLens}
            onChange={(v) => onUpdate({ showCameraLens: v })}
          />
          <ToggleRow
            label="Ambient playback synth"
            description="Play gentle audio pad with music"
            checked={settings.enableAmbientAudio}
            onChange={(v) => onUpdate({ enableAmbientAudio: v })}
          />
          <ToggleRow
            label="UI chimes"
            description="Soft sounds for charging and timer"
            checked={settings.enableUiChimes}
            onChange={(v) => onUpdate({ enableUiChimes: v })}
          />
        </div>

        <div className="my-2.5 h-px bg-white/10" />

        {/* Spring physics */}
        <div className="flex items-center justify-between px-2.5 py-1">
          <span className="text-[12px] font-medium text-white/75">Animation feel</span>
          <div className="flex items-center gap-1 rounded-[9px] bg-white/[0.08] p-0.5">
            {(['fluid', 'snappy'] as const).map((style) => (
              <button
                key={style}
                type="button"
                onClick={() => onUpdate({ springStyle: style })}
                className={`rounded-[7px] px-2.5 py-1 text-[11px] font-medium capitalize transition-all duration-200 active:scale-95 ${
                  settings.springStyle === style
                    ? 'bg-white text-black shadow-sm'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                {style}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
