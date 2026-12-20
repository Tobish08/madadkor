import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import {prepareReading as prepareBrowserAudio, readFallback, warmFallback} from './webVoice';

let playback = 0;
let audioAbort: AbortController | undefined;
let finishPlayback: (() => void) | undefined;

function localBrowserVoice(language: string) {
 const lang = language.split('-')[0].toLowerCase();
 return window.speechSynthesis?.getVoices().find(voice => voice.localService && voice.lang.toLowerCase().split('-')[0] === lang);
}

export async function hasLocalReader(language: string) {
 if (Platform.OS === 'web') return Boolean(localBrowserVoice(language));
 const code = language.split('-')[0].toLowerCase();
 const voices = await Speech.getAvailableVoicesAsync();
 return voices.some(voice => voice.language.toLowerCase().split('-')[0] === code);
}

export function prepareReading(language?: string) {
 if (Platform.OS === 'web') {
  // Keep the audio context unlock inside the user gesture.
  try {
   prepareBrowserAudio();
   if (language && /^(ru|en)(-|$)/i.test(language) && !localBrowserVoice(language)) warmFallback();
  } catch { /* Playback reports failure if the browser has no audio context. */ }
 }
}

export function stopReading() {
 playback += 1;
 audioAbort?.abort();
 audioAbort=undefined;
 finishPlayback?.();
 finishPlayback = undefined;
 if (Platform.OS === 'web') {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  return Promise.resolve();
 }
 return Speech.stop();
}

export async function readText(text:string, language:string, rate:number, onError:(message:string)=>void, onState?:(playing:boolean)=>void, localOnly=false) {
 const stopped = stopReading();
 const current = playback;
 const active = () => current === playback;
 const plain = text.replace(/\[([^\]]+)\]\([^)]*\)/g,'$1').replace(/[#*_]/g,'').trim();
 const done = () => { if (active()) { onState?.(false); finishPlayback = undefined; } };
 const fail = (message:string) => { if (active()) { done(); onError(message); } };
 finishPlayback = () => onState?.(false);
 try {
  await stopped;
  if (!active() || !plain) { done(); return; }
  onState?.(true);
  const chunks = plain.match(/[\s\S]{1,180}(?:\s|$)|\S{1,180}/g) || [plain];
  let index = 0;
  if (Platform.OS !== 'web') {
   const voices = await Speech.getAvailableVoicesAsync();
   if (!active()) return;
   const voice = voices.find(v => v.language.toLowerCase().startsWith(language.slice(0,2)));
   if (!voice) { fail(`No ${language} reading voice is installed. Enable a voice for this language in your phone’s text-to-speech settings.`); return; }
   const next = () => {
    if (!active()) return;
    if (index >= chunks.length) { done(); return; }
    Speech.speak(chunks[index++], {language,voice:voice.identifier,rate,onDone:next,onStopped:done,onError:()=>fail('Audio playback failed. Check your phone’s text-to-speech settings.')});
   };
   next();
   return;
  }
  const synth = window.speechSynthesis;
  const lang = language.split('-')[0].toLowerCase();
  const voice = localBrowserVoice(language);
  const tajik = /^(tg|tgk)(-|$)/i.test(language);
  const readTajikModel = async () => {
   if (!active()) return;
   const controller=new AbortController();
   audioAbort=controller;
   try {
    const {readTajik}=await import('./tajik/readTajik');
    if(active())await readTajik(plain,rate,controller.signal);
    done();
   } catch {
    fail('Овози тоҷикӣ омода нашуд. Интернетро санҷед ва аз нав кӯшиш кунед.');
   } finally {
    if(audioAbort===controller)audioAbort=undefined;
   }
  };
  const fallback = async () => {
   if (!active()) return;
   const controller = new AbortController();
   audioAbort = controller;
   try {
    await readFallback(chunks.slice(index),lang,rate,controller.signal);
    done();
   } catch {
    fail(language==='ru-RU'?'Не удалось воспроизвести звук. Нажмите кнопку озвучивания, чтобы повторить.':'Could not play audio. Tap the speaker to try again.');
   } finally {
    if (audioAbort === controller) audioAbort = undefined;
   }
  };
  const readWithoutSystemVoice = tajik ? readTajikModel : fallback;
  if (!voice) {
   if (localOnly) fail('The selected reading voice is unavailable.');
   else await readWithoutSystemVoice();
   return;
  }
  const next = () => {
   if (!active()) return;
   if (index >= chunks.length) { done(); return; }
   const utterance = new SpeechSynthesisUtterance(chunks[index]);
   utterance.lang = language;
   utterance.rate = rate;
   utterance.voice = voice;
   utterance.onend = () => { index += 1; next(); };
   utterance.onerror = event => {
    if (event.error === 'interrupted' || event.error === 'canceled') done();
    else if (localOnly) fail('The selected reading voice is unavailable.');
    else void readWithoutSystemVoice();
   };
   synth.speak(utterance);
  };
  next();
 } catch { fail('Could not start speech. Check your device’s text-to-speech settings.'); }
}
