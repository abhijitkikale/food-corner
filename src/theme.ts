import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { Platform, useColorScheme } from 'react-native';

/**
 * Bright pastel system. Pastels are used for surfaces (banners, cards, panels) and always carry dark ink text.
 * The saturated berry accent is reserved for actions, so buttons and links stand out.
 */
export const light = {
  bg: '#FBF7FF', card: '#FFFFFF', ink: '#2B2140', mute: '#5E5578', line: '#E6DCF5',
  accent: '#C2255C', onAccent: '#FFFFFF', accentSoft: '#FFD9E6', chip: '#EBE2FB', ok: '#176B49',
  glass: 'rgba(255,255,255,0.72)',
  rose: '#FFD6E5', peach: '#FFE0CC', butter: '#FFF1B8', mint: '#CDF3E1', sky: '#CBEAFF', lilac: '#E3D8FF',
};
export const dark = {
  bg: '#17121F', card: '#221B2E', ink: '#F3EEFF', mute: '#BDB2D8', line: '#3A2F50',
  accent: '#FF8FB5', onAccent: '#2A0E1B', accentSoft: '#4A2236', chip: '#30264A', ok: '#6FE0B0',
  glass: 'rgba(255,255,255,0.10)',
  rose: '#4D2638', peach: '#4A3228', butter: '#463E1E', mint: '#1F3F36', sky: '#1F3A4D', lilac: '#3A3158',
};
export type Theme = typeof light;

/** Appearance: bright by default (that is the design). "auto" follows the phone's dark mode. */
export type ThemePref = 'light' | 'dark' | 'auto';
const K_THEME = 'foodcorner.theme.v1';
let pref: ThemePref = 'light';
const subs = new Set<() => void>();
AsyncStorage.getItem(K_THEME).then((v) => { if (v === 'light' || v === 'dark' || v === 'auto') { pref = v; subs.forEach((f) => f()); } }).catch(() => {});
export const setThemePref = (v: ThemePref) => { pref = v; AsyncStorage.setItem(K_THEME, v).catch(() => {}); subs.forEach((f) => f()); };
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useThemePref = (): ThemePref => useSyncExternalStore(subscribe, () => pref, () => 'light' as ThemePref);
export const useTheme = (): Theme => {
  const p = useThemePref();
  const sys = useColorScheme();
  return p === 'dark' || (p === 'auto' && sys === 'dark') ? dark : light;
};

/** Stable pastel for a recipe (same category always gets the same colour). */
export function tintFor(key: string, t: Theme): string {
  const list = [t.peach, t.mint, t.lilac, t.butter, t.sky, t.rose];
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return list[h % list.length];
}

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };
export const radius = { s: 8, m: 14, l: 20, xl: 28, pill: 999 };
