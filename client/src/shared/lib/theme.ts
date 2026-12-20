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
  paper: '#111B1A',
  white: '#1A2926',
  ink: '#F4F2E9',
  inkSoft: '#D3DBD2',
  muted: '#A8B5AA',
  line: '#394A43',
  violet: '#C2D0A8',
  violetLight: '#2A3D35',
  onAccent: '#17221D',
  buttonEdge: '#D3DDBE',
  apricotLight: '#3B3022',
  mint: '#243B31',
  green: '#AED0B8',
  danger: '#F2B1A5',
  banner: '#172823',
  bannerEdge: '#3C5A4A',
  bannerInk: '#F4F2E9',
  bannerMuted: '#D0D9CF',
  bannerAccent: '#E1C18D',
  warningInk: '#E9C07B',
  dangerSurface: '#412C29',
};
export const C = Object.fromEntries(Object.entries(lightColors).map(([key,value])=>[
 key,typeof document==='undefined'?value:`var(--madadkor-${key}, ${value})`
])) as typeof lightColors;

export const ColorsContext = createContext(C);
export const useColors = () => useContext(ColorsContext);
