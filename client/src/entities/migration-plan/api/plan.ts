import { supabase } from '../../../shared/lib/supabase';
import type { MigrationProfile } from '../model/types';
export async function loadPlan(userId: string) {
  if (!supabase) return { destination: null as string | null, profile: {} as Partial<MigrationProfile>, budget: null as number | null, error: 'Supabase is not configured.' };
  const { data, error } = await supabase.from('migration_plans').select('destination_country, profile_data, starting_budget_usd, discovery_data').eq('user_id', userId).maybeSingle();
  return { discovery:data?.discovery_data ?? null, destination: data?.destination_country ?? null, profile: (data?.profile_data ?? {}) as Partial<MigrationProfile>, budget: data?.starting_budget_usd ?? null, error: error?.message };
}

export async function savePlan(userId: string, destination: string, language: string, profile: MigrationProfile, discovery?: unknown) {
  if (!supabase) return { error: 'Supabase is not configured.' };
  const parsedBudget = Number(profile.budget);
  const { error } = await supabase.from('migration_plans').upsert({ user_id: userId, destination_country: destination, preferred_language: language, starting_budget_usd: Number.isFinite(parsedBudget) ? Math.round(parsedBudget) : null, profile_data: profile, discovery_data: discovery ?? null, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  return { error: error?.message };
}
