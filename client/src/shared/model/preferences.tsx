import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { C, ColorsContext, lightColors, darkColors } from '../lib/theme';
import { useEffect, createContext, useContext, useState, type ReactNode } from 'react';
type Preferences={theme:'light'|'dark';rate:number};
const defaults:Preferences={theme:'dark',rate:1};
const Context=createContext({preferences:defaults,update:(_value:Partial<Preferences>)=>{}});
export function PreferencesProvider({children}:{children:ReactNode}){
 const [preferences,setPreferences]=useState<Preferences>(()=>{
  try {const saved=JSON.parse(localStorage.getItem('madadkor-preferences')||'{}');return {theme:saved.theme==='light'?'light':'dark',rate:[.8,1,1.2].includes(saved.rate)?saved.rate:1}}catch{return defaults}
 });
 useEffect(()=>{
  if(typeof document==='undefined')return;
  const colors=preferences.theme==='dark'?darkColors:lightColors;
  Object.entries(colors).forEach(([key,value])=>document.documentElement.style.setProperty('--madadkor-'+key,value));
  document.documentElement.style.colorScheme=preferences.theme;
  document.documentElement.dataset.theme=preferences.theme;
 },[preferences.theme]);
 useEffect(()=>{
  if(Platform.OS==='web')return;
  let active=true;
  void AsyncStorage.getItem('madadkor-preferences').then(raw=>{
   if(!active||!raw)return;
   const saved=JSON.parse(raw);
   setPreferences({theme:saved.theme==='light'?'light':'dark',rate:[.8,1,1.2].includes(saved.rate)?saved.rate:1});
  }).catch(()=>{});
  return ()=>{active=false};
 },[]);
 function update(value:Partial<Preferences>){
  setPreferences(previous=>{
   const next={...previous,...value};
   if(Platform.OS==='web'){try{localStorage.setItem('madadkor-preferences',JSON.stringify(next))}catch{}}
   else void AsyncStorage.setItem('madadkor-preferences',JSON.stringify(next)).catch(()=>{});
   return next;
  });
 }
 return <Context.Provider value={{preferences,update}}><ColorsContext.Provider value={Platform.OS==='web'?C:preferences.theme==='dark'?darkColors:lightColors}>{children}</ColorsContext.Provider></Context.Provider>;
}
export const usePreferences=()=>useContext(Context);
