import albumSolstice from '../assets/images/album_solstice_1798644372930.jpg';
import albumDrift from '../assets/images/album_drift_1798644371609.jpg';
import albumNocturne from '../assets/images/album_nocturne_1798644372091.jpg';
import { CalendarEvent, MusicSource, NotchSettings, PlatformMode, Track } from '../types';

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export const TRACKS: Track[] = [
  {
    id: 'solstice',
    title: 'Smoked Glass',
    artist: 'Nora Halvorsen',
    album: 'Quiet Interiors',
    durationSec: 234,
    coverUrl: albumSolstice,
    accent: '#f59e0b',
    chordHz: [146.83, 220.0, 261.63, 329.63],
  },
  {
    id: 'drift',
    title: 'Harbor Fog',
    artist: 'Kaito Mori',
    album: 'Low Tide Letters',
    durationSec: 198,
    coverUrl: albumDrift,
    accent: '#7dd3fc',
    chordHz: [130.81, 196.0, 246.94, 293.66],
  },
  {
    id: 'nocturne',
    title: 'Green Mercury',
    artist: 'Soren Lind',
    album: 'Night Optics',
    durationSec: 262,
    coverUrl: albumNocturne,
    accent: '#34d399',
    chordHz: [123.47, 185.0, 220.0, 293.66],
  },
];

const today = new Date();
const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
const inThreeDays = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 3);

export const INITIAL_EVENTS: CalendarEvent[] = [
  {
    id: 'ev-1',
    title: 'Design Critique — Notch Polish',
    time: '10:30 AM',
    durationLabel: '30m',
    location: 'Studio Room B',
    accent: '#38bdf8',
    dateKey: toDateKey(today),
  },
  {
    id: 'ev-2',
    title: 'Coffee with Maya',
    time: '1:00 PM',
    durationLabel: '45m',
    location: 'Sightglass',
    accent: '#f59e0b',
    dateKey: toDateKey(today),
  },
  {
    id: 'ev-3',
    title: 'Weekly Product Sync',
    time: '3:30 PM',
    durationLabel: '1h',
    location: 'Video Call',
    accent: '#34d399',
    dateKey: toDateKey(tomorrow),
  },
  {
    id: 'ev-4',
    title: 'Quarterly Roadmap Review',
    time: '11:00 AM',
    durationLabel: '45m',
    location: 'Boardroom A',
    accent: '#a78bfa',
    dateKey: toDateKey(inThreeDays),
  },
];

export const DEFAULT_SHARE_APPS = [
  'AirDrop',
  'Quick Share',
  'Blip',
  'LocalSend',
  'Messages',
  'Mail',
  'Nearby Share',
];

export const PLATFORM_MODES: { id: PlatformMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'mac', label: 'Mac' },
  { id: 'windows', label: 'Windows' },
];

export const MUSIC_SOURCES: { id: MusicSource; label: string; accent: string | null }[] = [
  { id: 'now-playing', label: 'Playing Now', accent: null },
  { id: 'apple-music', label: 'Apple Music', accent: '#fa2d48' },
  { id: 'spotify', label: 'Spotify', accent: '#1db954' },
];

export function getMusicSourceMeta(source: MusicSource, fallbackAccent: string) {
  const match = MUSIC_SOURCES.find((s) => s.id === source) ?? MUSIC_SOURCES[0];
  return {
    label: match.label,
    accent: match.accent ?? fallbackAccent,
    showSourceSuffix: source !== 'now-playing',
  };
}

export const DEFAULT_SETTINGS: NotchSettings = {
  expandOnHover: false,
  showCompactActivity: true,
  showCameraLens: true,
  enableAmbientAudio: true,
  enableUiChimes: true,
  springStyle: 'fluid',
  musicSource: 'now-playing',
  platformMode: 'auto',
  shareApp: 'AirDrop',
  customShareApps: [],
};
