import { PlatformMode } from '../types';

export type ResolvedPlatform = 'mac' | 'windows';

interface NavigatorWithUAData extends Navigator {
  userAgentData?: {
    platform?: string;
  };
}

export function detectOS(): ResolvedPlatform {
  if (typeof navigator === 'undefined') return 'mac';
  const nav = navigator as NavigatorWithUAData;
  const raw = (nav.userAgentData?.platform || nav.userAgent || '').toLowerCase();
  if (raw.includes('win')) return 'windows';
  return 'mac';
}

export function resolvePlatform(mode: PlatformMode): ResolvedPlatform {
  if (mode === 'mac' || mode === 'windows') return mode;
  return detectOS();
}

export function isMacSafari(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  return /macintosh|mac os x/.test(ua) && /safari/.test(ua) && !/chrome|chromium|edg/.test(ua);
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase());
}

export function getPlatformLabel(platform: ResolvedPlatform): string {
  return platform === 'windows' ? 'Windows' : 'Mac';
}
