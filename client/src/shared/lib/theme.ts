import { createContext, useContext } from 'react';
export const lightColors = {
  onAccent: '#FFFFFF',
  buttonEdge: '#2855D9',
  paper: '#EAF1FF',
  white: '#F8FAFF',
  ink: '#101B3A',
  inkSoft: '#46577B',
  muted: '#7182A4',
  line: '#D5E1F7',
  violet: '#2563EB',
  violetLight: '#DFE9FF',
  apricot: '#E9A760',
  apricotLight: '#FFF0DA',
  mint: '#DDF3F1',
  green: '#18766E',
  yellow: '#E8BD4D',
  danger: '#A43832',
  banner: '#10264B',
  bannerEdge: '#2C4E85',
  bannerInk: '#FCFAF5',
  bannerMuted: '#D4E1FA',
  bannerAccent: '#A9D0FF',
  warningInk: '#82491E',
  dangerSurface: '#FFF0EC',
};
export const R = { card: 18, field: 12, pill: 99 };

export const darkColors: typeof lightColors = {
  ...lightColors,
  paper: '#09172F',
  white: '#112448',
  ink: '#F3F7FF',
  inkSoft: '#CDD9F3',
  muted: '#95A9D0',
  line: '#2B426B',
  violet: '#78A8FF',
  violetLight: '#1B376B',
  onAccent: '#071A3D',
  buttonEdge: '#9BC0FF',
  apricotLight: '#3F2D20',
  mint: '#173A45',
  green: '#7DD8D0',
  danger: '#FFB4A9',
  banner: '#102B52',
  bannerEdge: '#2C5489',
  warningInk: '#FFD18D',
  dangerSurface: '#422A2B',
};
export const C = Object.fromEntries(Object.entries(lightColors).map(([key,value])=>[
 key,typeof document==='undefined'?value:`var(--madadkor-${key}, ${value})`
])) as typeof lightColors;

export const ColorsContext = createContext(C);
export const useColors = () => useContext(ColorsContext);
