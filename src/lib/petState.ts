// Handoff helper for Deijon to sync public.pet_state in Supabase
import { supabase } from '@/lib/supabase';

export type PetStateRow = {
  user_id: string;
  health: number;
  happiness: number;
  energy: number;
  bond: number;
  food: number;
  snack: number;
  treats_balance: number;
  streak_days: number;
  is_streak_active: boolean;
  updated_at: string;
};

export async function fetchPetState(): Promise<PetStateRow | null> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (authError || !userId) return null;

  const { data, error } = await supabase
    .from('pet_state')
    .select(
      'user_id, health, happiness, energy, bond, food, snack, treats_balance, streak_days, is_streak_active, updated_at',
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.warn('Supabase fetchPetState error:', error.message);
    return null;
  }

  return data;
}

export async function savePetState(
  patch: Omit<PetStateRow, 'user_id' | 'updated_at'>,
): Promise<{ error: string | null }> {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  const userId = authData.user?.id;
  if (authError || !userId) {
    return { error: authError?.message ?? 'Not signed in' };
  }

  const { error } = await supabase.from('pet_state').upsert(
    {
      user_id: userId,
      ...patch,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' },
  );

  return { error: error?.message ?? null };
}
