import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { handleAuthCallback, NATIVE_AUTH_REDIRECT } from './callback';
import type { Provider, User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../../../shared/lib/supabase';

if(Platform.OS==='web')WebBrowser.maybeCompleteAuthSession();
export type AuthResult = { error?: string; confirmationRequired?: boolean };

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  if (!supabase || !isSupabaseConfigured) return { error: 'Add Supabase URL and publishable key to client/.env.local to enable accounts.' };
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  return { error: error?.message };
}

export async function signUpWithEmail(email: string, password: string, fullName = '', contact = ''): Promise<AuthResult> {
  if (!supabase || !isSupabaseConfigured) return { error: 'Add Supabase URL and publishable key to client/.env.local to enable accounts.' };
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(), password,
    options: { data: { ...(fullName.trim() ? {display_name: fullName.trim()} : {}), ...(contact.trim() ? {contact: contact.trim().slice(0,120)} : {}) }, emailRedirectTo: Platform.OS === 'web' ? window.location.origin + '/' : NATIVE_AUTH_REDIRECT },
  });
  return { error: error?.message, confirmationRequired: !error && !data.session };
}

export async function signInWithProvider(provider: Provider): Promise<AuthResult> {
  if (!supabase || !isSupabaseConfigured) return { error: 'Add Supabase URL and publishable key to client/.env.local to enable accounts.' };
  const redirectTo = Platform.OS === 'web'
    ? `${window.location.origin}/`
    : NATIVE_AUTH_REDIRECT;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: Platform.OS !== 'web',
      ...(provider === 'github' ? { scopes: 'read:user user:email', queryParams: { allow_signup: 'true' } } : {}),
    },
  });
  if (error) return { error: provider === 'github' ? `GitHub sign-in failed: ${error.message}. Check that GitHub is enabled in Supabase and its callback URL is https://pjlnvsnzbkykpvhmtlye.supabase.co/auth/v1/callback.` : error.message };
  if (Platform.OS === 'web') {
    if (data.url) window.location.assign(data.url);
    return {};
  }
  if (!data.url) return { error: 'The sign-in provider did not return a login URL.' };
  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') return { error: result.type === 'cancel' ? undefined : 'Sign-in was interrupted.' };
  try{await handleAuthCallback(result.url);return {};}catch(error){return {error:(error as Error).message};}
}

export async function saveProfile(user: User, displayName?: string, language = 'tj') {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const { error } = await supabase.from('profiles').upsert({
    id: user.id,
    username: `madadkor_${user.id.replace(/-/g, '').slice(0, 12)}`,
    display_name: displayName?.trim() || String(user.user_metadata?.display_name ?? user.email?.split('@')[0] ?? ''),
    preferred_language: language,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'id' });
  return { error: error?.message };
}

export async function resetPassword(email: string): Promise<AuthResult> {
  if (!supabase || !isSupabaseConfigured) return { error: 'Supabase is not configured.' };
  const redirectTo = Platform.OS === 'web' ? `${window.location.origin}/?auth=recovery` : NATIVE_AUTH_REDIRECT;
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
  return { error: error?.message };
}

export async function signOut() {
  if (!supabase) return;
  const {error} = await supabase.auth.signOut();
  if(error)throw error;
}
