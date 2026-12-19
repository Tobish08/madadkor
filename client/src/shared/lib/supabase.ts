import 'react-native-url-polyfill/auto';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// The hosted web build can use this public project configuration on a clean checkout.
const webConfig = {
  url: "https://pjlnvsnzbkykpvhmtlye.supabase.co",
  publishableKey: "sb_publishable_Ki4Xqrqwlxo1MChbfgsDuA_12P4roKX",
};
const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const envKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
const config = envUrl && envKey
  ? {url:envUrl,publishableKey:envKey}
  : Platform.OS === 'web' ? webConfig : undefined;
export const isSupabaseConfigured = Boolean(config);
// Capture the callback before Supabase consumes the one-time code.
export const initialWebAuthUrl = Platform.OS === 'web' ? window.location.href : null;
export const supabase: SupabaseClient | null = config
  ? createClient(config.url, config.publishableKey, {
      auth: {
        storage: Platform.OS === 'web' ? undefined : AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: Platform.OS === 'web',
        flowType: 'pkce',
      },
    })
  : null;

if (supabase && Platform.OS !== 'web') {
  if(AppState.currentState==='active')supabase.auth.startAutoRefresh();
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
