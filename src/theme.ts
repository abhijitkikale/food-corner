import { Platform, useColorScheme } from 'react-native';

export const light = {
  bg: '#F3F6EF', card: '#FFFFFF', ink: '#1D2A1F', mute: '#566659', line: '#DAE3D5',
  accent: '#B83A18', onAccent: '#FFFFFF', accentSoft: '#F7E0D6', chip: '#E4ECDD', ok: '#2F6B3A',
};
export const dark = {
  bg: '#121813', card: '#1B241C', ink: '#EEF3EA', mute: '#A3B3A6', line: '#2B382D',
  accent: '#F08A66', onAccent: '#1A0F0A', accentSoft: '#3A2219', chip: '#243026', ok: '#7FCB8D',
};
export type Theme = typeof light;
export const useTheme = (): Theme => (useColorScheme() === 'dark' ? dark : light);

export const serif = Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia, "Times New Roman", serif' });
export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 24 };
export const radius = { s: 8, m: 14, l: 20, pill: 999 };
