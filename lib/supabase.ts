import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

/** true = login + database aktif. false = mode lokal (data hanya di browser ini). */
export const isCloud = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isCloud ? createClient(url!, anonKey!) : null;

export type Role = 'master' | 'admin' | 'editor' | 'viewer';
export type Status = 'pending' | 'active' | 'suspended';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  status: Status;
  created_at: string;
  last_seen_at: string | null;
}

export const isAdminRole = (role?: Role) => role === 'master' || role === 'admin';
