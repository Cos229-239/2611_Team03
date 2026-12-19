import { supabase } from './supabase';

// Pulls all tasks the logged-in user owns or can manage for linked kids
export async function fetchRemoteTasks() {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('created_at', { ascending: false });

  return { data: data ?? [], error };
}

// Upserts a single task row into Supabase
export async function upsertRemoteTask(task: {
  id: string;
  owner_id: string;
  assigned_to_child_id?: string | null;
  title: string;
  description?: string | null;
  category?: string | null;
  effort: number;
  treat_reward: number;
  progress: 'not_started' | 'in_progress' | 'pending-review' | 'completed';
  due_date?: string | null;
  requires_photo_review?: boolean;
  before_photo_url?: string | null;
  after_photo_url?: string | null;
}) {
  const { error } = await supabase
    .from('tasks')
    .upsert({ ...task, updated_at: new Date().toISOString() }, { onConflict: 'id' });

  return { error };
}

// Pulls Mochi's stats and treat balance for the logged-in user
export async function fetchRemotePetState(userId: string) {
  const { data, error } = await supabase
    .from('pet_state')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  return { data, error };
}

// Upserts Mochi's stats and treat balance for the logged-in user
export async function upsertRemotePetState(state: {
  user_id: string;
  health: number;
  happiness: number;
  energy: number;
  bond: number;
  treats_balance: number;
  streak_days: number;
  is_streak_active: boolean;
}) {
  const { error } = await supabase
    .from('pet_state')
    .upsert({ ...state, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });

  return { error };
}

