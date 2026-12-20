import { supabase } from '../../../shared/lib/supabase';
import { getDeviceValue, setDeviceValue } from '../../../shared/lib/deviceStorage';
import type { MigrationProfile } from '../model/types';

const guestPlanKey = 'madadkor-guest-migration-plan';
const emptyPlan = {
  destination: null as string | null,
  profile: {} as Partial<MigrationProfile>,
  budget: null as number | null,
  discovery: null as unknown,
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function loadGuestPlan() {
  const raw = await getDeviceValue(guestPlanKey);
  if (!raw) return { ...emptyPlan };

  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    throw new Error('The saved guest plan is damaged and could not be loaded.');
  }
  if (!isRecord(saved)) throw new Error('The saved guest plan has an invalid format.');

  const profileValue = isRecord(saved.profile) ? saved.profile : {};
  const profile: Partial<MigrationProfile> = {};
  const fields: (keyof MigrationProfile)[] = ['education', 'skills', 'workType', 'languages', 'timeline', 'budget', 'citizenship', 'residence'];
  for (const field of fields) {
    if (typeof profileValue[field] === 'string') profile[field] = profileValue[field];
  }

  return {
    destination: typeof saved.destination === 'string' ? saved.destination : null,
    profile,
    budget: typeof saved.budget === 'number' && Number.isFinite(saved.budget) ? saved.budget : null,
    discovery: saved.discovery ?? null,
  };
}

export async function saveGuestPlan(destination: string, language: string, profile: MigrationProfile, discovery?: unknown) {
  await setDeviceValue(guestPlanKey, JSON.stringify({
    destination,
    language,
    profile,
    budget: Number.isFinite(Number(profile.budget)) ? Math.round(Number(profile.budget)) : null,
    discovery: discovery ?? null,
    updatedAt: new Date().toISOString(),
  }));
}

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
