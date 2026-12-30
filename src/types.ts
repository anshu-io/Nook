export type NotchTab = 'music' | 'calendar' | 'timer' | 'shelf';

export type HudKind =
  | 'volume'
  | 'brightness'
  | 'charging'
  | 'low-battery'
  | 'focus'
  | 'headphones'
  | 'earphones'
  | 'earbuds'
  | 'timer-done'
  | 'track';

export interface HudPayload {
  id: number;
  kind: HudKind;
  value?: number;
  label?: string;
  sublabel?: string;
  active?: boolean;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  coverUrl: string;
  accent: string;
  chordHz: number[];
}

export interface CalendarEvent {
  id: string;
  title: string;
  time: string;
  durationLabel: string;
  location: string;
  accent: string;
  dateKey?: string;
  done?: boolean;
}

export interface ShelfFile {
  id: string;
  name: string;
  size: number;
  type: string;
  url: string;
  addedAt: number;
  isFolder?: boolean;
  itemCount?: number;
  rawFiles?: File[];
  desktopPos?: { x: number; y: number };
}

export type MusicSource = 'now-playing' | 'apple-music' | 'spotify';
export type PlatformMode = 'auto' | 'mac' | 'windows';

export interface NotchSettings {
  expandOnHover: boolean;
  showCompactActivity: boolean;
  showCameraLens: boolean;
  enableAmbientAudio: boolean;
  enableUiChimes: boolean;
  springStyle: 'snappy' | 'fluid';
  musicSource: MusicSource;
  platformMode: PlatformMode;
  shareApp: string;
  customShareApps: string[];
}

export interface BatteryState {
  level: number;
  charging: boolean;
}
