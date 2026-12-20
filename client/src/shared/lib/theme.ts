import { createContext, useContext } from 'react';
import { Platform, type ViewStyle } from 'react-native';
export const lightColors = {
  onAccent: '#FFFFFF',
  buttonEdge: '#4C65A5',
  paper: '#E7EBF3',
  white: '#E7EBF3',
  ink: '#293955',
  inkSoft: '#5B6A84',
  muted: '#7A879D',
  line: '#D2DBE9',
  violet: '#5B73B5',
  violetLight: '#DDE5F3',
  clayHighlight: '#F9FBFF',
  clayShadow: '#A9B5C8',
  apricot: '#C9945D',
  apricotLight: '#F3E7D9',
  mint: '#DDEBE6',
  green: '#47766A',
  yellow: '#D4AA53',
  danger: '#A95658',
  banner: '#253A65',
  bannerEdge: '#526A9C',
  bannerInk: '#F7F9FD',
  bannerMuted: '#D4DDF0',
  bannerAccent: '#C8D7F4',
  warningInk: '#805B36',
  dangerSurface: '#F2E2E2',
};
export const R = { card: 18, field: 12, pill: 99 };

export const darkColors: typeof lightColors = {
  ...lightColors,
  paper: '#171E2D',
  white: '#1B2538',
  ink: '#EEF2FA',
  inkSoft: '#C3CEE1',
  muted: '#93A0B7',
  line: '#303B50',
  violet: '#9AAFE8',
  violetLight: '#26334B',
  clayHighlight: '#2E3A50',
  clayShadow: '#0B111D',
  onAccent: '#263650',
  buttonEdge: '#B3C2EE',
  apricotLight: '#3B3028',
  mint: '#243A3B',
  green: '#98C8B9',
  danger: '#E5A1A0',
  banner: '#26385B',
  bannerEdge: '#40567D',
  bannerInk: '#EEF2FA',
  bannerMuted: '#C3CEE1',
  bannerAccent: '#D1DDF7',
  warningInk: '#FFD18D',
  dangerSurface: '#422A2B',
};

export function claySurface(colors: typeof lightColors, elevation = 3): ViewStyle {
  return {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.clayHighlight,
    shadowColor: colors.clayShadow,
    shadowOpacity: 0.42,
    shadowRadius: 16,
    shadowOffset: { width: 5, height: 5 },
    elevation,
    ...(Platform.OS === 'web'
      ? { boxShadow: `6px 6px 14px ${colors.clayShadow}, -6px -6px 14px ${colors.clayHighlight}` }
      : {}),
  };
}
export const C = Object.fromEntries(Object.entries(lightColors).map(([key,value])=>[
 key,typeof document==='undefined'?value:`var(--madadkor-${key}, ${value})`
])) as typeof lightColors;

export const ColorsContext = createContext(C);
export const useColors = () => useContext(ColorsContext);
