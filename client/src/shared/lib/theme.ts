import { createContext, useContext } from 'react';
export const lightColors = {
  onAccent: '#FFFFFF',
  buttonEdge: '#2348A9',
  paper: '#F5F2ED',
  white: '#FFFDFA',
  ink: '#18243C',
  inkSoft: '#43516A',
  muted: '#526078',
  line: '#DDD8D0',
  violet: '#2B50BA',
  violetLight: '#E7EEFF',
  apricot: '#E9A760',
  apricotLight: '#FFF0DA',
  mint: '#E2F0ED',
  green: '#23665B',
  yellow: '#E8BD4D',
  danger: '#A43832',
  banner: '#182746',
  bannerEdge: '#344869',
  bannerInk: '#FCFAF5',
  bannerMuted: '#D5DFF2',
  bannerAccent: '#FFD18D',
  warningInk: '#82491E',
  dangerSurface: '#FFF0EC',
};
export const R = { card: 18, field: 12, pill: 99 };

export const darkColors: typeof lightColors = {
  ...lightColors,
  paper: '#111827',
  white: '#1B2537',
  ink: '#F2F5FF',
  inkSoft: '#CFD9EE',
  muted: '#ABB9D2',
  line: '#394760',
  violet: '#A7BDFF',
  violetLight: '#293B65',
  onAccent: '#14234C',
  buttonEdge: '#C5D3FF',
  apricotLight: '#3F2D20',
  mint: '#203B3A',
  green: '#9AD7CA',
  danger: '#FFB4A9',
  banner: '#223455',
  bannerEdge: '#41567B',
  warningInk: '#FFD18D',
  dangerSurface: '#422A2B',
};
export const C = Object.fromEntries(Object.entries(lightColors).map(([key,value])=>[
 key,typeof document==='undefined'?value:`var(--madadkor-${key}, ${value})`
])) as typeof lightColors;

export const ColorsContext = createContext(C);
export const useColors = () => useContext(ColorsContext);
